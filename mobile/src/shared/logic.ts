// Business rules ported from the web app (app/app.js) so both apps calculate the same way.

export type Exercise = { name: string; sets: number; reps: string; rest_sec: number | null };

// Workout time: each strength set 1.5–2 min, each exercise's rest between sets (not after the last set),
// timed parts at their real time, distances about a minute. Warm-up and cool-down not counted.
const SET_MIN = 1.5, SET_MAX = 2;
const timedMin = (reps: string) => {
  const r = String(reps || '').toLowerCase(), m = r.match(/(\d+(?:\.\d+)?)\s*(min|s\b|sec)/);
  if (!m) return 0;
  const mins = Number(m[1]) * (m[2] === 'min' ? 1 : 1 / 60);
  return mins * (/each|side|per (leg|arm)/.test(r) ? 2 : 1);
};
const isDistance = (reps: string) => /\d\s*(m|km)\b/i.test(String(reps || '')) && !/min/i.test(String(reps || ''));
export function estMin(ex: Exercise[]): string {
  let lo = 0, hi = 0, strength = false;
  ex.forEach(e => {
    const n = Number(e.sets) || 0, d = timedMin(e.reps);
    if (d) { lo += n * d; hi += n * d; }
    else if (isDistance(e.reps)) { lo += n; hi += n * 1.5; }
    else { strength = true; lo += n * SET_MIN; hi += n * SET_MAX; }
  });
  const rest = ex.reduce((n, e) => n + (Number(e.sets) || 0) * (Number(e.rest_sec) || 0), 0) - (Number(ex[ex.length - 1]?.rest_sec) || 0);
  const r5 = (m: number) => Math.max(5, Math.round(m / 5) * 5), restMin = Math.max(0, rest) / 60;
  const L = r5(lo + restMin); let H = r5(hi + restMin);
  if (H <= L) { if (!strength) return `${L}`; H = L + 5; }
  return `${L}–${H}`;
}

// Dates the same way as the web app (local time, YYYY-MM-DD)
export const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
export const addDays = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
export const parseDay = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export function relDay(s: string, t: (k: string) => string): string {
  const diff = Math.round((parseDay(s).getTime() - today().getTime()) / 86400000);
  if (diff === 0) return t('today');
  if (diff === 1) return t('tomorrow');
  if (diff === -1) return t('yesterday');
  return parseDay(s).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
}
