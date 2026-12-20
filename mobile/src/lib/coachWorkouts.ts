// Coach workouts: the same Supabase reads and writes as app/api.js (list, save, delete, reorder, assign, library hearts),
// plus the library and equipment helpers shared with the web app.
import { chk, supabase } from './supabase';
import type { Profile } from './auth';
import lib from '../shared/generated/library.json';
import { GEAR, COMMON } from '../shared/generated/gear';
import type { GearName } from '../components/Icon';

export type WExercise = { id?: string; position?: number; name: string; sets: number; reps: string; rest_sec: number; video_url?: string | null; note?: string | null; target_rpe?: number | null };
export type Workout = { id: string | null; name: string; notes?: string | null; client_name?: string | null; exercises: WExercise[] };
type LibEx = [string, number, string, number, string?, number?];
export type LibItem = { id: string; cat: string; level: string; equip: string; fav?: boolean; name: { en: string }; desc: { en: string }; notes: { en: string }; ex: LibEx[] };

export const LIBRARY = lib.workouts as unknown as LibItem[];
export const LIBRARY_CATS = lib.cats as string[];
export const libWorkout = (L: LibItem): Workout => ({ id: null, name: L.name.en, notes: L.notes.en,
  exercises: L.ex.map(([name, sets, reps, rest_sec, note, target_rpe]) => ({ name, sets, reps, rest_sec, video_url: '', note: note || '', target_rpe: target_rpe || null })) });
export const isFav = (L: LibItem, favs: Record<string, boolean>) => (L.id in favs ? !!favs[L.id] : !!L.fav);   // your heart wins over the starter pick
export const EXERCISE_NAMES = [...new Set([...COMMON, ...LIBRARY.flatMap(L => L.ex.map(x => x[0]))])].sort();

// equipment worked out from the exercise names, in a fixed order (same rules as the web app)
export function gearOf(ex: { name: string }[]): GearName[] {
  const found = new Set<string>();
  ex.forEach(e => { const n = String(e.name || '').toLowerCase(); GEAR.forEach(([k, test]) => { if (test(n)) found.add(k); }); });
  const list = GEAR.map(([k]) => k).filter(k => found.has(k)) as GearName[];
  return list.length ? list : ['bodyweight'];
}

let withX = true;   // workouts.client_name exists (re-checked on every save, like the web app)
const sortEx = (w: Workout): Workout => ({ ...w, exercises: [...(w.exercises || [])].sort((a, b) => (a.position ?? 0) - (b.position ?? 0)) });

export async function listWorkouts(): Promise<Workout[]> {
  const q = () => supabase.from('workouts').select('*,exercises:workout_exercises(*)').eq('archived', false);
  let r = await q().order('position', { ascending: true, nullsFirst: true }).order('created_at', { ascending: false });
  if (r.error && /position/i.test(r.error.message || '')) r = await q().order('created_at', { ascending: false });
  return (chk(r) as Workout[]).map(sortEx);
}

export async function saveWorkout(w: Workout): Promise<string> {
  withX = true;
  const fields = (x: boolean) => ({ name: w.name, notes: w.notes || null, ...(x ? { client_name: w.client_name || null } : {}) });
  const tryX = async <T,>(f: (x: boolean) => PromiseLike<{ data: T; error: { message?: string } | null }>) => {
    let r = await f(withX);
    if (r.error && withX && /client_name/i.test(r.error.message || '')) { withX = false; r = await f(false); }
    return r;
  };
  let id = w.id;
  if (id) chk(await tryX(x => supabase.from('workouts').update(fields(x)).eq('id', id!)));
  else id = (chk(await tryX(x => supabase.from('workouts').insert(fields(x)).select('id').single())) as { id: string }).id;
  const old = (chk(await supabase.from('workout_exercises').select('id').eq('workout_id', id)) as { id: string }[]).map(r => r.id);
  const keep = w.exercises.filter(e => e.id).map(e => e.id);
  const gone = old.filter(x => !keep.includes(x));
  if (gone.length) chk(await supabase.from('workout_exercises').delete().in('id', gone));
  const rows = w.exercises.map((e, i) => ({ workout_id: id, position: i, name: e.name, sets: e.sets, reps: e.reps, rest_sec: e.rest_sec, video_url: e.video_url || null, note: e.note || null, target_rpe: e.target_rpe || null, ...(e.id ? { id: e.id } : {}) }));
  const upd = rows.filter(r => r.id), ins = rows.filter(r => !r.id);
  if (upd.length) chk(await supabase.from('workout_exercises').upsert(upd));
  if (ins.length) chk(await supabase.from('workout_exercises').insert(ins));
  if (!withX && w.client_name) throw new Error('needs_setup: client_name');
  return id!;
}

export async function archiveWorkout(id: string) { chk(await supabase.from('workouts').update({ archived: true }).eq('id', id)); }
export async function reorderWorkouts(ids: string[]) { chk(await supabase.rpc('reorder_workouts', { p_ids: ids })); }
export async function assignWorkout(workoutId: string, clientIds: string[], dates: string[]) {
  chk(await supabase.from('assignments').insert(clientIds.flatMap(c => dates.map(d => ({ workout_id: workoutId, client_id: c, scheduled_on: d })))));
}
export async function listClients(): Promise<Profile[]> { return chk(await supabase.from('profiles').select('*').eq('role', 'client').order('full_name')) as Profile[]; }
export async function libFavs(): Promise<Record<string, boolean>> {
  const r = await supabase.from('library_favorites').select('lib_id,fav');
  return r.error ? {} : Object.fromEntries((r.data as { lib_id: string; fav: boolean }[]).map(x => [x.lib_id, x.fav]));
}
export async function setLibFav(libId: string, fav: boolean) { chk(await supabase.from('library_favorites').upsert({ lib_id: libId, fav, updated_at: new Date().toISOString() })); }

// "Week 3" → "Week 4" when duplicating, otherwise "(copy)"
export function copyName(name: string, suffix: string) {
  const m = name.match(/^(.*?\bweek\s*)(\d+)(.*)$/i);
  return (m ? m[1] + (Number(m[2]) + 1) + m[3] : `${name} ${suffix}`).slice(0, 120);
}
