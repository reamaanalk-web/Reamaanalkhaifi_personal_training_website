// Client: Progress. Workouts done, week streak and new bests; a chart of the heaviest weight per workout for each
// exercise (tap a chip to switch); recent workouts grouped by date with "New best". Mirrors #/progress in the web app.
import { useCallback, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Pressable, smooth } from '../../components/motion';
import { router, useFocusEffect } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Button, Label, Loading, Muted, Screen } from '../../components/ui';
import { Chip } from '../../components/Gear';
import { WeightChart } from '../../components/WeightChart';
import { Chevron } from '../../components/Icon';
import { useAuth } from '../../lib/auth';
import { byDay } from '../../lib/clients';
import { analyse, myAssignments, myLogs, wName, type MyAssignment, type MyLog } from '../../lib/mine';
import { fonts, useTheme, radius } from '../../lib/theme';
import { addDays, parseDay, relDay, today, ymd } from '../../shared/logic';
import { measurements } from '../../lib/measurements';
import { t } from '../../shared/strings';

export default function Progress() {
  const c = useTheme();
  const { me } = useAuth();
  const [data, setData] = useState<{ asg: MyAssignment[]; logs: MyLog[] } | null>(null);
  const [pick, setPick] = useState<string | null>(null);
  const [bmLast, setBmLast] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const load = useCallback(async () => {
    if (!me) return;
    const [asg, logs] = await Promise.all([myAssignments(me.id, '2000-01-01', ymd(today())), myLogs(me.id)]);
    setData({ asg, logs });
    measurements(me.id).then(m => setBmLast(m?.[0]?.taken_on || null)).catch(() => {});
  }, [me]);
  useFocusEffect(useCallback(() => { load().catch(() => setData({ asg: [], logs: [] })); }, [load]));

  const bmLink = (
    <Pressable onPress={() => router.push('/body/me')} accessibilityRole="button" style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: radius.box, padding: 14, marginBottom: 12, backgroundColor: pressed ? c.tint : c.bg })}>
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: fonts.bold, fontSize: 15, color: c.ink }}>{t('body_measurements')}</Text>
        <Muted style={{ fontSize: 13 }}>{bmLast ? t('bm_last', { d: parseDay(bmLast).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) }) : t('add_measurements')}</Muted>
      </View>
      <Chevron dir="right" color={c.mut} strokeWidth={3} size={16} />
    </Pressable>
  );
  const refresh = async () => { setRefreshing(true); await load().catch(() => {}); setRefreshing(false); };
  if (!data) return <Screen title={t('your_progress')}><Loading /></Screen>;
  const done = data.asg.filter(a => a.completed_at).sort((x, y) => y.scheduled_on.localeCompare(x.scheduled_on));
  if (!done.length) return (
    <Screen title={t('your_progress')} refreshing={refreshing} onRefresh={refresh}>
      {bmLink}
      <Muted style={{ marginVertical: 12 }}>{t('no_progress')}</Muted>
      <Button title={t('tab_today')} onPress={() => router.navigate('/today')} />
    </Screen>
  );
  const { series, bestIn, bests } = analyse(data.logs);
  const names = Object.keys(series).filter(n => series[n].length).sort((a, b) => series[b].length - series[a].length);
  const cur = pick && names.includes(pick) ? pick : names[0];
  const s = cur ? series[cur] : [];
  const gain = s.length > 1 ? s[s.length - 1].w - s[0].w : 0;
  // week streak: weeks in a row with at least one finished workout (this week counts once you've trained)
  const wk = (d: Date) => ymd(addDays(d, -d.getDay()));
  const weeks = new Set(done.map(a => wk(parseDay(a.scheduled_on))));
  let w = addDays(today(), -today().getDay()), streak = 0;
  if (!weeks.has(ymd(w))) w = addDays(w, -7);
  while (weeks.has(ymd(w))) { streak++; w = addDays(w, -7); }
  const stat = (v: number, label: string) => (
    <View style={{ flex: 1, backgroundColor: c.bg, borderRadius: radius.box, padding: 12 }}>
      <Text style={{ fontFamily: fonts.heading, fontSize: 26, color: c.ink }}>{v}</Text>
      <Text style={{ fontSize: 12, color: c.mut, fontFamily: fonts.body }}>{label}</Text>
    </View>
  );

  return (
    <Screen kicker={t('since', { d: parseDay(done[done.length - 1].scheduled_on).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) })} title={t('your_progress')} refreshing={refreshing} onRefresh={refresh}>
      {bmLink}
      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>{stat(done.length, t('workouts'))}{stat(streak, t('week_streak'))}{stat(bests, t('new_bests'))}</View>
      {names.length ? (
        <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -18 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 18, paddingBottom: 12 }}>
            {names.map(n => <Chip key={n} label={n} on={n === cur} onPress={() => { Haptics.selectionAsync(); smooth(); setPick(n); }} />)}
          </ScrollView>
          <View style={{ backgroundColor: c.bg, borderRadius: radius.box, padding: 14, marginBottom: 6 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
              <Text style={{ flex: 1, fontFamily: fonts.bold, fontSize: 16, color: c.ink }}>{cur}</Text>
              {gain ? <Text style={{ fontFamily: fonts.bold, fontSize: 13, color: gain > 0 ? c.done : c.red, backgroundColor: (gain > 0 ? c.done : c.red) + '1F', paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.tag, overflow: 'hidden' }}>{gain > 0 ? '+' : ''}{Number(gain.toFixed(1))} {t('kg')}</Text> : null}
            </View>
            <WeightChart points={s} />
          </View>
        </>
      ) : null}
      <Label>{t('recent_workouts')}</Label>
      {byDay(done.slice(0, 12)).map(([d, as]) => (
        <View key={d} style={{ borderRadius: radius.box, padding: 6, marginBottom: 10, backgroundColor: c.bg }}>
          <Text style={{ fontFamily: fonts.bold, fontSize: 12, letterSpacing: 0.5, textTransform: 'uppercase', color: c.mut, paddingHorizontal: 10, paddingTop: 8, paddingBottom: 4 }}>{relDay(d, t)}</Text>
          {as.map(a => (
            <Pressable key={a.id} onPress={() => router.push(`/do/${a.id}`)} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 10, paddingVertical: 10, borderRadius: radius.ctl, backgroundColor: pressed ? c.soft : 'transparent' })}>
              <Text style={{ flex: 1, fontFamily: fonts.semibold, fontSize: 15, color: c.ink }}>{wName(a.workout)}</Text>
              {a.rating ? <Text style={{ fontSize: 13, fontFamily: fonts.semibold, color: c.mut }}>{a.rating}/10</Text> : null}
              {bestIn.has(a.id) ? <Text style={{ fontSize: 11, fontFamily: fonts.bold, color: '#fff', backgroundColor: c.red, paddingHorizontal: 7, paddingVertical: 2, borderRadius: radius.tag, overflow: 'hidden' }}>{t('new_best')}</Text> : null}
              <Chevron dir="right" color={c.mut} strokeWidth={3} size={16} />
            </Pressable>
          ))}
        </View>
      ))}
    </Screen>
  );
}
