// Client-side reads: my assigned workouts (with the short "name clients see" when the coach set one) and my logged sets.
import { chk, supabase } from './supabase';
import type { CExercise } from './clients';

export type MyAssignment = { id: string; scheduled_on: string; completed_at: string | null; workout: { name: string; client_name?: string | null; notes: string | null; exercises: CExercise[] } };
let withX = true;
const SEL = (x: boolean) => `id,scheduled_on,completed_at,workout:workouts(name,${x ? 'client_name,' : ''}notes,exercises:workout_exercises(id,position,name,sets,reps,rest_sec))`;

export async function myAssignments(uid: string, from: string, to: string): Promise<MyAssignment[]> {
  const q = (x: boolean) => supabase.from('assignments').select(SEL(x)).eq('client_id', uid).gte('scheduled_on', from).lte('scheduled_on', to).order('scheduled_on');
  let r = await q(withX);
  if (r.error && withX && /client_name/i.test(r.error.message || '')) { withX = false; r = await q(false); }
  return (chk(r) as unknown as MyAssignment[]).filter(a => a.workout).map(a => ({ ...a, workout: { ...a.workout, exercises: [...(a.workout.exercises || [])].sort((x, y) => x.position - y.position) } }));
}
// Clients see the short name when the coach gave one
export const wName = (w: { name: string; client_name?: string | null }) => w.client_name || w.name;

export type MyLog = { assignment_id: string; exercise_name: string; weight: number | null; reps: number | null; done: boolean; updated_at: string; scheduled_on?: string };
export async function myLogs(uid: string): Promise<MyLog[]> {
  const rows = chk(await supabase.from('set_logs').select('*,assignment:assignments(scheduled_on)').eq('client_id', uid).limit(5000)) as (MyLog & { assignment?: { scheduled_on: string } })[];
  return rows.map(l => ({ ...l, scheduled_on: l.assignment?.scheduled_on }));
}
// Per exercise: heaviest weight per workout in date order; a workout that beats every earlier one is a new best (same as the web app)
export function analyse(logs: MyLog[]) {
  const per: Record<string, Record<string, { a: string; d: string; w: number; r: number }>> = {};
  logs.filter(l => l.done && l.weight != null).forEach(l => {
    const k = l.exercise_name, d = l.scheduled_on || l.updated_at.slice(0, 10);
    per[k] = per[k] || {}; const cur = per[k][l.assignment_id];
    if (!cur || Number(l.weight) > cur.w || (Number(l.weight) === cur.w && (l.reps || 0) > cur.r)) per[k][l.assignment_id] = { a: l.assignment_id, d, w: Number(l.weight), r: l.reps || 0 };
  });
  const series: Record<string, { d: string; w: number }[]> = {}, bestIn = new Set<string>(); let bests = 0;
  Object.entries(per).forEach(([k, m]) => {
    const arr = Object.values(m).sort((x, y) => x.d.localeCompare(y.d)); let top = -1;
    arr.forEach((p, i) => { if (i > 0 && p.w > top) { bests++; bestIn.add(p.a); } top = Math.max(top, p.w); });
    series[k] = arr;
  });
  return { series, bestIn, bests };
}
