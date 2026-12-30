// Coach: your clients (live from Supabase). Invite a client, open one, see who hasn't logged in yet,
// and paused clients under a fold. Bell in the corner for consultation requests. Pull down to refresh.
import { useCallback, useState } from 'react';
import { LayoutAnimation, Pressable, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Avatar, Button, Card, Label, Loading, Muted, Screen } from '../../components/ui';
import { Bell } from '../../components/Bell';
import { toast } from '../../components/Toast';
import { chk, supabase } from '../../lib/supabase';
import { listInvites, removeInvite, type Invite } from '../../lib/consults';
import type { Profile } from '../../lib/auth';
import { fonts, useTheme, radius } from '../../lib/theme';
import { Chevron } from '../../components/Icon';
import { t } from '../../shared/strings';

export default function Clients() {
  const c = useTheme();
  const [list, setList] = useState<Profile[] | null>(null);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [armed, setArmed] = useState<string | null>(null);
  const [showGone, setShowGone] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const load = useCallback(async () => {
    const rows = chk(await supabase.from('profiles').select('*').eq('role', 'client').order('full_name')) as Profile[];
    setList(rows);
    setInvites(await listInvites().catch(() => []));
  }, []);
  useFocusEffect(useCallback(() => { load().catch(() => setList([])); }, [load]));

  const active = (list || []).filter(p => p.active), gone = (list || []).filter(p => !p.active);
  const emails = new Set((list || []).map(p => p.email));
  const pending = invites.filter(i => !emails.has(i.email));
  const row = (p: Profile) => (
    <Card key={p.id} onPress={() => router.push(`/client/${p.id}`)}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Avatar name={p.full_name || p.email} id={p.id} url={p.avatar_url} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: fonts.semibold, fontSize: 16, color: c.ink }} numberOfLines={1}>{p.full_name || p.email}</Text>
          <Muted style={{ fontSize: 13 }}>{p.goal ? t('goal_x', { g: p.goal }) : p.email}</Muted>
        </View>
        <Chevron dir="right" color={c.mut} strokeWidth={3} size={18} />
      </View>
    </Card>
  );
  const dropInvite = async (email: string) => {
    if (armed !== email) { setArmed(email); Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning); setTimeout(() => setArmed(a => (a === email ? null : a)), 3000); return; }
    setArmed(null);
    try { await removeInvite(email); LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut); setInvites(v => v.filter(i => i.email !== email)); toast(t('removed')); }
    catch (e) { toast(String((e as Error)?.message || e)); }
  };

  return (
    <Screen right={<Bell />} kicker={t('this_week')} title={t('your_clients')} refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load().catch(() => {}); setRefreshing(false); }}>
      <View style={{ marginBottom: 6 }}><Button title={`+ ${t('invite_client')}`} onPress={() => router.push('/invite')} /></View>
      {!list ? <Loading /> : active.length === 0 ? <Muted style={{ marginTop: 10 }}>{t('no_clients')}</Muted> : active.map(row)}

      {pending.length ? (
        <>
          <Label>{t('waiting_login')}</Label>
          {pending.map(i => (
            <View key={i.email} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderStyle: 'dashed', borderColor: c.line, borderRadius: radius.box, padding: 12, marginBottom: 10 }}>
              <View style={{ width: 44, height: 44, borderRadius: radius.round, borderWidth: 1, borderColor: c.line, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ color: c.mut, fontFamily: fonts.bold }}>{(i.full_name || '?').split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase()}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: fonts.semibold, fontSize: 15, color: c.ink }} numberOfLines={1}>{i.full_name}</Text>
                <Muted style={{ fontSize: 13 }}>{i.email}</Muted>
              </View>
              <Pressable onPress={() => dropInvite(i.email)} hitSlop={8} accessibilityRole="button" accessibilityLabel={`${t('remove')}: ${i.full_name}`}
                style={{ paddingHorizontal: armed === i.email ? 10 : 0, minWidth: 36, height: 36, borderRadius: radius.round, borderWidth: 1, borderColor: armed === i.email ? c.red : c.line, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ color: c.red, fontFamily: fonts.bold, fontSize: armed === i.email ? 12 : 14 }}>{armed === i.email ? t('tap_again') : '✕'}</Text>
              </Pressable>
            </View>
          ))}
        </>
      ) : null}

      {gone.length ? (
        <>
          <Pressable onPress={() => { Haptics.selectionAsync(); LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut); setShowGone(s => !s); }} accessibilityRole="button" accessibilityState={{ expanded: showGone }}
            style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 14, marginTop: 6 }}>
            <Text style={{ flex: 1, color: c.mut, fontFamily: fonts.semibold }}>{t('removed_clients', { n: gone.length })}</Text>
            <Chevron dir={showGone ? 'up' : 'down'} color={c.mut} />
          </Pressable>
          {showGone ? gone.map(row) : null}
        </>
      ) : null}
    </Screen>
  );
}
