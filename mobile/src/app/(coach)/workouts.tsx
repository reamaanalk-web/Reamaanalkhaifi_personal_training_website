// Coach: my workouts (live from Supabase), in your saved order, with the same time estimate as the web app.
import { useCallback, useEffect, useState } from 'react';
import { Text } from 'react-native';
import { Card, Loading, Muted, Screen } from '../../components/ui';
import { supabase } from '../../lib/supabase';
import { fonts, useTheme } from '../../lib/theme';
import { estMin, type Exercise } from '../../shared/logic';
import { t } from '../../shared/strings';

type Workout = { id: string; name: string; exercises: (Exercise & { position: number })[] };

export default function Workouts() {
  const c = useTheme();
  const [list, setList] = useState<Workout[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const load = useCallback(async () => {
    const q = () => supabase.from('workouts').select('id,name,exercises:workout_exercises(name,sets,reps,rest_sec,position)').eq('archived', false);
    let r = await q().order('position', { ascending: true, nullsFirst: true }).order('created_at', { ascending: false });
    if (r.error) r = await q().order('created_at', { ascending: false });
    if (r.error) throw r.error;
    setList((r.data as Workout[]).map(w => ({ ...w, exercises: [...w.exercises].sort((a, b) => a.position - b.position) })));
  }, []);
  useEffect(() => { load().catch(() => setList([])); }, [load]);

  return (
    <Screen title={t('tab_workouts')} refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load().catch(() => {}); setRefreshing(false); }}>
      {!list ? <Loading /> : list.length === 0 ? <Muted>{t('no_workouts')}</Muted> : list.map(w => (
        <Card key={w.id} onPress={() => {}}>
          <Text style={{ fontFamily: fonts.semibold, fontSize: 16, color: c.ink }}>{w.name}</Text>
          <Muted style={{ fontSize: 13, marginTop: 2 }} >
            {t('n_exercises', { n: w.exercises.length })} · {t('about_min', { n: estMin(w.exercises) })} · {w.exercises.slice(0, 3).map(e => e.name).join(', ')}{w.exercises.length > 3 ? '…' : ''}
          </Muted>
        </Card>
      ))}
    </Screen>
  );
}
