// Client: today's workouts and what's coming up (live from Supabase), grouped by date like the web app.
import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Button, Card, Label, Loading, Muted, Screen } from '../../components/ui';
import { useAuth } from '../../lib/auth';
import { chk, supabase } from '../../lib/supabase';
import { fonts, useTheme } from '../../lib/theme';
import { addDays, estMin, relDay, today, ymd, type Exercise } from '../../shared/logic';
import { t } from '../../shared/strings';

type Assignment = { id: string; scheduled_on: string; completed_at: string | null; workout: { name: string; client_name?: string | null; notes: string | null; exercises: Exercise[] } | null };

export default function Today() {
  const c = useTheme();
  const { me } = useAuth();
  const [list, setList] = useState<Assignment[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const load = useCallback(async () => {
    if (!me) return;
    const sel = 'id,scheduled_on,completed_at,workout:workouts(name,notes,exercises:workout_exercises(name,sets,reps,rest_sec))';
    const rows = chk(await supabase.from('assignments').select(sel).eq('client_id', me.id).gte('scheduled_on', ymd(today())).lte('scheduled_on', ymd(addDays(today(), 28))).order('scheduled_on')) as unknown as Assignment[];
    setList(rows);
  }, [me]);
  useFocusEffect(useCallback(() => { load().catch(() => setList([])); }, [load]));

  const h = new Date().getHours(), first = (me?.full_name || '').split(' ')[0];
  const t0 = ymd(today());
  const todays = (list || []).filter(a => a.scheduled_on === t0);
  const next = (list || []).filter(a => a.scheduled_on > t0 && !a.completed_at);
  const days = [...new Set(next.map(a => a.scheduled_on))].slice(0, 3);

  return (
    <Screen kicker={new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' })} title={t(h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening', { name: first })}
      refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load().catch(() => {}); setRefreshing(false); }}>
      {!list ? <Loading /> : todays.length ? (
        <View style={[styles.hero, { backgroundColor: c.dark ? '#2A1D20' : '#141414' }]}>
          {todays.map((a, i) => (
            <View key={a.id} style={i ? styles.sep : undefined}>
              {i === 0 ? <Text style={styles.heroKicker}>{t('today')} · {t('from_coach')}</Text> : null}
              <Text style={styles.heroTitle}>{a.workout?.name}</Text>
              <Text style={styles.heroMeta}>{t('n_exercises', { n: a.workout?.exercises.length || 0 })} · {t('about_min', { n: estMin(a.workout?.exercises || []) })}</Text>
              {a.workout?.notes ? <Text style={styles.heroNote}>{a.workout.notes}</Text> : null}
              <Button title={a.completed_at ? t('done_view') : t('start')} onPress={() => router.push(`/do/${a.id}`)} />
            </View>
          ))}
        </View>
      ) : (
        <Card><Text style={{ fontFamily: fonts.bold, fontSize: 17, color: c.ink }}>{t('rest_day')}</Text><Muted>{t('rest_day_sub')}</Muted></Card>
      )}
      {days.length ? <Label>{t('coming_up')}</Label> : null}
      {days.map(d => (
        <Card key={d}>
          <Text style={{ fontFamily: fonts.bold, fontSize: 12, color: c.mut, marginBottom: 6 }}>{relDay(d, t)}</Text>
          {next.filter(a => a.scheduled_on === d).map(a => (
            <Text key={a.id} style={{ fontFamily: fonts.semibold, fontSize: 15, color: c.ink, paddingVertical: 4 }}>{a.workout?.name}</Text>
          ))}
        </Card>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: 20, padding: 16, marginBottom: 12 },
  sep: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(255,255,255,.2)', marginTop: 14, paddingTop: 14 },
  heroKicker: { color: '#E6CFCC', fontSize: 12, fontFamily: fonts.body },
  heroTitle: { color: '#fff', fontFamily: fonts.heading, fontSize: 23, marginTop: 4, marginBottom: 4 },
  heroMeta: { color: '#E6CFCC', fontSize: 13, fontFamily: fonts.body },
  heroNote: { color: '#E6CFCC', fontSize: 13, fontFamily: fonts.body, fontStyle: 'italic', marginTop: 8 },
});
