// Workout player data: the same Supabase reads and writes as the web app (app/api.js),
// so a set logged on the phone shows up on the web and for the coach straight away.
import { chk, supabase } from './supabase';

export type PlayerExercise = { id: string; position: number; name: string; sets: number; reps: string; rest_sec: number; video_url: string | null; note: string | null; target_rpe: number | null };
export type PlayerAssignment = { id: string; scheduled_on: string; completed_at: string | null; client_note: string | null; rating?: number | null; workout: { name: string; notes: string | null; exercises: PlayerExercise[] } };
export type SetLog = { assignment_id: string; workout_exercise_id: string | null; exercise_name: string; set_no: number; weight: number | null; reps: number | null; rpe: number | null; done: boolean; updated_at?: string; scheduled_on?: string };

export const RPES = [5, 6, 7, 7.5, 8, 8.5, 9, 9.5, 10];

export async function loadAssignment(id: string): Promise<PlayerAssignment | null> {
  const sel = (x: boolean) => `*,workout:workouts(name,${x ? 'client_name,' : ''}notes,exercises:workout_exercises(id,position,name,sets,reps,rest_sec,video_url,note,target_rpe))`;
  let r = await supabase.from('assignments').select(sel(true)).eq('id', id).maybeSingle();
  if (r.error && /client_name/i.test(r.error.message || '')) r = await supabase.from('assignments').select(sel(false)).eq('id', id).maybeSingle();
  const a = chk(r) as unknown as PlayerAssignment | null;
  if (a?.workout) a.workout.name = (a.workout as { client_name?: string | null }).client_name || a.workout.name;   // clients see the short name
  if (a?.workout) a.workout.exercises = [...a.workout.exercises].sort((x, y) => x.position - y.position);
  return a;
}

export async function logsFor(assignmentId: string): Promise<SetLog[]> {
  return chk(await supabase.from('set_logs').select('*').eq('assignment_id', assignmentId)) as SetLog[];
}

// all my logged sets, with the date of their workout (for "Previous" and new bests)
export async function myLogs(uid: string): Promise<SetLog[]> {
  const rows = chk(await supabase.from('set_logs').select('*,assignment:assignments(scheduled_on)').eq('client_id', uid).order('updated_at', { ascending: false }).limit(5000)) as (SetLog & { assignment?: { scheduled_on: string } })[];
  return rows.map(l => ({ ...l, scheduled_on: l.assignment?.scheduled_on }));
}

// "Previous": for each set number, what was ticked the last time this exercise was done on another day.
// A set skipped that day falls back to the workout before it. A completed workout only looks at days before its own.
const exKey = (s: string) => String(s || '').trim().replace(/\s+/g, ' ').toLowerCase();
export function prevSets(all: SetLog[], e: { id: string; name: string }, a: { id: string; scheduled_on: string; completed_at: string | null }): Record<number, SetLog> {
  const out: Record<number, SetLog> = {}, day = (l: SetLog) => l.scheduled_on || '';
  all.filter(l => l.done && l.assignment_id !== a.id && exKey(l.exercise_name) === exKey(e.name) && (a.completed_at ? day(l) < a.scheduled_on : day(l) !== a.scheduled_on))
    .sort((x, y) => day(y).localeCompare(day(x)) || Number(y.workout_exercise_id === e.id) - Number(x.workout_exercise_id === e.id) || String(y.updated_at).localeCompare(String(x.updated_at)))
    .forEach(l => { out[l.set_no] ??= l; });
  return out;
}

export async function saveSet(uid: string, row: SetLog) {
  chk(await supabase.from('set_logs').upsert({ ...row, client_id: uid, updated_at: new Date().toISOString() }, { onConflict: 'assignment_id,workout_exercise_id,set_no' }));
}

// Only for a set the client added on top of the coach's
export async function removeSet(assignmentId: string, exId: string, n: number) {
  chk(await supabase.from('set_logs').delete().eq('assignment_id', assignmentId).eq('workout_exercise_id', exId).eq('set_no', n));
}

// The client's own note on each exercise. null = the database setup hasn't been run yet, so the note box stays hidden.
export type ExNote = { assignment_id: string; workout_exercise_id: string | null; exercise_name: string; note: string };
export async function exNotesFor(assignmentId: string): Promise<ExNote[] | null> {
  const r = await supabase.from('exercise_notes').select('assignment_id,workout_exercise_id,exercise_name,note').eq('assignment_id', assignmentId);
  return r.error ? null : (r.data as ExNote[]);
}
export async function saveExNote(uid: string, row: ExNote & { workout_exercise_id: string }) {
  if (!row.note) { chk(await supabase.from('exercise_notes').delete().eq('assignment_id', row.assignment_id).eq('workout_exercise_id', row.workout_exercise_id)); return; }
  chk(await supabase.from('exercise_notes').upsert({ ...row, client_id: uid, updated_at: new Date().toISOString() }, { onConflict: 'assignment_id,workout_exercise_id' }));
}

// false: the workout and comment are saved, but the database can't store ratings yet (the rating step in supabase/schema.sql)
export async function completeAssignment(id: string, note: string, rating: number | null): Promise<boolean> {
  const r = await supabase.rpc('complete_assignment', { p_id: id, p_note: note, p_rating: rating });
  if (r.error?.code === 'PGRST202') { chk(await supabase.rpc('complete_assignment', { p_id: id, p_note: note })); return rating == null; }
  chk(r); return true;
}

// seconds for timed sets like "40 s" or "1 min" (same rule as the web app)
export function holdSecs(reps: string): number {
  const s = String(reps || '');
  let m = s.match(/(\d+)\s*(?:s|sec|secs|seconds|ث)\b/i);
  if (m) return Number(m[1]);
  m = s.match(/(\d+)\s*min/i);
  return m ? Number(m[1]) * 60 : 0;
}
export const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
