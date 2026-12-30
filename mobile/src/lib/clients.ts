// Coach-side data for one client: profile, consultation answers (from the website form) and auto-fill.
// Same queries as app/api.js so the web app and the phone app always agree.
import { chk, supabase } from './supabase';
import type { Profile } from './auth';
import type { ExNote } from './workouts';

export type ClientProfile = Profile & { created_at?: string | null };
export type Consultation = Record<string, any> & { created_at: string };

export async function loadClient(id: string): Promise<ClientProfile | null> {
  return chk(await supabase.from('profiles').select('*').eq('id', id).maybeSingle()) as ClientProfile | null;
}

export async function updateClient(id: string, fields: Partial<Profile>) {
  chk(await supabase.from('profiles').update(fields).eq('id', id));
}

// Newest consultation for this client: by email or the last 8 digits of the phone, else the first two words of the name
export async function consultationFor(email?: string | null, phone?: string | null, name?: string | null): Promise<Consultation | null> {
  const ors: string[] = [], digits = String(phone || '').replace(/\D/g, '');
  if (email) ors.push(`email.ilike.${String(email).replace(/[,()*]/g, '')}`);
  if (digits.length >= 7) ors.push(`phone_digits.like.*${digits.slice(-8)}`);
  if (ors.length) {
    const r = await supabase.from('consultations').select('*').or(ors.join(',')).order('created_at', { ascending: false }).limit(1);
    if (r.error) return null;
    if (r.data?.[0]) return r.data[0] as Consultation;
  }
  const words = String(name || '').replace(/[^\p{L}\p{N}' ’-]/gu, ' ').split(/\s+/).filter(w => w.length > 1 && w !== '-').slice(0, 2);
  if (!words.length) return null;
  const r2 = await supabase.from('consultations').select('*').ilike('name', `${words.join('%').replace(/['’`]/g, '_')}%`).order('created_at', { ascending: false }).limit(1);
  return r2.error ? null : ((r2.data?.[0] as Consultation) || null);
}

export const waLink = (phone?: string | null, text = '') => {
  const d = String(phone || '').replace(/\D/g, '');
  return d ? `https://wa.me/${d}?text=${encodeURIComponent(text)}` : null;
};

// ───────── one client's workouts (same reads as app/api.js) ─────────
export type CExercise = { id: string; position: number; name: string; sets: number; reps: string; rest_sec: number | null };
export type CAssignment = { id: string; client_id: string; scheduled_on: string; completed_at: string | null; client_note: string | null; workout: { id?: string; name: string; client_name?: string | null; exercises: CExercise[] } };
export type CLog = { assignment_id: string; workout_exercise_id: string | null; exercise_name: string; set_no: number; weight: number | null; reps: number | null; rpe: number | null; done: boolean; updated_at: string; scheduled_on?: string };

let withClientName = true;   // until the database has workouts.client_name, ask without it (like the web app)
const AS_ = (x: boolean) => `id,client_id,scheduled_on,completed_at,client_note,workout:workouts(id,name,${x ? 'client_name,' : ''}exercises:workout_exercises(id,position,name,sets,reps,rest_sec))`;

export async function assignmentsRange(from: string, to: string, clientId?: string): Promise<CAssignment[]> {
  const q = (x: boolean) => { let r = supabase.from('assignments').select(AS_(x)).gte('scheduled_on', from).lte('scheduled_on', to).order('scheduled_on'); if (clientId) r = r.eq('client_id', clientId); return r; };
  let r = await q(withClientName);
  if (r.error && withClientName && /client_name/i.test(r.error.message || '')) { withClientName = false; r = await q(false); }
  return (chk(r) as unknown as CAssignment[]).map(a => ({ ...a, workout: a.workout ? { ...a.workout, exercises: [...(a.workout.exercises || [])].sort((x, y) => x.position - y.position) } : { name: '—', exercises: [] } }));
}

export async function logsForClient(id: string): Promise<CLog[]> {
  const rows = chk(await supabase.from('set_logs').select('*,assignment:assignments(scheduled_on)').eq('client_id', id).limit(5000)) as (CLog & { assignment?: { scheduled_on: string } })[];
  return rows.map(l => ({ ...l, scheduled_on: l.assignment?.scheduled_on }));
}

// the client's notes on single exercises (empty until the database setup is run)
export async function exNotesForClient(id: string): Promise<ExNote[]> {
  const r = await supabase.from('exercise_notes').select('assignment_id,workout_exercise_id,exercise_name,note').eq('client_id', id).order('updated_at', { ascending: false }).limit(1000);
  return r.error ? [] : (r.data as ExNote[]);
}

export async function moveAssignment(id: string, day: string) { chk(await supabase.from('assignments').update({ scheduled_on: day }).eq('id', id)); }
export async function deleteAssignment(id: string) { chk(await supabase.from('assignments').delete().eq('id', id)); }
export async function deleteClient(id: string) { chk(await supabase.rpc('delete_client', { p_id: id })); }

// New bests: for each exercise, a workout whose heaviest set beat every earlier workout (same rule as the web app)
export function bestSets(logs: CLog[]): Record<string, true> {
  const per: Record<string, Record<string, { a: string; d: string; w: number; r: number }>> = {};
  logs.filter(l => l.done && l.weight != null).forEach(l => {
    const k = l.exercise_name, d = l.scheduled_on || l.updated_at.slice(0, 10);
    per[k] = per[k] || {}; const cur = per[k][l.assignment_id];
    if (!cur || Number(l.weight) > cur.w || (Number(l.weight) === cur.w && (l.reps || 0) > cur.r)) per[k][l.assignment_id] = { a: l.assignment_id, d, w: Number(l.weight), r: l.reps || 0 };
  });
  const out: Record<string, true> = {};
  Object.entries(per).forEach(([k, m]) => {
    let top = -1;
    Object.values(m).sort((x, y) => x.d.localeCompare(y.d)).forEach((p, i) => { if (i > 0 && p.w > top) out[`${p.a}:${k}`] = true; top = Math.max(top, p.w); });
  });
  return out;
}

export const setText = (l: { weight: number | null; reps: number | null; rpe?: number | null }) =>
  (l.weight != null ? `${Number(l.weight)} kg × ${l.reps ?? '–'}` : `${l.reps ?? '–'}`) + (l.rpe != null ? ` @${Number(l.rpe)}` : '');

export const byDay = <T extends { scheduled_on: string }>(list: T[]): [string, T[]][] => {
  const m = new Map<string, T[]>(); list.forEach(a => { if (!m.has(a.scheduled_on)) m.set(a.scheduled_on, []); m.get(a.scheduled_on)!.push(a); });
  return [...m.entries()];
};
