// Consultation requests from the website form, and client invites. Same reads/writes and matching as app/app.js.
// "Seen" and "dismissed" are remembered on this phone (like the web app remembers them per browser).
import AsyncStorage from '@react-native-async-storage/async-storage';
import { chk, supabase } from './supabase';
import type { Profile } from './auth';

export type Consult = Record<string, any> & { id?: string; created_at: string; name?: string; email?: string; whatsapp?: string; phone_digits?: string };
export type Invite = { email: string; full_name: string; phone: string | null; created_at?: string };

export async function listConsultations(): Promise<Consult[]> {
  const r = await supabase.from('consultations').select('*').order('created_at', { ascending: false }).limit(200);
  return r.error ? [] : (r.data as Consult[]);
}
export async function listInvites(): Promise<Invite[]> { return chk(await supabase.from('invites').select('*').eq('role', 'client').order('created_at', { ascending: false })) as Invite[]; }
export async function saveInvite(f: { full_name: string; email: string; phone: string | null }) { chk(await supabase.from('invites').insert({ ...f, email: f.email.toLowerCase().trim(), role: 'client' })); }
export async function removeInvite(email: string) { chk(await supabase.from('invites').delete().eq('email', email)); }

// Is this request from someone already in the app? Same email, same phone (last 8 digits) or same first two name words.
const nameKey = (n?: string | null) => String(n || '').toLowerCase().replace(/[’`]/g, "'").split(/\s+/).filter(w => w.length > 1 && w !== '-').slice(0, 2).join(' ');
export function consultMatch(r: Consult, clients: Profile[], invites: Invite[]): { kind: 'client'; who: Profile } | { kind: 'invited'; who: Invite } | null {
  const d = String(r.phone_digits || r.whatsapp || '').replace(/\D/g, '').slice(-8), em = String(r.email || '').toLowerCase(), nk = nameKey(r.name);
  const hit = (p: { email?: string | null; phone?: string | null; full_name?: string | null }) =>
    (!!em && String(p.email || '').toLowerCase() === em) || (d.length >= 7 && String(p.phone || '').replace(/\D/g, '').endsWith(d)) || (!!nk && nameKey(p.full_name) === nk);
  const c = clients.find(hit); if (c) return { kind: 'client', who: c };
  const i = invites.find(hit); if (i) return { kind: 'invited', who: i };
  return null;
}
export const consultKey = (r: Consult) => r.id || r.created_at;

const readSet = async (k: string) => { try { return new Set<string>(JSON.parse((await AsyncStorage.getItem(k)) || '[]')); } catch { return new Set<string>(); } };
const writeSet = (k: string, s: Set<string>) => AsyncStorage.setItem(k, JSON.stringify([...s].slice(-500))).catch(() => {});
export const seenConsults = () => readSet('seen-consults');
export const dismissedConsults = () => readSet('dismissed-consults');
export async function markSeen(ids: string[]) { const s = await seenConsults(); let ch = false; ids.forEach(i => { if (!s.has(i)) { s.add(i); ch = true; } }); if (ch) await writeSet('seen-consults', s); }
export async function setDismissed(id: string, on: boolean) { const s = await dismissedConsults(); on ? s.add(id) : s.delete(id); await writeSet('dismissed-consults', s); }

// the bell's number: requests from people not in the app yet, not seen and not dismissed
export async function newRequestCount(): Promise<number> {
  const [list, cl, inv, seen, gone, dels] = await Promise.all([listConsultations(), supabase.from('profiles').select('*').eq('role', 'client'), listInvites().catch(() => []), seenConsults(), dismissedConsults(), deletionRequests()]);
  const clients = (cl.data || []) as Profile[];
  return dels.length + list.filter(r => !consultMatch(r, clients, inv) && !seen.has(consultKey(r)) && !gone.has(consultKey(r))).length;
}

// ───────── account deletion requests (client asks from Profile; coach sees them in the bell) ─────────
export type DeletionRequest = { id: string; client_id: string; created_at: string; client: Profile | null };
export async function deletionRequests(): Promise<DeletionRequest[]> {
  const r = await supabase.from('account_requests').select('id,client_id,created_at,client:profiles(id,full_name,email,avatar_url)').order('created_at', { ascending: false });
  return r.error ? [] : ((r.data as unknown as DeletionRequest[]).filter(x => x.client));
}
export async function myDeletionRequest(uid: string): Promise<{ id: string; created_at: string } | null> {
  const r = await supabase.from('account_requests').select('id,created_at').eq('client_id', uid).maybeSingle();
  return r.error ? null : (r.data as { id: string; created_at: string } | null);
}
export async function requestDeletion(uid: string) {
  const r = await supabase.from('account_requests').insert({ client_id: uid });
  if (r.error && !/duplicate/i.test(r.error.message || '')) throw (/account_requests|relation|schema/i.test(r.error.message || '') ? new Error('needs_setup') : r.error);
}
export async function clearDeletionRequest(id: string) { chk(await supabase.from('account_requests').delete().eq('id', id)); }
