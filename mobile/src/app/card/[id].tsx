// Coach only: a client's card — details, website consultation answers, assessments. Mirrors #/card/<id> in the web app.
// Empty details are filled from the consultation (never overwriting), every field shows, missing ones get a placeholder.
import { useCallback, useState } from 'react';
import { Linking, Modal, ScrollView, Text, View } from 'react-native';
import { Backdrop, Pressable } from '../../components/motion';
import { Redirect, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar, Loading, Muted } from '../../components/ui';
import { Fold, KV } from '../../components/Fold';
import { Chevron } from '../../components/Icon';
import { useAuth } from '../../lib/auth';
import { consultationFor, loadClient, updateClient, waLink, type ClientProfile, type Consultation } from '../../lib/clients';
import { fonts, useTheme } from '../../lib/theme';
import { measurements, nextReassess } from '../../lib/measurements';
import { today, ymd, parseDay } from '../../shared/logic';
import { t } from '../../shared/strings';

const FIELDS = ['age', 'area', 'goal', 'experience', 'why', 'interested_in', 'language', 'preferred_time', 'message'];
const WHY: Record<string, string> = { new: 'why_new', strong: 'why_strong', shape: 'why_shape', back: 'why_back' };
const longDate = (d: Date) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

export default function ClientCard() {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const { me } = useAuth();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [cl, setCl] = useState<ClientProfile | null | undefined>(undefined);
  const [cons, setCons] = useState<Consultation | null>(null);
  const [photo, setPhoto] = useState(false);
  const [bm, setBm] = useState<{ last: string | null; next: string | null }>({ last: null, next: null });

  const load = useCallback(async () => {
    let p = await loadClient(String(id));
    if (!p) { setCl(null); return; }
    const k = await consultationFor(p.email, p.phone, p.full_name);
    if (k) {
      const fill: Record<string, string> = {};
      if (!p.phone && k.whatsapp) fill.phone = k.whatsapp;
      if (!p.goal && k.goal) fill.goal = k.goal;
      if (Object.keys(fill).length) { try { await updateClient(p.id, fill); p = { ...p, ...fill }; } catch {} }
    }
    setCons(k); setCl(p);
    const [ms, nx] = await Promise.all([measurements(p.id).catch(() => null), nextReassess(p.id, ymd(today())).catch(() => null)]);
    setBm({ last: ms?.[0]?.taken_on || null, next: nx });
  }, [id]);
  useFocusEffect(useCallback(() => { if (me?.role === 'coach') load().catch(() => setCl(null)); }, [load, me?.role]));

  if (me && me.role !== 'coach') return <Redirect href="/" />;
  const ph = t('not_added');
  const consVal = (f: string): string => {
    if (!cons) return '';
    if (f === 'why') return cons.why ? (WHY[cons.why] ? t(WHY[cons.why]) : String(cons.why)) : '';
    if (f === 'preferred_time') {
      if (!cons.preferred_date) return cons.preferred_time || '';
      const d = new Date(cons.preferred_date + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
      return d + (cons.preferred_time ? ' · ' + cons.preferred_time : '');
    }
    return cons[f] != null && cons[f] !== '' ? String(cons[f]) : '';
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.page }}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 2, paddingBottom: insets.bottom + 40, paddingHorizontal: 18 }}>
        <Pressable onPress={() => router.back()} hitSlop={10} style={{ alignSelf: 'flex-start', paddingVertical: 6 }} accessibilityRole="button">
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}><Chevron dir="left" color={c.red} strokeWidth={3} size={20} /><Text style={{ color: c.red, fontFamily: fonts.semibold, fontSize: 17 }}>{cl ? (cl.full_name || '').split(' ')[0] || t('your_clients') : t('your_clients')}</Text></View>
        </Pressable>
        {cl === undefined ? <Loading /> : cl === null ? <Muted style={{ marginTop: 20 }}>{t('not_found')}</Muted> : (
          <>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginVertical: 16 }}>
              <Pressable onPress={() => cl.avatar_url && setPhoto(true)} accessibilityLabel={cl.full_name || ''} accessibilityRole={cl.avatar_url ? 'imagebutton' : 'image'}>
                <Avatar name={cl.full_name || cl.email} id={cl.id} url={cl.avatar_url} size={64} />
              </Pressable>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: fonts.heading, fontSize: 26, color: c.ink }} numberOfLines={2}>{cl.full_name || cl.email}</Text>
                <Muted style={{ fontSize: 13 }}>{cl.active ? t('active_client') : t('paused_client')}</Muted>
              </View>
            </View>

            <Fold id="card-details" title={t('client_details')}>
              <KV label={t('name')} value={cl.full_name} placeholder={ph} />
              <KV label={t('email')} value={cl.email} placeholder={ph} onPress={() => Linking.openURL('mailto:' + cl.email)} />
              <KV label={t('phone')} value={cl.phone} placeholder={ph} onPress={() => { const u = waLink(cl.phone); if (u) Linking.openURL(u); }} />
              <KV label={t('goal')} value={cl.goal} placeholder={ph} />
              <KV label={t('client_since')} value={cl.created_at ? longDate(new Date(cl.created_at.slice(0, 10) + 'T12:00:00')) : ''} placeholder={ph} />
            </Fold>

            <Fold id="card-consult" title={t('consultation')}>
              {FIELDS.map(f => <KV key={f} label={t('cf_' + f)} value={consVal(f)} placeholder={ph} />)}
              <Muted style={{ fontSize: 12, marginTop: 8 }}>{cons ? t('consult_from', { d: longDate(new Date(cons.created_at)) }) : t('consult_soon')}</Muted>
            </Fold>

            <Fold id="card-assess" title={t('assessments')}>
              <Pressable onPress={() => router.push(`/body/${cl.id}`)} accessibilityRole="button" style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 11, borderTopWidth: 1, borderTopColor: c.soft, opacity: pressed ? 0.6 : 1 })}>
                <Text style={{ flex: 1, color: c.ink, fontFamily: fonts.semibold, fontSize: 15 }}>{t('body_measurements')}</Text>
                <Text style={{ color: bm.last ? c.red : c.mut, fontFamily: bm.last ? fonts.semibold : fonts.body, fontStyle: bm.last ? 'normal' : 'italic', fontSize: 14 }}>{bm.last ? longDate(parseDay(bm.last)) : ph}</Text>
                <Chevron dir="right" color={c.mut} strokeWidth={3} size={16} />
              </Pressable>
              <KV label={t('last_assessment')} value={bm.last ? longDate(parseDay(bm.last)) : ''} placeholder={ph} />
              <KV label={t('next_assessment')} value={bm.next ? longDate(parseDay(bm.next)) : ''} placeholder={ph} />
            </Fold>
          </>
        )}
      </ScrollView>

      {photo && cl?.avatar_url ? (
        <Modal transparent animationType="fade" onRequestClose={() => setPhoto(false)}>
          <Backdrop onPress={() => setPhoto(false)} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,.92)', alignItems: 'center', justifyContent: 'center', padding: 24 }} accessibilityLabel={t('close')}>
            <Avatar name={cl.full_name || ''} url={cl.avatar_url} size={300} />
            <Text style={{ color: '#fff', fontFamily: fonts.semibold, fontSize: 18, marginTop: 18 }}>{cl.full_name}</Text>
          </Backdrop>
        </Modal>
      ) : null}
    </View>
  );
}
