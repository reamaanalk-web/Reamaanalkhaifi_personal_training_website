// Coach: your clients (live from Supabase). Pull down to refresh.
import { useCallback, useEffect, useState } from 'react';
import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { Avatar, Card, Loading, Muted, Screen } from '../../components/ui';
import { chk, supabase } from '../../lib/supabase';
import type { Profile } from '../../lib/auth';
import { fonts, useTheme } from '../../lib/theme';
import { t } from '../../shared/strings';

export default function Clients() {
  const c = useTheme();
  const [list, setList] = useState<Profile[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const load = useCallback(async () => {
    const rows = chk(await supabase.from('profiles').select('*').eq('role', 'client').order('full_name')) as Profile[];
    setList(rows);
  }, []);
  useEffect(() => { load().catch(() => setList([])); }, [load]);

  const active = (list || []).filter(p => p.active);
  return (
    <Screen kicker={t('this_week')} title={t('your_clients')} refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load().catch(() => {}); setRefreshing(false); }}>
      {!list ? <Loading /> : active.length === 0 ? <Muted>{t('no_clients')}</Muted> : active.map(p => (
        <Card key={p.id} onPress={() => router.push(`/client/${p.id}`)}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Avatar name={p.full_name || p.email} id={p.id} url={p.avatar_url} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: fonts.semibold, fontSize: 16, color: c.ink }} numberOfLines={1}>{p.full_name || p.email}</Text>
              <Muted style={{ fontSize: 13 }}>{p.goal ? t('goal_x', { g: p.goal }) : p.email}</Muted>
            </View>
            <Text style={{ color: c.red, fontSize: 22, fontFamily: fonts.bold }}>›</Text>
          </View>
        </Card>
      ))}
    </Screen>
  );
}
