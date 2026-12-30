// Client: Today. Week strip (swipe week by week, tap a day to see it), that day's workouts from the coach,
// "In this workout" (optional, remembered), and what's coming up (view only). Mirrors #/today in the web app.
import { useCallback, useEffect, useState } from 'react';
import { LayoutAnimation, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { Button, Label, Loading, Muted, Screen } from '../../components/ui';
import { WeekStrip, type DayMark } from '../../components/WeekStrip';
import { useAuth } from '../../lib/auth';
import { byDay } from '../../lib/clients';
import { myAssignments, wName, type MyAssignment } from '../../lib/mine';
import { fonts, useTheme, radius } from '../../lib/theme';
import { addDays, estMin, relDay, today, ymd } from '../../shared/logic';
import { Chevron } from '../../components/Icon';
import { t } from '../../shared/strings';

const RANK: Record<DayMark, number> = { missed: 3, today: 2, up: 1, done: 0 };

export default function Today() {
  const c = useTheme();
  const { me } = useAuth();
  const t0 = ymd(today());
  const [list, setList] = useState<MyAssignment[] | null>(null);
  const [sel, setSel] = useState(t0);
  const [showEx, setShowEx] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  useEffect(() => { AsyncStorage.getItem('show-ex').then(v => setShowEx(v === '1')).catch(() => {}); }, []);

  const load = useCallback(async () => {
    if (!me) return;
    const ws = addDays(today(), -today().getDay());
    setList(await myAssignments(me.id, ymd(addDays(ws, -28)), ymd(addDays(today(), 63))));
  }, [me]);
  useFocusEffect(useCallback(() => { load().catch(() => setList([])); }, [load]));

  const marks: Record<string, DayMark> = {};
  (list || []).forEach(a => {
    const s: DayMark = a.completed_at ? 'done' : a.scheduled_on < t0 ? 'missed' : a.scheduled_on === t0 ? 'today' : 'up';
    const cur = marks[a.scheduled_on]; if (!cur || RANK[s] > RANK[cur]) marks[a.scheduled_on] = s;
  });
  const items = (list || []).filter(a => a.scheduled_on === sel);
  const next = byDay((list || []).filter(a => a.scheduled_on > sel && !a.completed_at)).slice(0, 3);
  const nEx = items.reduce((n, a) => n + a.workout.exercises.length, 0);
  const h = new Date().getHours(), first = (me?.full_name || '').split(' ')[0];
  const toggleEx = () => { Haptics.selectionAsync(); LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut); setShowEx(v => { AsyncStorage.setItem('show-ex', v ? '0' : '1').catch(() => {}); return !v; }); };

  return (
    <Screen kicker={new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' })} title={t(h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening', { name: first })}
      refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load().catch(() => {}); setRefreshing(false); }}>
      <WeekStrip selected={sel} marks={marks} onPick={d => { Haptics.selectionAsync(); LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut); setSel(d); }} />
      <View style={{ height: 10 }} />
      {!list ? <Loading /> : items.length ? (
        <View style={[styles.hero, { backgroundColor: c.dark ? '#2A1D20' : '#141414' }]}>
          {items.map((a, i) => {
            const past = a.scheduled_on < t0;
            return (
              <View key={a.id} style={i ? styles.sep : undefined}>
                {i === 0 ? <Text style={styles.heroKicker}>{relDay(a.scheduled_on, t)} · {t('from_coach')}</Text> : null}
                <Text style={styles.heroTitle}>{wName(a.workout)}</Text>
                <Text style={styles.heroMeta}>{t('n_exercises', { n: a.workout.exercises.length })} · {t('about_min', { n: estMin(a.workout.exercises) })}</Text>
                {a.workout.notes ? <Text style={styles.heroNote}>{a.workout.notes}</Text> : null}
                {!a.completed_at && past ? <Text style={[styles.heroNote, { color: '#FFB4B4', fontStyle: 'normal' }]}>{t('missed_can_do')}</Text> : null}
                <Button title={a.completed_at ? t('done_view') : t('start')} kind={a.completed_at ? 'ghost' : 'primary'} onPress={() => router.push(`/do/${a.id}`)} />
              </View>
            );
          })}
        </View>
      ) : (
        <View style={{ borderWidth: 1, borderColor: c.line, borderRadius: radius.box, padding: 16, marginBottom: 12 }}>
          <Text style={{ fontFamily: fonts.bold, fontSize: 17, color: c.ink }}>{t('rest_day')}</Text>
          <Muted>{t('rest_day_sub')}</Muted>
        </View>
      )}

      {items.length ? (
        <View style={{ borderWidth: 1, borderColor: c.line, borderRadius: radius.box, overflow: 'hidden', marginBottom: 6 }}>
          <Pressable onPress={toggleEx} accessibilityRole="button" accessibilityState={{ expanded: showEx }} style={{ flexDirection: 'row', alignItems: 'center', padding: 14 }}>
            <Text style={{ flex: 1, fontFamily: fonts.semibold, fontSize: 15, color: c.ink }}>{t(items.length > 1 ? 'in_these_workouts' : 'in_this_workout')}</Text>
            <Muted style={{ fontSize: 13, marginRight: 8 }}>{t('n_exercises', { n: nEx })}</Muted>
            <Chevron dir={showEx ? 'up' : 'down'} color={c.mut} />
          </Pressable>
          {showEx ? items.map(a => (
            <View key={a.id} style={{ borderTopWidth: 1, borderTopColor: c.soft, paddingHorizontal: 14, paddingBottom: 8 }}>
              {items.length > 1 ? <Text style={{ fontFamily: fonts.bold, fontSize: 12, letterSpacing: 0.5, textTransform: 'uppercase', color: c.mut, paddingTop: 10 }}>{wName(a.workout)}</Text> : null}
              {a.workout.exercises.map((e, k) => (
                <View key={e.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 9 }}>
                  <View style={{ width: 28, height: 28, borderRadius: radius.round, backgroundColor: c.soft, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontFamily: fonts.bold, fontSize: 12, color: c.ink }}>{k + 1}</Text></View>
                  <Text style={{ flex: 1, fontFamily: fonts.medium, fontSize: 15, color: c.ink }}>{e.name}</Text>
                  <Text style={{ fontFamily: fonts.semibold, fontSize: 14, color: c.mut }}>{e.sets} × {e.reps}</Text>
                </View>
              ))}
            </View>
          )) : null}
        </View>
      ) : null}

      {next.length ? <Label>{t('coming_up')}</Label> : null}
      {next.map(([d, as]) => (
        <View key={d} style={{ borderWidth: 1, borderColor: c.line, borderRadius: radius.box, padding: 14, marginBottom: 10, backgroundColor: c.tint }}>
          <Text style={{ fontFamily: fonts.bold, fontSize: 12, letterSpacing: 0.5, textTransform: 'uppercase', color: c.mut, marginBottom: 4 }}>{relDay(d, t)}</Text>
          {as.map(a => <Text key={a.id} style={{ fontFamily: fonts.semibold, fontSize: 15, color: c.ink, paddingVertical: 4 }}>{wName(a.workout)}</Text>)}
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: radius.box, padding: 16, marginBottom: 12 },
  sep: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(255,255,255,.2)', marginTop: 14, paddingTop: 14 },
  heroKicker: { color: '#E6CFCC', fontSize: 12, fontFamily: fonts.body },
  heroTitle: { color: '#fff', fontFamily: fonts.heading, fontSize: 23, marginTop: 4, marginBottom: 4 },
  heroMeta: { color: '#E6CFCC', fontSize: 13, fontFamily: fonts.body },
  heroNote: { color: '#E6CFCC', fontSize: 13, fontFamily: fonts.body, fontStyle: 'italic', marginTop: 8 },
});
