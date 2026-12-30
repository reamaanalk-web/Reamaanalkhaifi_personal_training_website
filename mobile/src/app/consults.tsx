// Coach: consultation requests from the website, newest first. "New" until the card has been on screen;
// slide left to Dismiss (or Restore in the dismissed list). Open card / Invite as client / WhatsApp. Mirrors #/consults.
import { useCallback, useRef, useState } from 'react';
import { LayoutAnimation, Linking, Pressable, Text, View, useWindowDimensions, type LayoutChangeEvent } from 'react-native';
import { Redirect, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { Button, DetailScreen, Label, Loading, Muted } from '../components/ui';
import { SwipeRow } from '../components/SwipeRow';
import { toast } from '../components/Toast';
import { useAuth, type Profile } from '../lib/auth';
import { clearDeletionRequest, consultKey, consultMatch, deletionRequests, dismissedConsults, listConsultations, listInvites, markSeen, seenConsults, setDismissed, type Consult, type DeletionRequest, type Invite } from '../lib/consults';
import { deleteClient } from '../lib/clients';
import { Avatar } from '../components/ui';
import { waLink } from '../lib/clients';
import { supabase } from '../lib/supabase';
import { fonts, useTheme, radius } from '../lib/theme';
import { parseDay, relDay, ymd } from '../shared/logic';
import { Chevron } from '../components/Icon';
import { t } from '../shared/strings';

const WHY: Record<string, string> = { new: 'why_new', strong: 'why_strong', shape: 'why_shape', back: 'why_back' };

export default function Consults() {
  const c = useTheme();
  const { me } = useAuth();
  const { dismissed } = useLocalSearchParams<{ dismissed?: string }>();
  const showGone = dismissed === '1';
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [all, setAll] = useState<Consult[] | null>(null);
  const [clients, setClients] = useState<Profile[]>([]);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [seen, setSeen] = useState<Set<string>>(new Set());
  const [gone, setGone] = useState<Set<string>>(new Set());
  const [open, setOpen] = useState<Set<string>>(new Set());
  const [dels, setDels] = useState<DeletionRequest[]>([]);
  const [armed, setArmed] = useState<string | null>(null);
  const pos = useRef<Record<string, { y: number; h: number }>>({});
  const scrollY = useRef(0);

  const load = useCallback(async () => {
    const [list, cl, inv, s, g, d] = await Promise.all([listConsultations(), supabase.from('profiles').select('*').eq('role', 'client'), listInvites().catch(() => []), seenConsults(), dismissedConsults(), deletionRequests()]);
    setAll(list); setDels(d); setClients((cl.data || []) as Profile[]); setInvites(inv); setSeen(s); setGone(g);
  }, []);
  useFocusEffect(useCallback(() => { if (me?.role === 'coach') load().catch(() => setAll([])); }, [load, me?.role]));
  if (me && me.role !== 'coach') return <Redirect href="/" />;

  const list = (all || []).filter(r => (showGone ? gone.has(consultKey(r)) : !gone.has(consultKey(r))));
  // a card counts as seen once at least half of it has been on screen (the "New" tag stays until you come back)
  const checkSeen = () => {
    const top = scrollY.current, bottom = top + height - insets.bottom;
    const ids = Object.entries(pos.current).filter(([, p]) => Math.min(bottom, p.y + p.h) - Math.max(top, p.y) >= p.h / 2).map(([k]) => k);
    if (ids.length) markSeen(ids);
  };
  const drop = async (k: string, on: boolean) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    await setDismissed(k, on); setGone(g => { const n = new Set(g); on ? n.add(k) : n.delete(k); return n; });
    toast(t(on ? 'dismissed' : 'restored'));
  };
  const row = (label: string, v?: string | number | null) => v ? (
    <View key={label} style={{ flexDirection: 'row', gap: 12, paddingVertical: 8, borderTopWidth: 1, borderTopColor: c.soft }}>
      <Text style={{ maxWidth: '50%', flexShrink: 0, color: c.mut, fontFamily: fonts.body, fontSize: 14 }}>{label}</Text>
      <Text style={{ flex: 1, textAlign: 'right', color: c.ink, fontFamily: fonts.semibold, fontSize: 14 }}>{String(v)}</Text>
    </View>
  ) : null;
  const goneCount = (all || []).filter(r => gone.has(consultKey(r))).length;

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }} onLayout={() => setTimeout(checkSeen, 400)}>
      <DetailScreen back={showGone ? t('back_to_requests') : t('tab_clients')} onScroll={y => { scrollY.current = y; checkSeen(); }}>
        <Text style={{ fontFamily: fonts.heading, fontSize: 28, color: c.ink, marginTop: 6 }} accessibilityRole="header">{showGone ? t('consult_requests') : t('notifications')}</Text>
        {!showGone && dels.length ? (
          <>
            <Label>{t('del_requests')}</Label>
            {dels.map(r => (
              <View key={r.id} style={{ borderWidth: 1, borderColor: c.line, borderRadius: radius.box, padding: 14, marginBottom: 12, backgroundColor: c.bg }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <Avatar name={r.client?.full_name || r.client?.email || ''} id={r.client_id} url={r.client?.avatar_url} size={40} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontFamily: fonts.bold, fontSize: 16, color: c.ink }}>{r.client?.full_name || r.client?.email}</Text>
                    <Muted style={{ fontSize: 13 }}>{t('del_req_on', { d: relDay(ymd(new Date(r.created_at)), t) })}</Muted>
                  </View>
                </View>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <Pressable accessibilityRole="button" onPress={async () => {
                      if (armed !== r.id) { setArmed(r.id); Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning); setTimeout(() => setArmed(a => (a === r.id ? null : a)), 3000); return; }
                      setArmed(null);
                      try { await deleteClient(r.client_id); toast(t('client_deleted')); LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut); setDels(v => v.filter(x => x.id !== r.id)); } catch (e) { toast(String((e as Error)?.message || e)); }
                    }}
                    style={({ pressed }) => ({ flex: 1, marginTop: 10, minHeight: 50, borderRadius: radius.ctl, borderWidth: 1, borderColor: c.red, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.8 : 1 })}>
                    <Text style={{ color: c.red, fontFamily: fonts.semibold, fontSize: 16 }}>{armed === r.id ? t('tap_again') : t('delete_account')}</Text>
                  </Pressable>
                  <View style={{ flex: 1 }}><Button title={t('keep_account')} kind="ghost" onPress={async () => {
                    try { await clearDeletionRequest(r.id); toast(t('kept')); LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut); setDels(v => v.filter(x => x.id !== r.id)); } catch (e) { toast(String((e as Error)?.message || e)); }
                  }} /></View>
                </View>
              </View>
            ))}
          </>
        ) : null}
        {showGone ? <Muted style={{ marginTop: 4, marginBottom: 12 }}>{t('dismissed_list')}</Muted> : (
          <><Label>{t('consult_requests')}</Label><Muted style={{ marginBottom: 12 }}>{t('consult_requests_sub')}</Muted></>
        )}
        {!all ? <Loading /> : list.length === 0 ? <Muted style={{ marginVertical: 20, textAlign: 'center' }}>{t(showGone ? 'no_dismissed' : 'no_consults')}</Muted> : list.map(r => {
          const k = consultKey(r), m = consultMatch(r, clients, invites), wa = waLink(r.whatsapp, t('wa_hello', { name: (r.name || '').split(' ')[0] }));
          const when = r.preferred_date ? parseDay(r.preferred_date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) + (r.preferred_time ? ' · ' + r.preferred_time : '') : (r.preferred_time || '');
          const more = open.has(k);
          return (
            <View key={k} style={{ marginBottom: 12 }} onLayout={(e: LayoutChangeEvent) => { pos.current[k] = { y: e.nativeEvent.layout.y, h: e.nativeEvent.layout.height }; }}>
              <SwipeRow radius={radius.box} actions={[showGone ? { label: t('restore'), color: c.upcoming, icon: 'copy', onPress: () => drop(k, false) } : { label: t('dismiss'), color: c.red, icon: 'trash', onPress: () => drop(k, true) }]}>
                <View style={{ borderWidth: 1, borderColor: c.line, borderRadius: radius.box, padding: 14, backgroundColor: c.bg }}>
                  <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 4 }}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontFamily: fonts.bold, fontSize: 17, color: c.ink }}>{r.name || '—'}</Text>
                      <Muted style={{ fontSize: 12 }}>{t('sent_on', { d: relDay(ymd(new Date(r.created_at)), t) })}</Muted>
                    </View>
                    {m ? <Text style={{ fontSize: 11, fontFamily: fonts.bold, color: c.done, backgroundColor: c.done + '22', paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.tag, overflow: 'hidden' }}>{t(m.kind === 'client' ? 'already_client' : 'already_invited')}</Text>
                      : seen.has(k) ? null : <Text style={{ fontSize: 11, fontFamily: fonts.bold, color: c.today, backgroundColor: c.today + '22', paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.tag, overflow: 'hidden' }}>{t('new_tag')}</Text>}
                  </View>
                  {row(t('cf_preferred_time'), when)}{row(t('cf_goal'), r.goal)}{row(t('cf_interested_in'), r.interested_in)}{row(t('cf_age'), r.age)}{row(t('cf_area'), r.area)}{row(t('phone'), r.whatsapp)}
                  <Pressable onPress={() => { Haptics.selectionAsync(); LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut); setOpen(o => { const n = new Set(o); more ? n.delete(k) : n.add(k); return n; }); }}
                    accessibilityRole="button" accessibilityState={{ expanded: more }} style={{ paddingVertical: 10, borderTopWidth: 1, borderTopColor: c.soft, flexDirection: 'row' }}>
                    <Text style={{ flex: 1, color: c.red, fontFamily: fonts.semibold, fontSize: 14 }}>{t('more_answers')}</Text>
                    <Chevron dir={more ? 'up' : 'down'} color={c.mut} />
                  </Pressable>
                  {more ? <>{row(t('cf_experience'), r.experience)}{row(t('cf_why'), r.why ? (WHY[r.why] ? t(WHY[r.why]) : r.why) : '')}{row(t('email'), r.email)}{row(t('cf_language'), r.language)}{row(t('cf_message'), r.message)}</> : null}
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    {m?.kind === 'client' ? <View style={{ flex: 1 }}><Button title={t('open_card')} kind="ghost" onPress={() => router.push(`/card/${(m.who as Profile).id}`)} /></View>
                      : !m ? <View style={{ flex: 1 }}><Button title={t('invite_as_client')} onPress={() => router.push({ pathname: '/invite', params: { name: r.name || '', email: r.email || '', phone: r.whatsapp || '' } })} /></View> : null}
                    {wa ? <View style={{ flex: 1 }}><Button title="WhatsApp" kind="ghost" onPress={() => Linking.openURL(wa)} /></View> : null}
                  </View>
                </View>
              </SwipeRow>
            </View>
          );
        })}
        {list.length && !showGone ? <Muted style={{ fontSize: 12 }}>{t('swipe_dismiss_tip')}</Muted> : null}
        {!showGone && goneCount ? <Text onPress={() => router.push('/consults?dismissed=1')} accessibilityRole="link" style={{ color: c.red, fontFamily: fonts.semibold, fontSize: 15, paddingVertical: 16 }}>{t('show_dismissed', { n: goneCount })}</Text> : null}
      </DetailScreen>
    </View>
  );
}
