// Client: progress (first version: finished workouts count and recent workouts, live from Supabase).
import { useCallback, useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { Card, Label, Loading, Muted, Screen } from '../../components/ui';
import { useAuth } from '../../lib/auth';
import { chk, supabase } from '../../lib/supabase';
import { fonts, useTheme } from '../../lib/theme';
import { relDay } from '../../shared/logic';
import { t } from '../../shared/strings';

type Done = { id: string; scheduled_on: string; workout: { name: string } | null };

export default function Progress() {
  const c = useTheme();
  const { me } = useAuth();
  const [list, setList] = useState<Done[] | null>(null);
  const load = useCallback(async () => {
    if (!me) return;
    setList(chk(await supabase.from('assignments').select('id,scheduled_on,workout:workouts(name)').eq('client_id', me.id).not('completed_at', 'is', null).order('scheduled_on', { ascending: false }).limit(30)) as unknown as Done[]);
  }, [me]);
  useEffect(() => { load().catch(() => setList([])); }, [load]);

  return (
    <Screen title={t('your_progress')}>
      {!list ? <Loading /> : (
        <>
          <View style={{ backgroundColor: c.tint, borderRadius: 16, padding: 14, marginBottom: 8 }}>
            <Text style={{ fontFamily: fonts.bold, fontSize: 26, color: c.ink }}>{list.length}</Text>
            <Muted>{t('workouts')}</Muted>
          </View>
          {list.length ? <Label>{t('recent_workouts')}</Label> : <Muted>{t('no_progress')}</Muted>}
          {list.slice(0, 12).map(a => (
            <Card key={a.id}>
              <Text style={{ fontFamily: fonts.bold, fontSize: 12, color: c.mut }}>{relDay(a.scheduled_on, t)}</Text>
              <Text style={{ fontFamily: fonts.semibold, fontSize: 15, color: c.ink, marginTop: 4 }}>{a.workout?.name}</Text>
            </Card>
          ))}
        </>
      )}
    </Screen>
  );
}
