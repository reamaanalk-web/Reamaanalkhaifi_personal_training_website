// Workout player: every exercise on one scrolling page with the rings pinned at the top. Log weight / reps / RPE per set,
// tick it off, rest timer starts, then finish at the bottom with a note for the coach and a celebration. Same data and rules as the web app's player.
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Keyboard, KeyboardAvoidingView, Linking, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useKeepAwake } from 'expo-keep-awake';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Loading, Muted } from '../../components/ui';
import { ExerciseRings } from '../../components/ExerciseRings';
import { SetTick } from '../../components/SetTick';
import { TimerSheet, type TimerRequest } from '../../components/Timer';
import { toast } from '../../components/Toast';
import { niceError, useAuth } from '../../lib/auth';
import { fonts, useTheme } from '../../lib/theme';
import { completeAssignment, exNotesFor, holdSecs, loadAssignment, logsFor, mmss, myLogs, prevSets, RPES, saveSet, type PlayerAssignment, type SetLog } from '../../lib/workouts';
import { useExerciseNotes } from '../../lib/useExerciseNotes';
import { Chevron } from '../../components/Icon';
import { parseDay } from '../../shared/logic';
import { t } from '../../shared/strings';

const TIMES = Array.from({ length: 10 }, (_, k) => (k + 1) * 30);   // every 30 s up to 5:00: start a timer by hand, without ticking a set (or type any time)
type Draft = { weight: string; reps: string; rpe: number | null };

export default function Player() {
  useKeepAwake(); // the screen stays on during a workout
  const { id } = useLocalSearchParams<{ id: string }>();
  const { me } = useAuth();
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const [a, setA] = useState<PlayerAssignment | null | undefined>(undefined);
  const [L, setL] = useState<Record<string, SetLog>>({});
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [history, setHistory] = useState<SetLog[]>([]);
  const [i, setI] = useState(0);
  const [timer, setTimer] = useState<TimerRequest>(null);
  const [own, setOwn] = useState({ open: false, m: '4', s: '0' });   // a timer length typed by hand; the last one is remembered
  useEffect(() => { AsyncStorage.getItem('timer-custom').then(v => { const n = Number(v); if (n) setOwn(o => ({ ...o, m: String(Math.floor(n / 60)), s: String(n % 60) })); }).catch(() => {}); }, []);
  const [rpeFor, setRpeFor] = useState<string | null>(null);
  const [fold, setFold] = useState<string | null>(null);     // the open "Timer" or "What is RPE?", as kind:exercise
  const [focus, setFocus] = useState<string | null>(null);   // the number being typed, so it can be highlighted
  const [clientNote, setClientNote] = useState('');
  const exNotes = useExerciseNotes(me?.id, String(id)), loadExNotes = exNotes.load;
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  const tops = useRef<number[]>([]), scrollY = useRef(0), held = useRef(0);   // where each exercise starts on the page
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [party, setParty] = useState<{ sets: number; total: number; volume: number; bests: number } | null>(null);

  useEffect(() => {
    if (!id || !me) return;
    (async () => {
      try {
        const [as, logs, all, xn] = await Promise.all([loadAssignment(id), logsFor(id), myLogs(me.id), exNotesFor(id)]);
        const map: Record<string, SetLog> = {};
        logs.forEach(l => { map[`${l.workout_exercise_id}:${l.set_no}`] = l; });
        loadExNotes(xn); setL(map); setHistory(all); setA(as); setClientNote(as?.client_note || '');
      } catch { setA(null); }
    })();
  }, [id, me, loadExNotes]);

  const ex = a?.workout.exercises || [];
  const total = ex.reduce((s, e) => s + e.sets, 0);
  const doneCount = Object.values(L).filter(l => l.done && ex.some(e => e.id === l.workout_exercise_id && l.set_no <= e.sets)).length;

  // the "Previous" column, per exercise
  const last = useMemo(() => {
    const out: Record<string, Record<number, SetLog>> = {};
    if (a) a.workout.exercises.forEach(e => { out[e.id] = prevSets(history, e, a); });
    return out;
  }, [history, a]);

  const draftOf = useCallback((key: string, exId: string, n: number, repsText: string): Draft => {
    if (drafts[key]) return drafts[key];
    const l = L[key], p = last[exId]?.[n];
    const w = l?.weight ?? p?.weight, r = l ? l.reps : /^\s*\d+\s*$/.test(repsText) ? parseInt(repsText) : p?.reps ?? (parseInt(repsText) || null);   // starts at the coach's number, or at last time's for a range
    return { weight: w != null ? String(w) : '', reps: r != null ? String(r) : '', rpe: l?.rpe ?? null };
  }, [drafts, L, last]);

  // keep the box being typed in above the keyboard: exercises can sit anywhere on the page now
  const reveal = useCallback(() => {
    if (Platform.OS === 'web') return;   // the browser does this itself
    const kb = Keyboard.metrics(), box = TextInput.State.currentlyFocusedInput();
    if (!kb || !box) return;
    box.measureInWindow((_x, y, _w, h) => { const over = y + h + 24 - kb.screenY; if (over > 0) scroller.current?.scrollTo({ y: scrollY.current + over, animated: true }); });
  }, []);
  useEffect(() => { const sub = Keyboard.addListener('keyboardDidShow', reveal); return () => sub.remove(); }, [reveal]);

  if (a === undefined) return <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top + 40 }}><Loading /></View>;
  if (!a) return <View style={{ flex: 1, backgroundColor: c.bg, padding: 24, paddingTop: insets.top + 40 }}><Muted>{t('not_found')}</Muted><Button title={t('tab_today')} onPress={() => router.back()} /></View>;

  const persist = async (key: string, exId: string, exName: string, n: number, done: boolean, d: Draft) => {
    if (!me) return;
    const w = d.weight.replace(',', '.').trim(), r = d.reps.trim();
    const row: SetLog = { assignment_id: a.id, workout_exercise_id: exId, exercise_name: exName, set_no: n, weight: w === '' || isNaN(Number(w)) ? null : Number(w), reps: r === '' || isNaN(parseInt(r)) ? null : parseInt(r), rpe: d.rpe, done };
    const prev = L[key];
    setL(m => ({ ...m, [key]: row }));
    try { await saveSet(me.id, row); } catch (e) { setL(m => ({ ...m, [key]: prev })); toast(niceError(e, t)); }
  };

  const tick = (key: string, e: (typeof ex)[number], k: number, n: number) => {
    const d = draftOf(key, e.id, n, e.reps), on = !L[key]?.done;
    Haptics.impactAsync(on ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light);
    persist(key, e.id, e.name, n, on, d);
    if (!on) return;
    const doneNow = (s: number) => s === n || L[`${e.id}:${s}`]?.done;
    const allDone = Array.from({ length: e.sets }, (_, s) => s + 1).every(doneNow);
    if (allDone && k + 1 >= ex.length) { setErr(''); setTimer(null); return; }
    const nextUp = !allDone ? t('next_set', { n: Array.from({ length: e.sets }, (_, s) => s + 1).find(s => !doneNow(s)) ?? n, of: e.sets }) : t('next_ex', { name: ex[k + 1].name });
    if (e.rest_sec) setTimer({ mode: 'rest', seconds: e.rest_sec, label: t('rest'), next: nextUp, key: Date.now() });
  };

  const startTimer = (seconds: number) => setTimer({ mode: 'timer', seconds, label: t('timer'), key: Date.now() });
  const ownSecs = (parseInt(own.m) || 0) * 60 + (parseInt(own.s) || 0);
  const startOwn = () => { Keyboard.dismiss(); AsyncStorage.setItem('timer-custom', String(ownSecs)).catch(() => {}); startTimer(ownSecs); };

  const finish = async () => {
    setBusy(true); setErr('');
    try {
      await exNotes.saveAll();
      await completeAssignment(a.id, clientNote);
      if (a.completed_at) { router.back(); return; }
      const doneSets = Object.values(L).filter(l => l.done);
      const volume = Math.round(doneSets.reduce((s, l) => s + (l.weight || 0) * (l.reps || 0), 0));
      const bests = ex.filter(e => {
        const now = Math.max(-1, ...doneSets.filter(l => l.workout_exercise_id === e.id && l.weight != null).map(l => Number(l.weight)));
        const before = history.filter(l => l.exercise_name === e.name && l.assignment_id !== a.id && l.done && l.weight != null).map(l => Number(l.weight));
        return now > 0 && before.length > 0 && now > Math.max(...before);
      }).length;
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setTimer(null); setParty({ sets: doneCount, total, volume, bests });
    } catch (e) { setErr(niceError(e, t)); } finally { setBusy(false); }
  };

  // a tapped ring slides the page to that exercise; until it arrives, scrolling doesn't change the ring
  const go = (k: number) => { Haptics.selectionAsync(); held.current = Date.now() + 700; setI(k); scroller.current?.scrollTo({ y: k ? tops.current[k] ?? 0 : 0, animated: true }); };
  // the ring follows the exercise being read: the last one whose top has passed the upper third of the page
  const follow = ({ nativeEvent: { contentOffset, layoutMeasurement, contentSize } }: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = scrollY.current = contentOffset.y;
    if (Date.now() < held.current) return;
    if (y > 0 && y + layoutMeasurement.height >= contentSize.height - 4) return setI(ex.length);
    let k = 0;
    for (let j = 1; j <= ex.length; j++) if ((tops.current[j] ?? Infinity) <= y + layoutMeasurement.height / 3) k = j;
    setI(k);
  };
  const place = (k: number) => (ev: { nativeEvent: { layout: { y: number } } }) => { tops.current[k] = ev.nativeEvent.layout.y; };
  const setsDone = (x: (typeof ex)[number]) => Array.from({ length: x.sets }, (_, s) => L[`${x.id}:${s + 1}`]?.done).filter(Boolean).length;

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={[styles.head, { paddingTop: insets.top + 4, borderColor: c.line }]}>
        <View style={styles.top}>
          <Pressable onPress={() => router.back()} hitSlop={10}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}><Chevron dir="left" color={c.red} strokeWidth={3} size={20} /><Text style={[styles.back, { color: c.red, flexShrink: 1 }]} numberOfLines={1}>{a.workout.name}</Text></View></Pressable>
        </View>
        <ExerciseRings exercises={ex} current={i} setsDone={setsDone} onPick={go} />
      </View>
      <ScrollView ref={scroller} onScroll={follow} scrollEventThrottle={32} contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: insets.bottom + 220 }} keyboardShouldPersistTaps="handled">
        {ex.map((e, x) => (
          <View key={e.id} onLayout={place(x)} style={[styles.ex, x > 0 && { borderTopWidth: 8, borderColor: c.tint }]}>
            {e.video_url && /^https?:\/\//i.test(e.video_url) ? (
              <Pressable onPress={() => Linking.openURL(e.video_url!)} style={[styles.video, { backgroundColor: c.tint }]}><Text style={{ color: c.red, fontFamily: fonts.semibold }}>▶  {t('watch_how')}</Text></Pressable>
            ) : null}
            <Text style={[styles.h, { color: c.ink }]}>{e.name}</Text>
            <Text style={{ color: c.mut, fontFamily: fonts.body, fontSize: 14 }}>
              {t('sets_meta', { s: e.sets, r: e.reps, rest: e.rest_sec })}{e.target_rpe ? <Text style={{ color: c.red, fontFamily: fonts.semibold }}> · {t('aim_rpe', { n: Number(e.target_rpe) })}</Text> : null}
            </Text>
            {holdSecs(e.reps) ? <Button kind="ghost" title={`▶ ${t('hold_timer', { t: mmss(holdSecs(e.reps)) })}`} onPress={() => setTimer({ mode: 'hold', seconds: holdSecs(e.reps), label: e.name, next: t('hold_go'), key: Date.now() })} /> : null}
            {e.note ? (
              <View style={[styles.note, { backgroundColor: c.red + '1A', borderColor: c.red }]}>
                <Text style={{ fontFamily: fonts.bold, fontSize: 14, color: c.ink }}>{t('coach_note')}</Text>
                <Text style={{ color: c.ink, fontFamily: fonts.medium, fontSize: 17, lineHeight: 25, marginTop: 4 }}>{e.note}</Text>
              </View>
            ) : <View style={{ height: 10 }} />}

            <View style={[styles.headRow]}>
              {[t('set'), t('last_time'), t('kg'), t('set_reps'), t('actual_reps'), 'RPE', ''].map((h, k) => <Text key={k} style={[styles.th, COL[k], { color: c.mut }, k > 1 && { textAlign: 'center' }]}>{h}</Text>)}
            </View>
            {Array.from({ length: e.sets }, (_, k) => {
              const n = k + 1, key = `${e.id}:${n}`, d = draftOf(key, e.id, n, e.reps), done = !!L[key]?.done, p = last[e.id]?.[n];
              const setD = (patch: Partial<Draft>) => setDrafts(m => ({ ...m, [key]: { ...d, ...patch } }));
              const saveIfDone = (nd: Draft) => { if (done) persist(key, e.id, e.name, n, true, nd); };
              return (
                <View key={key} style={[styles.row, { borderColor: c.soft, backgroundColor: done ? c.tint : 'transparent' }]}>
                  <Text style={[styles.td, COL[0], { color: c.ink, fontFamily: fonts.bold }]}>{n}</Text>
                  <View style={COL[1]}>
                    <Text style={[styles.td, { color: c.mut, fontSize: 12 }]} numberOfLines={2}>{p ? (p.weight != null ? `${Number(p.weight)} ${t('kg')} × ${p.reps ?? '–'}` : `${p.reps ?? '–'}`) : '–'}</Text>
                    {p ? <Text style={[styles.td, { color: c.mut, fontSize: 11 }]}>{p.rpe != null ? <Text style={{ color: c.red, fontFamily: fonts.semibold }}>@{Number(p.rpe)} </Text> : null}{p.scheduled_on ? parseDay(p.scheduled_on).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : ''}</Text> : null}
                  </View>
                  <TextInput style={[styles.num, COL[2], { color: c.ink, backgroundColor: focus === key + ':kg' ? c.soft : 'transparent' }]} onFocus={() => { setFocus(key + ':kg'); setTimeout(reveal, 300); }} onBlur={() => setFocus(null)} placeholder="–" placeholderTextColor={c.mut} value={d.weight} keyboardType="decimal-pad" onChangeText={v => setD({ weight: v })} onEndEditing={() => saveIfDone({ ...d })} accessibilityLabel={`${t('set')} ${n} ${t('kg')}`} />
                  <Text style={[styles.goal, COL[3], { color: c.mut }]} numberOfLines={2} accessibilityLabel={`${t('set_reps')} ${e.reps}`}>{e.reps || '–'}</Text>
                  <TextInput style={[styles.num, COL[4], { color: c.ink, backgroundColor: focus === key + ':reps' ? c.soft : 'transparent' }]} onFocus={() => { setFocus(key + ':reps'); setTimeout(reveal, 300); }} onBlur={() => setFocus(null)} placeholder="–" placeholderTextColor={c.mut} value={d.reps} keyboardType="number-pad" onChangeText={v => setD({ reps: v })} onEndEditing={() => saveIfDone({ ...d })} accessibilityLabel={`${t('set')} ${n} ${t('actual_reps')}`} />
                  <Pressable style={[COL[5], { height: 44, justifyContent: 'center' }]} onPress={() => setRpeFor(key)} accessibilityLabel={`${t('set')} ${n} RPE`}>
                    <Text style={{ color: d.rpe ? c.ink : c.mut, textAlign: 'center', fontFamily: fonts.bold, fontSize: 17 }}>{d.rpe ?? '–'}</Text>
                  </Pressable>
                  <Pressable onPress={() => tick(key, e, x, n)} style={[styles.ck, COL[6]]} accessibilityRole="checkbox" accessibilityState={{ checked: done }} hitSlop={6}>
                    <SetTick done={done} size={40} />
                  </Pressable>
                  {rpeFor === key ? (
                    <Modal transparent animationType="fade" onRequestClose={() => setRpeFor(null)}>
                      <Pressable style={styles.backdrop} onPress={() => setRpeFor(null)}>
                        <View style={[styles.rpeSheet, { backgroundColor: c.bg, paddingBottom: insets.bottom + 16 }]}>
                          <Text style={{ fontFamily: fonts.bold, fontSize: 17, color: c.ink, marginBottom: 10 }}>RPE · {t('set')} {n}</Text>
                          <View style={styles.rpeGrid}>
                            {[null, ...RPES].map(v => (
                              <Pressable key={String(v)} onPress={() => { Haptics.selectionAsync(); const nd = { ...d, rpe: v }; setD({ rpe: v }); saveIfDone(nd); setRpeFor(null); }}
                                style={[styles.rpeBtn, { borderColor: d.rpe === v ? c.red : c.line, backgroundColor: d.rpe === v ? c.red : c.bg }]}>
                                <Text style={{ color: d.rpe === v ? '#fff' : c.ink, fontFamily: fonts.semibold }}>{v ?? '–'}</Text>
                              </Pressable>
                            ))}
                          </View>
                          <Muted style={{ marginTop: 10, fontSize: 13 }}>{t('rpe_help')}</Muted>
                        </View>
                      </Pressable>
                    </Modal>
                  ) : null}
                </View>
              );
            })}
            <Pressable onPress={() => setFold(f => (f === 'timer:' + e.id ? null : 'timer:' + e.id))} style={styles.fold} accessibilityRole="button" accessibilityState={{ expanded: fold === 'timer:' + e.id }}><Text style={{ color: c.red, fontFamily: fonts.semibold }}>{fold === 'timer:' + e.id ? '▾' : '▸'} {t('timer')}</Text></Pressable>
            {fold === 'timer:' + e.id ? (
              <>
                <View style={styles.timerRow}>
                  {TIMES.map(s => (
                    <Pressable key={s} onPress={() => startTimer(s)} style={[styles.timerBtn, { borderColor: c.line }]} accessibilityRole="button" accessibilityLabel={t('hold_timer', { t: mmss(s) })}>
                      <Text style={{ color: c.ink, fontFamily: fonts.semibold, fontSize: 15 }}>{mmss(s)}</Text>
                    </Pressable>
                  ))}
                  <Pressable onPress={() => setOwn(o => ({ ...o, open: !o.open }))} style={[styles.timerBtn, { flexBasis: '31%', flexGrow: 2, borderColor: own.open ? c.red : c.line, backgroundColor: own.open ? c.red : 'transparent' }]} accessibilityRole="button" accessibilityState={{ expanded: own.open }}>
                    <Text style={{ color: own.open ? '#fff' : c.ink, fontFamily: fonts.semibold, fontSize: 15 }}>{t('timer_custom')}</Text>
                  </Pressable>
                </View>
                {own.open ? (
                  <View style={styles.ownRow}>
                    <TextInput style={[styles.inp, { width: 58, borderColor: c.line, color: c.ink }]} value={own.m} keyboardType="number-pad" maxLength={2} selectTextOnFocus onChangeText={v => setOwn(o => ({ ...o, m: v }))} accessibilityLabel={t('timer_min')} />
                    <Text style={{ color: c.mut, fontFamily: fonts.body }}>{t('timer_min')}</Text>
                    <TextInput style={[styles.inp, { width: 58, borderColor: c.line, color: c.ink }]} value={own.s} keyboardType="number-pad" maxLength={2} selectTextOnFocus onChangeText={v => setOwn(o => ({ ...o, s: v }))} accessibilityLabel={t('timer_sec')} />
                    <Text style={{ color: c.mut, fontFamily: fonts.body }}>{t('timer_sec')}</Text>
                    <Pressable onPress={startOwn} disabled={!ownSecs} style={[styles.ownStart, { backgroundColor: c.red, opacity: ownSecs ? 1 : 0.4 }]} accessibilityRole="button"><Text style={{ color: '#fff', fontFamily: fonts.bold, fontSize: 15 }}>{t('timer_start')}</Text></Pressable>
                  </View>
                ) : null}
              </>
            ) : null}
            <Pressable onPress={() => setFold(f => (f === 'rpe:' + e.id ? null : 'rpe:' + e.id))} style={styles.fold} accessibilityRole="button" accessibilityState={{ expanded: fold === 'rpe:' + e.id }}><Text style={{ color: c.red, fontFamily: fonts.semibold }}>{fold === 'rpe:' + e.id ? '▾' : '▸'} {t('rpe_what')}</Text></Pressable>
            {fold === 'rpe:' + e.id ? <Muted style={{ marginBottom: 8 }}>{t('rpe_help')}</Muted> : null}
            {exNotes.ready ? (
              <View style={[styles.exNote, { borderColor: c.line }]}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                  <Text style={{ fontFamily: fonts.bold, fontSize: 14, color: c.ink }}>{t('my_note')}</Text>
                  {exNotes.states[e.id] ? <Text style={{ flexShrink: 1, fontSize: 12, fontFamily: fonts.medium, color: exNotes.states[e.id] === 'note_not_saved' ? c.red : c.mut }}>{t(exNotes.states[e.id]!)}</Text> : null}
                </View>
                <TextInput key={e.id} style={[styles.exNoteInput, { color: c.ink }]} value={exNotes.texts[e.id] || ''} onChangeText={v => exNotes.change(e, v)} multiline maxLength={500} scrollEnabled={false}
                  placeholder={t('my_note_ph')} placeholderTextColor={c.mut} accessibilityLabel={t('my_note')}
                  onFocus={() => setTimeout(reveal, 300)} />
              </View>
            ) : null}
          </View>
        ))}
        <View onLayout={place(ex.length)} style={[styles.ex, { alignItems: 'center', borderTopWidth: 8, borderColor: c.tint }]}>
            <Text style={{ fontFamily: fonts.heading, fontSize: 56, color: c.ink }}>{doneCount}/{total}</Text>
            <Muted>{t('sets_logged')}</Muted>
            <View style={{ alignSelf: 'stretch', marginTop: 20 }}>
              <Text style={{ fontFamily: fonts.semibold, color: c.ink, marginBottom: 6 }}>{t('note_for_coach')}</Text>
              <TextInput style={[styles.textarea, { borderColor: c.line, color: c.ink }]} value={clientNote} onChangeText={setClientNote} multiline maxLength={1000} placeholder={t('note_ph')} placeholderTextColor={c.mut} onFocus={() => setTimeout(reveal, 300)} />
              <Button title={a.completed_at ? t('save_note') : t('finish_workout')} busy={busy} onPress={finish} />
            </View>
        </View>
        {err ? <Text style={{ color: c.red, fontFamily: fonts.medium, marginTop: 12 }}>{err}</Text> : null}
      </ScrollView>

      <TimerSheet request={timer} onClose={() => setTimer(null)} />

      {party ? (
        <Modal transparent animationType="fade">
          <View style={styles.partyWrap}>
            <View style={[styles.party, { backgroundColor: c.bg }]}>
              <Text style={{ fontSize: 44 }}>🎉</Text>
              <Text style={{ fontFamily: fonts.heading, fontSize: 28, color: c.ink, textAlign: 'center', marginTop: 6 }}>{t('celebrate_title')}</Text>
              <Muted style={{ textAlign: 'center', marginTop: 6 }}>{t('celebrate_sub', { name: (me?.full_name || '').split(' ')[0] })}</Muted>
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 16 }}>
                {[[`${party.sets}/${party.total}`, t('sets')], [String(party.volume), t('kg_lifted')], [String(party.bests), t('new_bests')]].map(([v, l]) => (
                  <View key={l} style={[styles.stat, { backgroundColor: c.tint }]}><Text style={{ fontFamily: fonts.bold, fontSize: 20, color: c.ink }}>{v}</Text><Text style={{ fontSize: 11, color: c.mut, fontFamily: fonts.body, textAlign: 'center' }}>{l}</Text></View>
                ))}
              </View>
              <View style={{ alignSelf: 'stretch' }}><Button title={t('done')} onPress={() => { setParty(null); router.back(); }} /></View>
            </View>
          </View>
        </Modal>
      ) : null}
    </KeyboardAvoidingView>
  );
}

// Column widths for the set table: set no · previous · kg · set reps · actual reps · RPE · tick. minWidth 0 lets them shrink.
const COL = [{ width: 22 }, { flex: 1.75, minWidth: 0 }, { flex: 1.1, minWidth: 0 }, { flex: 0.9, minWidth: 0 }, { flex: 1, minWidth: 0 }, { flex: 0.8, minWidth: 0 }, { width: 40 }] as const;

const styles = StyleSheet.create({
  head: { paddingHorizontal: 18, borderBottomWidth: 1 },
  ex: { marginHorizontal: -18, paddingHorizontal: 18, paddingTop: 18, paddingBottom: 12 },
  fold: { minHeight: 44, justifyContent: 'center' },
  num: { height: 44, borderRadius: 10, padding: 0, textAlign: 'center', fontSize: 17, fontFamily: fonts.bold },
  goal: { textAlign: 'center', fontSize: 15, lineHeight: 18, fontFamily: fonts.body },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 36, gap: 10 },
  back: { fontFamily: fonts.semibold, fontSize: 16, maxWidth: 260 },
  video: { borderRadius: 14, padding: 14, marginBottom: 12 },
  h: { fontFamily: fonts.heading, fontSize: 28, marginBottom: 4 },
  note: { borderRadius: 12, borderLeftWidth: 4, paddingVertical: 12, paddingHorizontal: 14, marginVertical: 14 },
  exNote: { borderWidth: 1, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 10, marginTop: 4, marginBottom: 12 },
  exNoteInput: { minHeight: 52, paddingTop: 6, paddingBottom: 0, paddingHorizontal: 0, fontSize: 16, lineHeight: 21, textAlignVertical: 'top', fontFamily: fonts.body },
  headRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 4, paddingVertical: 6, paddingHorizontal: 4 },
  th: { fontSize: 11, fontFamily: fonts.semibold },
  row: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 6, paddingHorizontal: 4, borderRadius: 12, marginTop: 4 },
  td: { fontFamily: fonts.body, fontSize: 14 },
  inp: { borderWidth: 1, borderRadius: 10, height: 42, textAlign: 'center', fontSize: 16, fontFamily: fonts.medium },
  ck: { height: 42, alignItems: 'center', justifyContent: 'center' },
  timerRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  ownRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 },
  ownStart: { flex: 1, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  timerBtn: { flexBasis: '15%', flexGrow: 1, height: 44, borderRadius: 22, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  backdrop: { flex: 1, backgroundColor: 'rgba(10,6,7,.5)', justifyContent: 'flex-end' },
  rpeSheet: { borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 18 },
  rpeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  rpeBtn: { width: 58, height: 46, borderRadius: 12, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  textarea: { borderWidth: 1, borderRadius: 12, minHeight: 90, padding: 12, fontSize: 16, textAlignVertical: 'top', fontFamily: fonts.body },
  partyWrap: { flex: 1, backgroundColor: 'rgba(10,6,7,.6)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  party: { borderRadius: 24, padding: 22, alignItems: 'center', alignSelf: 'stretch' },
  stat: { flex: 1, borderRadius: 14, padding: 10, alignItems: 'center' },
});
