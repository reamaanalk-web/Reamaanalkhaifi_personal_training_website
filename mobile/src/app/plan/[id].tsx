// Coach: a client's year plan (NASM annual + monthly/weekly programming template). Annual grid: phases × months.
// Monthly plan: pick a month, add a note, and tick each day per phase, cardio or re-assess. Every tap saves (same
// client_plans row as the web app, so both stay in step). Mirrors #/plan/<id>.
import { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import { Pressable, smooth } from '../../components/motion';
import { useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { DetailScreen, Label, Loading, Muted } from '../../components/ui';
import { Chip } from '../../components/Gear';
import { toast } from '../../components/Toast';
import { Chevron } from '../../components/Icon';
import { loadClient, type ClientProfile } from '../../lib/clients';
import { chk, supabase } from '../../lib/supabase';
import { fonts, useTheme, radius } from '../../lib/theme';
import { addDays, today, ymd } from '../../shared/logic';
import { t } from '../../shared/strings';

type Plan = { goal: string; annual: string[]; months: Record<string, { note: string; cells: string[] }> };
const PHASES = [1, 2, 3, 4, 5];
const LEVEL: Record<number, 'stab' | 'str' | 'pow'> = { 1: 'stab', 2: 'str', 3: 'str', 4: 'str', 5: 'pow' };

export default function YearPlan() {
  const c = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const now = today();
  const [yr, setYr] = useState(now.getFullYear());
  const [m, setM] = useState(now.getMonth() + 1);
  const [cl, setCl] = useState<ClientProfile | null | undefined>(undefined);
  const [P, setP] = useState<Plan | null>(null);
  const [status, setStatus] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef<{ yr: number; P: Plan | null }>({ yr, P: null });
  const monthsRef = useRef<{ scrollTo: (o: { x: number; animated: boolean }) => void } | null>(null);

  useEffect(() => { loadClient(String(id)).then(setCl).catch(() => setCl(null)); }, [id]);
  const load = useCallback(async (y: number) => {
    setP(null);
    const r = chk(await supabase.from('client_plans').select('data').eq('client_id', id).eq('year', y).maybeSingle()) as { data: Partial<Plan> } | null;
    const p: Plan = { goal: '', annual: [], months: {}, ...(r?.data || {}) };
    latest.current = { yr: y, P: p }; setP(p);
  }, [id]);
  useEffect(() => { load(yr).catch(e => { toast(String((e as Error)?.message || e)); setP({ goal: '', annual: [], months: {} }); }); }, [yr, load]);

  // save half a second after the last change; each year is its own row
  const change = (next: Plan) => {
    setP(next); latest.current = { yr, P: next }; setStatus(t('saving'));
    if (timer.current) clearTimeout(timer.current);
    const y = yr;
    timer.current = setTimeout(async () => {
      try { chk(await supabase.from('client_plans').upsert({ client_id: id, year: y, data: next, updated_at: new Date().toISOString() })); setStatus(t('saved')); }
      catch (e) { setStatus(''); toast(String((e as Error)?.message || e)); }
    }, 500);
  };
  const flip = (arr: string[], k: string) => (arr.includes(k) ? arr.filter(x => x !== k) : [...arr, k]);
  const month = (P?.months[m] || { note: '', cells: [] });
  const mName = (i: number, long = false) => new Date(yr, i - 1, 1).toLocaleDateString('en-GB', { month: long ? 'long' : 'short' });
  const onCol = (kind: 'stab' | 'str' | 'pow' | 'cardio' | 'reassess') =>
    kind === 'stab' || kind === 'cardio' ? '#5C4A4C' : kind === 'pow' || kind === 'reassess' ? (c.dark ? '#F3EAEA' : '#141414') : c.red;

  const cell = (on: boolean, kind: Parameters<typeof onCol>[0], label: string, onPress: () => void, dim = false) => (
    <Pressable key={label} onPress={() => { Haptics.selectionAsync(); onPress(); }} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={label} hitSlop={1}
      style={({ pressed }) => ({ flex: 1, height: 28, borderRadius: radius.tag, borderWidth: 1, borderColor: on ? onCol(kind) : c.line, backgroundColor: on ? onCol(kind) : c.bg, opacity: dim ? 0.35 : 1, transform: [{ scale: pressed ? 0.92 : 1 }] })} />
  );
  const phBadge = (n: string) => (
    <View style={{ width: 22, height: 22, borderRadius: radius.round, backgroundColor: c.soft, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontFamily: fonts.bold, fontSize: 12, color: c.ink }}>{n}</Text></View>
  );

  // the weeks that touch the chosen month (weeks start on Sunday, like the rest of the app)
  const first = new Date(yr, m - 1, 1), last = new Date(yr, m, 0);
  const weeks: Date[] = []; for (let w = addDays(first, -first.getDay()); w <= last; w = addDays(w, 7)) weeks.push(w);
  const ROWS: [string, string, Parameters<typeof onCol>[0]][] = [...PHASES.map(ph => [`p${ph}`, String(ph), LEVEL[ph]] as [string, string, 'stab' | 'str' | 'pow']), ['cardio', t('cardio'), 'cardio'], ['reassess', t('reassess_short'), 'reassess']];
  const field = { borderWidth: 1, borderColor: c.line, borderRadius: radius.ctl, backgroundColor: c.bg, paddingHorizontal: 14, height: 48, fontSize: 16, color: c.ink, fontFamily: fonts.body } as const;

  return (
    <DetailScreen back={cl?.full_name || t('back')} right={<Text style={{ color: c.mut, fontFamily: fonts.medium, fontSize: 13 }} accessibilityLiveRegion="polite">{status}</Text>}>
      <Text style={{ fontFamily: fonts.heading, fontSize: 28, color: c.ink, marginTop: 6 }} accessibilityRole="header">{t('year_plan')}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 22, marginVertical: 8 }}>
        {[-1, 1].map(d => {
          const btn = (
            <Pressable key={d} onPress={() => { Haptics.selectionAsync(); setYr(y => y + d); }} accessibilityRole="button" accessibilityLabel={String(yr + d)}
              style={{ width: 36, height: 36, borderRadius: radius.round, backgroundColor: c.soft, alignItems: 'center', justifyContent: 'center' }}>
              <Chevron dir={d < 0 ? 'left' : 'right'} color={c.red} strokeWidth={3} size={20} />
            </Pressable>
          );
          return d < 0 ? [btn, <Text key="y" style={{ fontFamily: fonts.bold, fontSize: 20, color: c.ink }}>{yr}</Text>] : btn;
        })}
      </View>
      {!P ? <Loading /> : (
        <>
          <Label>{t('goal')}</Label>
          <TextInput style={field} value={P.goal || ''} placeholder={cl?.goal || t('plan_goal_ph')} placeholderTextColor={c.mut} maxLength={200} onChangeText={v => change({ ...P, goal: v })} />

          <Label>{t('annual_plan')}</Label>
          <View style={{ gap: 3 }}>
            <View style={{ flexDirection: 'row', gap: 3, paddingLeft: 28 }}>
              {Array.from({ length: 12 }, (_, i) => <Text key={i} style={{ flex: 1, textAlign: 'center', fontSize: 10, fontFamily: fonts.semibold, color: i + 1 === m && yr === now.getFullYear() ? c.red : c.mut }}>{mName(i + 1).slice(0, 3)}</Text>)}
            </View>
            {PHASES.map(ph => (
              <View key={ph} style={{ flexDirection: 'row', gap: 3, alignItems: 'center' }}>
                <View style={{ width: 25 }}>{phBadge(String(ph))}</View>
                {Array.from({ length: 12 }, (_, i) => { const k = `${ph}-${i + 1}`; return cell(P.annual.includes(k), LEVEL[ph], `${t('phase_' + ph)}, ${mName(i + 1, true)}`, () => change({ ...P, annual: flip(P.annual, k) })); })}
              </View>
            ))}
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, columnGap: 14, marginTop: 10 }}>
            {PHASES.map(ph => <Text key={ph} style={{ fontSize: 12, color: c.mut, fontFamily: fonts.body }}><Text style={{ color: c.ink, fontFamily: fonts.bold }}>{ph}</Text> {t('phase_' + ph)}</Text>)}
          </View>

          <Label>{t('monthly_plan')}</Label>
          <ScrollView ref={monthsRef as never} horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -18 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 18, paddingBottom: 10 }}
            onLayout={() => monthsRef.current?.scrollTo({ x: Math.max(0, (m - 3) * 70), animated: false })}>
            {Array.from({ length: 12 }, (_, i) => <Chip key={i} label={mName(i + 1) + (P.months[i + 1]?.cells?.length ? ' •' : '')} on={i + 1 === m} onPress={() => { Haptics.selectionAsync(); smooth(); setM(i + 1); }} />)}
          </ScrollView>
          <Label>{t('month_note', { m: mName(m, true) })}</Label>
          <TextInput style={field} value={month.note || ''} placeholder={t('month_note_ph')} placeholderTextColor={c.mut} maxLength={200}
            onChangeText={v => change({ ...P, months: { ...P.months, [m]: { ...month, note: v } } })} />

          {weeks.map((w, wi) => (
            <View key={ymd(w)} style={{ backgroundColor: c.bg, borderRadius: radius.box, padding: 12, marginTop: 12 }}>
              <Text style={{ fontFamily: fonts.semibold, color: c.ink, fontSize: 14, marginBottom: 8 }}>{t('week_n', { n: wi + 1 })}  <Text style={{ color: c.mut, fontFamily: fonts.body }}>{w.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</Text></Text>
              <View style={{ gap: 4 }}>
                <View style={{ flexDirection: 'row', gap: 4, paddingLeft: 78 }}>
                  {[0, 1, 2, 3, 4, 5, 6].map(i => { const d = addDays(w, i), out = d.getMonth() !== m - 1;
                    return <View key={i} style={{ flex: 1, alignItems: 'center', opacity: out ? 0.4 : 1 }}>
                      <Text style={{ fontSize: 10, fontFamily: fonts.semibold, color: ymd(d) === ymd(now) ? c.red : c.mut }}>{d.toLocaleDateString('en-GB', { weekday: 'narrow' })}</Text>
                      <Text style={{ fontSize: 10, fontFamily: fonts.medium, color: ymd(d) === ymd(now) ? c.red : c.mut }}>{d.getDate()}</Text>
                    </View>; })}
                </View>
                {ROWS.map(([r, label, kind]) => (
                  <View key={r} style={{ flexDirection: 'row', gap: 4, alignItems: 'center' }}>
                    <View style={{ width: 74 }}>{r.startsWith('p') ? phBadge(label) : <Text style={{ fontSize: 11, color: c.ink, fontFamily: fonts.medium }} numberOfLines={1}>{label}</Text>}</View>
                    {[0, 1, 2, 3, 4, 5, 6].map(i => { const d = addDays(w, i), k = `${r}@${ymd(d)}`, out = d.getMonth() !== m - 1;
                      return cell(month.cells.includes(k), kind, `${r.startsWith('p') ? t('phase_' + r.slice(1)) : label}, ${d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' })}`,
                        () => change({ ...P, months: { ...P.months, [m]: { ...month, cells: flip(month.cells, k) } } }), out); })}
                  </View>
                ))}
              </View>
            </View>
          ))}
          <Muted style={{ fontSize: 12, marginTop: 12 }}>{t('saved')} · {cl?.full_name}</Muted>
        </>
      )}
    </DetailScreen>
  );
}
