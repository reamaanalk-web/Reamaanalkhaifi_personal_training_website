// Body measurements assessment: same table, settings and private photo storage as the web app (app/api.js).
// Stored in cm; shown in the coach's chosen unit. Photos live in the private "progress" bucket, one folder per client.
import * as ImagePicker from 'expo-image-picker';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { chk, supabase } from './supabase';

export const BM_KEYS = ['arm', 'chest', 'waist', 'abdomen', 'hips', 'thigh', 'calves'] as const;
export type BmKey = (typeof BM_KEYS)[number];
export type Unit = 'cm' | 'in';
export type Measurement = { id: string; client_id: string; taken_on: string; entered_by: string | null; created_at: string;
  photo_front: string | null; photo_side: string | null; photo_back: string | null } & { [K in `${BmKey}_cm`]: number | null };

export const toUnit = (cm: number | null | undefined, u: Unit) => cm == null ? null : Math.round((u === 'in' ? Number(cm) / 2.54 : Number(cm)) * 10) / 10;
export const fromUnit = (v: string, u: Unit) => { const n = Number(String(v).replace(',', '.')); return v.trim() === '' || isNaN(n) ? null : Math.round((u === 'in' ? n * 2.54 : n) * 10) / 10; };
export const fmtNum = (n: number) => String(Math.round(n * 10) / 10);

// null = the setup hasn't been run in Supabase yet
export async function measurements(clientId: string): Promise<Measurement[] | null> {
  const r = await supabase.from('body_measurements').select('*').eq('client_id', clientId).order('taken_on', { ascending: false }).order('created_at', { ascending: false });
  return r.error ? null : (r.data as Measurement[]);
}
export async function saveMeasurement(uid: string, row: Partial<Measurement> & { client_id: string; taken_on: string }) {
  const { id, ...f } = row as Partial<Measurement>; const now = new Date().toISOString();
  const r = id ? await supabase.from('body_measurements').update({ ...f, updated_at: now }).eq('id', id) : await supabase.from('body_measurements').insert({ ...f, entered_by: uid, updated_at: now });
  if (r.error) throw (/body_measurements|relation|schema/i.test(r.error.message || '') ? new Error('needs_setup') : r.error);
}
export async function deleteMeasurement(id: string) { chk(await supabase.from('body_measurements').delete().eq('id', id)); }
export async function lengthUnit(): Promise<Unit> {
  const r = await supabase.from('app_settings').select('value').eq('key', 'length_unit').maybeSingle();
  return (!r.error && (r.data as { value: Unit } | null)?.value) || 'cm';
}
export async function setLengthUnit(u: Unit) { chk(await supabase.from('app_settings').upsert({ key: 'length_unit', value: u, updated_at: new Date().toISOString() })); }

// Pick a photo, shrink it (long side 1280 px) and upload it to the client's private folder. Returns the stored path.
export async function pickProgressPhoto(): Promise<string | null> {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted && perm.accessPrivileges !== 'limited') return null;
  const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
  if (res.canceled || !res.assets?.[0]) return null;
  const a = res.assets[0], k = Math.min(1, 1280 / Math.max(a.width || 1280, a.height || 1280));
  const out = await manipulateAsync(a.uri, k < 1 ? [{ resize: { width: Math.round((a.width || 1280) * k) } }] : [], { compress: 0.85, format: SaveFormat.JPEG, base64: true });
  return 'data:' + (out.base64 || '');
}
const fromBase64 = (b64: string) => { const bin = globalThis.atob(b64), o = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) o[i] = bin.charCodeAt(i); return o; };
export async function uploadProgressPhoto(clientId: string, data: string): Promise<string> {
  const path = `${clientId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
  const { error } = await supabase.storage.from('progress').upload(path, fromBase64(data.slice(5)), { contentType: 'image/jpeg', upsert: false });
  if (error) throw error; return path;
}
export async function progressPhotoUrls(paths: (string | null)[]): Promise<Record<string, string>> {
  const list = paths.filter((p): p is string => !!p && !p.startsWith('data:')); if (!list.length) return {};
  const { data, error } = await supabase.storage.from('progress').createSignedUrls(list, 3600);
  return error ? {} : Object.fromEntries((data || []).filter(x => x.signedUrl && x.path).map(x => [x.path as string, x.signedUrl as string]));
}
// Next re-assessment: the first Re-assess day ticked in the client's year plan, from today on
export async function nextReassess(clientId: string, todayYmd: string): Promise<string | null> {
  const y = Number(todayYmd.slice(0, 4));
  const r = await supabase.from('client_plans').select('data').eq('client_id', clientId).in('year', [y, y + 1]);
  if (r.error) return null;
  const days = (r.data as { data: { months?: Record<string, { cells?: string[] }> } }[]).flatMap(p => Object.values(p.data?.months || {}).flatMap(m => (m.cells || []).filter(c => c.startsWith('reassess@')).map(c => c.slice(9))));
  return days.filter(d => d >= todayYmd).sort()[0] || null;
}
