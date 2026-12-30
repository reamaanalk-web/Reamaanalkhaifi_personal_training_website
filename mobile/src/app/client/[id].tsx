// Coach only: one client — week strip with colour-coded days, recent workouts (what they lifted, new bests, their notes),
// coming up, swipe to reschedule or remove, WhatsApp, edit details / pause / delete. Mirrors #/client/<id> in the web app.
import { useCallback, useMemo, useState } from 'react';
import { Alert, Linking, Modal, Platform, RefreshControl, ScrollView, Text, TextInput, View } from 'react-native';
import { Backdrop, Pressable, smooth, Turn } from '../../components/motion';
import { Redirect, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { Avatar, Button, Label, Loading, Muted } from '../../components/ui';
import { DayPicker, type DayPickRequest } from '../../components/DayPicker';
import { MarkLegend, WeekStrip, type DayMark } from '../../components/WeekStrip';
import { SwipeRow } from '../../components/SwipeRow';
import { toast } from '../../components/Toast';
import { useAuth } from '../../lib/auth';
import { assignmentsRange, bestSets, byDay, deleteAssignment, deleteClient, exNotesForClient, loadClient, logsForClient, moveAssignment, setText, updateClient, waLink,
  type CAssignment, type CLog, type ClientProfile } from '../../lib/clients';
import type { ExNote } from '../../lib/workouts';
import { fonts, useTheme, radius } from '../../lib/theme';
import { addDays, parseDay, relDay, today, ymd } from '../../shared/logic';
import { Chevron } from '../../components/Icon';
import { t } from '../../shared/strings';

const RANK: Record<DayMark, number> = { missed: 3, today: 2, up: 1, done: 0 };
const longDay = (s: string) => parseDay(s).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' });

export default function ClientPage() {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const { me } = useAuth();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [cl, setCl] = useState<ClientProfile | null | undefined>(undefined);
  const [asg, setAsg] = useState<CAssignment[]>([]);
  const [logs, setLogs] = useState<CLog[]>([]);
  const [exNotes, setExNotes] = useState<ExNote[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [pickReq, setPickReq] = useState<DayPickRequest>(null);
  const [photo, setPhoto] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [form, setForm] = useState({ full_name: '', phone: '', goal: '' });
  const [armed, setArmed] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    const t0 = today();
    const [p, a, l, xn] = await Promise.all([loadClient(String(id)), assignmentsRange(ymd(addDays(t0, -60)), ymd(addDays(t0, 60)), String(id)), logsForClient(String(id)), exNotesForClient(String(id))]);
    setExNotes(xn); setCl(p); setAsg(a); setLogs(l);
    if (p) setForm({ full_name: p.full_name || '', phone: p.phone || '', goal: p.goal || '' });
  }, [id]);
  useFocusEffect(useCallback(() => { if (me?.role === 'coach') load().catch(() => setCl(null)); }, [load, me?.role]));

  const t0s = ymd(today());
  const stOf = (a: CAssignment): DayMark => a.completed_at ? 'done' : a.scheduled_on < t0s ? 'missed' : a.scheduled_on === t0s ? 'today' : 'up';
  const marks = useMemo(() => { const m: Record<string, DayMark> = {}; asg.forEach(a => { const s = stOf(a), cur = m[a.scheduled_on]; if (!cur || RANK[s] > RANK[cur]) m[a.scheduled_on] = s; }); return m; }, [asg]);
  const best = useMemo(() => bestSets(logs), [logs]);
  const upcoming = asg.filter(a => a.scheduled_on > t0s && !a.completed_at);
  const recent = asg.filter(a => a.scheduled_on <= t0s || a.completed_at).sort((x, y) => y.scheduled_on.localeCompare(x.scheduled_on)).slice(0, 10);
  const col = { done: c.done, missed: c.missed, today: c.today, up: c.upcoming } as const;

  if (me && me.role !== 'coach') return <Redirect href="/" />;

  const run = async (key: string, fn: () => Promise<void>) => {
    setBusy(key);
    try { await fn(); } catch (e) { toast(String((e as Error)?.message || e)); Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error); } finally { setBusy(null); }
  };
  // destructive buttons need a second tap within 3 s, like the web app
  const confirmTap = (key: string, fn: () => Promise<void>) => {
    if (armed !== key) { setArmed(key); Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning); setTimeout(() => setArmed(k => (k === key ? null : k)), 3000); return; }
    setArmed(null); run(key, fn);
  };
  const reschedule = (a: CAssignment) => new Promise<void>(resolve => setPickReq({
    title: t('move_title'), text: t('move_text', { w: a.workout.name, d: longDay(a.scheduled_on) }), current: a.scheduled_on, around: !!a.completed_at,
    resolve: d => { resolve(); if (d) run('mv', async () => { await moveAssignment(a.id, d); toast(t('moved_to', { d: longDay(d) })); await load(); }); },
  }));
  const remove = (a: CAssignment) => run('rm', async () => { await deleteAssignment(a.id); smooth(); setAsg(list => list.filter(x => x.id !== a.id)); toast(t('removed')); Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); await load(); });

  const first = (cl?.full_name || '').split(' ')[0];
  // a missed workout asks first, and says so when the client's own entries go with it
  const removeMissed = (a: CAssignment) => {
    const logged = a.client_note || a.rating || logs.some(l => l.assignment_id === a.id) || exNotes.some(n => n.assignment_id === a.id);
    const text = t('rm_text', { w: a.workout.name, d: longDay(a.scheduled_on), n: first }) + (logged ? ' ' + t('rm_logged', { n: first }) : '');
    if (Platform.OS === 'web') { if (window.confirm(`${t('rm_title')}\n${text}`)) remove(a); return; }
    Alert.alert(t('rm_title'), text, [{ text: t('cancel'), style: 'cancel' }, { text: t('remove'), style: 'destructive', onPress: () => remove(a) }]);
  };
  const wa = cl ? waLink(cl.phone, t('wa_hello', { name: first })) : null;

  const statusTag = (a: CAssignment, logged: boolean) => {
    const s = stOf(a), label = a.completed_at ? t('done') : s === 'missed' ? t('missed') : logged ? t('in_progress') : t('today');
    const k = a.completed_at ? 'done' : s === 'missed' ? 'missed' : 'today';
    return <Text style={{ fontSize: 11, fontFamily: fonts.bold, color: col[k], backgroundColor: col[k] + '22', paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.tag, overflow: 'hidden' }}>{label}</Text>;
  };

  const block = (a: CAssignment) => {
    const al = logs.filter(l => l.assignment_id === a.id), an = exNotes.filter(n => n.assignment_id === a.id), s = stOf(a);
    const inner = (
      <View style={{ backgroundColor: c.bg, borderRadius: radius.ctl, overflow: 'hidden', padding: 10, paddingLeft: 24 }}>
        <View style={{ position: 'absolute', left: 9, top: 10, bottom: 10, width: 4, borderRadius: 2, backgroundColor: col[s] }} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Text style={{ flex: 1, fontFamily: fonts.bold, fontSize: 15, color: c.ink }} numberOfLines={2}>{a.workout.name}</Text>
          {statusTag(a, al.length > 0)}
        </View>
        {al.length || an.length || a.completed_at ? a.workout.exercises.map(e => {
          const ls = al.filter(l => (l.workout_exercise_id === e.id || (!l.workout_exercise_id && l.exercise_name === e.name)) && l.done);
          const top = ls.filter(l => l.weight != null).sort((x, y) => Number(y.weight) - Number(x.weight) || (y.reps || 0) - (x.reps || 0))[0] || ls[0];
          const more = ls.filter(l => l.set_no > e.sets).length;   // sets the client added
          const en = an.find(n => n.workout_exercise_id === e.id || (!n.workout_exercise_id && n.exercise_name === e.name));
          return (
            <View key={e.id}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 7 }}>
              <Text style={{ flex: 1, color: c.mut, fontSize: 13, fontFamily: fonts.body }} numberOfLines={1}>{e.name}</Text>
              <Text style={{ color: c.ink, fontSize: 13, fontFamily: fonts.semibold }}>{top ? setText(top) : '—'}</Text>
              {top && best[`${a.id}:${e.name}`] ? <Text style={{ fontSize: 10, fontFamily: fonts.bold, color: '#fff', backgroundColor: c.red, paddingHorizontal: 5, paddingVertical: 1, borderRadius: radius.tag, overflow: 'hidden' }}>{t('best')}</Text> : null}
              <Text style={{ color: c.mut, fontSize: 12, fontFamily: fonts.body, minWidth: 30, textAlign: 'right' }}>{ls.length - more}/{e.sets}{more ? ` ${t('n_extra', { n: more })}` : ''}</Text>
            </View>
            {ls.length ? <Text style={{ color: c.mut, fontSize: 12, fontFamily: fonts.body }}>{t('set_reps')} {e.reps || '–'} · {t('actual_reps')} {[...ls].sort((x, y) => x.set_no - y.set_no).map(l => l.reps ?? '–').join(', ')}</Text> : null}
            {en ? <Text style={{ marginTop: 5, fontSize: 13, lineHeight: 18, color: c.ink, fontFamily: fonts.body, backgroundColor: c.tint, padding: 8, borderRadius: radius.ctl, overflow: 'hidden' }}><Text style={{ fontFamily: fonts.bold }}>{first}: </Text>{en.note}</Text> : null}
            </View>
          );
        }) : null}
        {a.rating || a.client_note ? <Text style={{ marginTop: 8, fontSize: 13, lineHeight: 19, color: c.ink, fontFamily: fonts.body, backgroundColor: c.tint, padding: 10, borderRadius: radius.ctl, overflow: 'hidden' }}>{a.rating ? <Text style={{ fontFamily: fonts.bold }}>{t('workout_rating')}: {a.rating}/10{a.client_note ? '\n' : ''}</Text> : null}{a.client_note ? <><Text style={{ fontFamily: fonts.bold }}>{first}: </Text>{a.client_note}</> : null}</Text> : null}
      </View>
    );
    return <SwipeRow key={a.id} actions={[{ label: t('reschedule'), color: c.upcoming, icon: 'cal', onPress: () => reschedule(a) },
      ...(s === 'missed' ? [{ label: t('remove'), color: c.red, icon: 'trash' as const, onPress: () => removeMissed(a) }] : [])]}>{inner}</SwipeRow>;
  };

  const dayBox = (d: string, children: React.ReactNode) => (
    <View key={d} style={{ borderRadius: radius.box, padding: 4, marginBottom: 10, gap: 2, backgroundColor: c.bg }}>
      <Text style={{ fontFamily: fonts.bold, fontSize: 12, letterSpacing: 0.5, textTransform: 'uppercase', color: c.mut, paddingLeft: 10, paddingTop: 9 }}>{relDay(d, t)}</Text>
      {children}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: c.page }}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 2, paddingBottom: insets.bottom + 40, paddingHorizontal: 18 }} keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={refreshing} tintColor={c.red} onRefresh={async () => { setRefreshing(true); await load().catch(() => {}); setRefreshing(false); }} />}>
        <Pressable onPress={() => router.back()} hitSlop={10} style={{ alignSelf: 'flex-start', paddingVertical: 6 }} accessibilityRole="button">
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}><Chevron dir="left" color={c.red} strokeWidth={3} size={20} /><Text style={{ color: c.red, fontFamily: fonts.semibold, fontSize: 17 }}>{t('tab_clients')}</Text></View>
        </Pressable>
        {cl === undefined ? <Loading /> : cl === null ? <Muted style={{ marginTop: 20 }}>{t('not_found')}</Muted> : (
          <>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginVertical: 14 }}>
              <Pressable onPress={() => cl.avatar_url && setPhoto(true)} accessibilityRole={cl.avatar_url ? 'imagebutton' : 'image'} accessibilityLabel={cl.full_name || ''}>
                <Avatar name={cl.full_name || cl.email} id={cl.id} url={cl.avatar_url} size={56} />
              </Pressable>
              <Pressable style={{ flex: 1 }} onPress={() => router.push(`/card/${cl.id}`)} accessibilityRole="link" accessibilityHint={t('open_card')}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Text style={{ flexShrink: 1, fontFamily: fonts.heading, fontSize: 24, color: c.ink }} numberOfLines={2}>{cl.full_name}</Text><Chevron dir="right" color={c.red} strokeWidth={3} size={20} /></View>
                <Muted style={{ fontSize: 13 }}>{cl.goal ? t('goal_x', { g: cl.goal }) : cl.email}</Muted>
              </Pressable>
            </View>
            {cl.active ? null : <Text style={{ color: c.red, fontFamily: fonts.semibold, marginBottom: 10 }}>{t('client_removed')}</Text>}

            <WeekStrip selected={t0s} marks={marks} />
            <MarkLegend labels={{ today: t('today'), up: t('upcoming'), done: t('done'), missed: t('missed') }} />

            <View style={{ flexDirection: 'row', gap: 8 }}>
              {wa ? <View style={{ flex: 1 }}><Button fill title={t('whatsapp')} onPress={() => Linking.openURL(wa)} /></View> : null}
              <View style={{ flex: 1 }}><Button fill title={t('assign_workout')} kind={wa ? 'ghost' : 'primary'} onPress={() => router.push(`/assign/new?client=${cl.id}`)} /></View>
            </View>
            <Button title={t('year_plan')} kind="ghost" onPress={() => router.push(`/plan/${cl.id}`)} />

            <Label>{t('recent_workouts')}</Label>
            {recent.length ? byDay(recent).map(([d, as]) => dayBox(d, as.map(block))) : <Muted>{t('no_workouts_yet')}</Muted>}
            {!upcoming.length && recent.some(a => stOf(a) === 'missed') ? <Muted style={{ fontSize: 12, marginBottom: 6 }}>{t('swipe_remove_tip')}</Muted> : null}

            <Label>{t('coming_up')}</Label>
            {upcoming.length ? (
              <>
                {byDay(upcoming).map(([d, as]) => dayBox(d, as.map(a => (
                  <SwipeRow key={a.id} actions={[{ label: t('reschedule'), color: c.upcoming, icon: 'cal', onPress: () => reschedule(a) }, { label: t('remove'), color: c.red, icon: 'trash', onPress: () => remove(a) }]}>
                    <View style={{ backgroundColor: c.bg, borderRadius: radius.ctl, overflow: 'hidden', paddingVertical: 11, paddingLeft: 24, paddingRight: 10 }}>
                      <View style={{ position: 'absolute', left: 9, top: 10, bottom: 10, width: 4, borderRadius: 2, backgroundColor: c.upcoming }} />
                      <Text style={{ fontFamily: fonts.semibold, fontSize: 15, color: c.ink }}>{a.workout.name}</Text>
                    </View>
                  </SwipeRow>
                ))))}
                <Muted style={{ fontSize: 12, marginBottom: 6 }}>{t('swipe_remove_tip')}</Muted>
              </>
            ) : <Muted>{t('nothing_upcoming_long')}</Muted>}

            <Pressable onPress={() => { Haptics.selectionAsync(); smooth(); setEditOpen(o => !o); }} accessibilityRole="button" accessibilityState={{ expanded: editOpen }}
              style={{ marginTop: 18, backgroundColor: c.bg, borderRadius: radius.box, padding: 14, flexDirection: 'row', alignItems: 'center' }}>
              <Text style={{ flex: 1, fontFamily: fonts.semibold, color: c.ink }}>{t('edit_details')}</Text>
              <Turn open={editOpen}><Chevron dir="down" color={c.mut} /></Turn>
            </Pressable>
            {editOpen ? (
              <View style={{ paddingTop: 6 }}>
                {([['full_name', t('name'), 'default'], ['phone', t('phone'), 'phone-pad'], ['goal', t('goal'), 'default']] as const).map(([k, label, kb]) => (
                  <View key={k}>
                    <Label>{label}</Label>
                    <TextInput value={form[k]} onChangeText={v => setForm(f => ({ ...f, [k]: v }))} keyboardType={kb} maxLength={k === 'goal' ? 200 : 80} placeholderTextColor={c.mut}
                      placeholder={k === 'phone' ? '+968 9…' : undefined}
                      style={{ borderWidth: 1, borderColor: c.line, borderRadius: radius.ctl, backgroundColor: c.bg, paddingHorizontal: 14, height: 48, fontSize: 16, color: c.ink, fontFamily: fonts.body }} />
                  </View>
                ))}
                <Button title={t('save')} busy={busy === 'save'} disabled={!form.full_name.trim()} onPress={() => run('save', async () => {
                  await updateClient(cl.id, { full_name: form.full_name.trim(), phone: form.phone.trim() || null, goal: form.goal.trim() || null });
                  toast(t('saved')); await load();
                })} />
                <Button title={armed === 'act' ? t('tap_again') : cl.active ? t('remove_client') : t('restore_client')} kind="ghost" busy={busy === 'act'}
                  onPress={() => confirmTap('act', async () => { await updateClient(cl.id, { active: !cl.active }); toast(t('saved')); await load(); })} />
                <Muted style={{ fontSize: 12 }}>{t('remove_explain')}</Muted>
                <Pressable onPress={() => confirmTap('del', async () => { await deleteClient(cl.id); toast(t('client_deleted')); router.back(); })} accessibilityRole="button"
                  style={({ pressed }) => ({ marginTop: 14, borderRadius: radius.ctl, minHeight: 50, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: c.red, opacity: pressed ? 0.8 : 1 })}>
                  <Text style={{ color: c.red, fontFamily: fonts.bold, fontSize: 16 }}>{armed === 'del' ? t('tap_again') : t('delete_client')}</Text>
                </Pressable>
                <Muted style={{ fontSize: 12, marginTop: 6 }}>{t('delete_explain')}</Muted>
              </View>
            ) : null}
          </>
        )}
      </ScrollView>

      <DayPicker req={pickReq} onClose={() => setPickReq(null)} />
      {photo && cl?.avatar_url ? (
        <Modal transparent animationType="fade" onRequestClose={() => setPhoto(false)}>
          <Backdrop onPress={() => setPhoto(false)} accessibilityLabel={t('close')} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,.92)', alignItems: 'center', justifyContent: 'center' }}>
            <Avatar name={cl.full_name || ''} url={cl.avatar_url} size={300} />
            <Text style={{ color: '#fff', fontFamily: fonts.semibold, fontSize: 18, marginTop: 18 }}>{cl.full_name}</Text>
          </Backdrop>
        </Modal>
      ) : null}
    </View>
  );
}
