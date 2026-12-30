// Coach: assign a workout. Pick the workout, who gets it (or Everyone), the first day, and whether it repeats weekly.
// /assign/<workoutId> or /assign/new?client=<id> (from a client's page). Mirrors #/assign in the web app.
import { useEffect, useState } from 'react';
import { Modal, ScrollView, Text, View } from 'react-native';
import { Appear, Backdrop, Pressable } from '../../components/motion';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { Button, DetailScreen, Label, Loading, Muted } from '../../components/ui';
import { Chip } from '../../components/Gear';
import { DayPicker, type DayPickRequest } from '../../components/DayPicker';
import { toast } from '../../components/Toast';
import { assignWorkout, listClients, listWorkouts, type Workout } from '../../lib/coachWorkouts';
import type { Profile } from '../../lib/auth';
import { fonts, useTheme, radius } from '../../lib/theme';
import { addDays, estMin, parseDay, relDay, today, ymd } from '../../shared/logic';
import { Chevron } from '../../components/Icon';
import { t } from '../../shared/strings';

export default function Assign() {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const { id, client } = useLocalSearchParams<{ id: string; client?: string }>();
  const [ws, setWs] = useState<Workout[] | null>(null);
  const [clients, setClients] = useState<Profile[]>([]);
  const [sel, setSel] = useState<string | null>(null);
  const [picked, setPicked] = useState<Set<string>>(new Set(client ? [client] : []));
  const [date, setDate] = useState(ymd(today()));
  const [repeat, setRepeat] = useState(1);
  const [sheet, setSheet] = useState(false);
  const [pickReq, setPickReq] = useState<DayPickRequest>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    Promise.all([listWorkouts(), listClients()]).then(([w, cl]) => {
      setWs(w); setClients(cl.filter(x => x.active));
      setSel(w.find(x => x.id === id)?.id || w[0]?.id || null);
    }).catch(e => { setWs([]); toast(String((e as Error)?.message || e)); });
  }, [id]);

  const back = t('back');
  if (!ws) return <DetailScreen back={back}><Loading /></DetailScreen>;
  if (!ws.length) return (
    <DetailScreen back={back}>
      <Text style={{ fontFamily: fonts.heading, fontSize: 28, color: c.ink, marginTop: 6 }}>{t('assign_workout')}</Text>
      <Muted style={{ marginVertical: 12 }}>{t('no_workouts')}</Muted>
      <Button title={`+ ${t('new_workout')}`} onPress={() => router.replace('/edit/new')} />
    </DetailScreen>
  );

  const w = ws.find(x => x.id === sel)!;
  const days = Array.from({ length: 7 }, (_, k) => ymd(addDays(today(), k)));
  const toggle = (cid: string) => { Haptics.selectionAsync(); setPicked(p => { const n = new Set(p); n.has(cid) ? n.delete(cid) : n.add(cid); return n; }); };
  const all = picked.size === clients.length && clients.length > 0;
  const k = picked.size;
  const longDay = (s: string) => parseDay(s).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' });

  const send = async () => {
    setBusy(true);
    try {
      const dates = Array.from({ length: repeat }, (_, i) => ymd(addDays(parseDay(date), i * 7)));
      await assignWorkout(w.id!, [...picked], dates);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); toast(t('sent'));
      if (client) router.back(); else router.replace('/clients');
    } catch (e) { toast(String((e as Error)?.message || e)); } finally { setBusy(false); }
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.page }}>
      <DetailScreen back={back}>
        <Text style={{ fontFamily: fonts.heading, fontSize: 28, color: c.ink, marginTop: 6 }} accessibilityRole="header">{t('assign_workout')}</Text>

        <Label>{t('workout')}</Label>
        <Pressable onPress={() => { Haptics.selectionAsync(); setSheet(true); }} accessibilityRole="button" accessibilityHint={t('workout')}
          style={({ pressed }) => ({ borderRadius: radius.box, padding: 14, flexDirection: 'row', alignItems: 'center', backgroundColor: pressed ? c.tint : c.bg })}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: fonts.semibold, fontSize: 16, color: c.ink }}>{w.name}</Text>
            <Muted style={{ fontSize: 13 }}>{t('n_exercises', { n: w.exercises.length })} · {t('about_min', { n: estMin(w.exercises) })}</Muted>
          </View>
          <Chevron dir="down" color={c.red} size={20} />
        </Pressable>

        <Label>{t('send_to')}</Label>
        {clients.length ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {clients.map(x => <Chip key={x.id} label={x.full_name || x.email} on={picked.has(x.id)} onPress={() => toggle(x.id)} />)}
            {clients.length > 1 ? <Chip label={t('everyone')} on={all} onPress={() => { Haptics.selectionAsync(); setPicked(all ? new Set() : new Set(clients.map(x => x.id))); }} /> : null}
          </View>
        ) : <Muted>{t('no_clients')}</Muted>}

        <Label>{t('on')}</Label>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {days.map(d => <Chip key={d} label={relDay(d, t)} on={d === date} onPress={() => { Haptics.selectionAsync(); setDate(d); }} />)}
          <Chip label={days.includes(date) ? `${t('other_date')}…` : longDay(date)} on={!days.includes(date)}
            onPress={() => setPickReq({ title: t('other_date'), text: t('on'), current: date, resolve: d => { if (d) setDate(d); } })} />
        </View>

        <Label>{t('repeat')}</Label>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {[1, 4, 8].map(r => <Chip key={r} label={r === 1 ? t('just_once') : t('weekly_x', { n: r })} on={r === repeat} onPress={() => { Haptics.selectionAsync(); setRepeat(r); }} />)}
        </View>

        {k ? <Muted style={{ marginTop: 16 }}>{t('summary', { n: k * repeat, d: relDay(date, t) })}</Muted> : null}
        <View style={{ marginTop: 6 }}><Button title={k ? t('send_n', { n: k }) : t('pick_client')} disabled={!k} busy={busy} onPress={send} /></View>
      </DetailScreen>

      {sheet ? (
        <Modal transparent animationType="fade" onRequestClose={() => setSheet(false)}>
          <Backdrop style={{ flex: 1, backgroundColor: 'rgba(10,6,7,.5)', justifyContent: 'flex-end' }} onPress={() => setSheet(false)}>
            <Appear y={360} style={{ maxHeight: '75%' }}>
            <Backdrop onPress={() => {}} style={{ backgroundColor: c.bg, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, paddingTop: 18, flexShrink: 1, paddingBottom: insets.bottom + 10 }}>
              <Text style={{ fontFamily: fonts.heading, fontSize: 22, color: c.ink, paddingHorizontal: 20, marginBottom: 8 }}>{t('workout')}</Text>
              <ScrollView contentContainerStyle={{ paddingHorizontal: 16, gap: 8, paddingBottom: 10 }}>
                {ws.map(x => (
                  <Pressable key={x.id} onPress={() => { Haptics.selectionAsync(); setSel(x.id); setSheet(false); }} accessibilityRole="radio" accessibilityState={{ selected: x.id === sel }}
                    style={({ pressed }) => ({ borderWidth: 1, borderColor: x.id === sel ? c.red : c.line, borderRadius: radius.box, padding: 14, backgroundColor: pressed || x.id === sel ? c.tint : c.bg })}>
                    <Text style={{ fontFamily: fonts.semibold, fontSize: 16, color: c.ink }}>{x.name}</Text>
                    <Muted style={{ fontSize: 13 }}>{t('n_exercises', { n: x.exercises.length })} · {t('about_min', { n: estMin(x.exercises) })}</Muted>
                  </Pressable>
                ))}
              </ScrollView>
            </Backdrop>
            </Appear>
          </Backdrop>
        </Modal>
      ) : null}
      <DayPicker req={pickReq} onClose={() => setPickReq(null)} />
    </View>
  );
}
