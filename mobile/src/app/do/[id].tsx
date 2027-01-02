// Workout player: every exercise on its own card on one scrolling page, under a slim bar with a line that fills set by set.
// Log weight / reps / RPE per set, tick it off, rest timer starts, finished exercises shrink to one line. Finish leads to
// the rating screen, then the celebration. Same data and rules as the web app's player (vDo in app/app.js).
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Keyboard, KeyboardAvoidingView, Linking, Modal, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Appear, Backdrop, Pressable, smooth } from '../../components/motion';
import { router, useLocalSearchParams } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useKeepAwake } from 'expo-keep-awake';
import * as Haptics from 'expo-haptics';
import Svg, { Circle, Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Loading, Muted } from '../../components/ui';
import { RateWorkout } from '../../components/RateWorkout';
import { SetTick } from '../../components/SetTick';
import { TimerSheet, type TimerRequest } from '../../components/Timer';
import { toast } from '../../components/Toast';
import { niceError, useAuth } from '../../lib/auth';
import { fonts, useTheme, radius } from '../../lib/theme';
import { completeAssignment, exNotesFor, holdSecs, loadAssignment, logsFor, mmss, myLogs, prevSets, removeSet, RPES, saveSet, type PlayerAssignment, type SetLog } from '../../lib/workouts';
import { useExerciseNotes } from '../../lib/useExerciseNotes';
import { Chevron } from '../../components/Icon';
import { parseDay } from '../../shared/logic';
import { t } from '../../shared/strings';

const TIMES = Array.from({ length: 10 }, (_, k) => (k + 1) * 30);   // every 30 s up to 5:00: start a timer by hand, without ticking a set (or type any time)
const shortName = (n: string) => n.replace(/^[A-Z][A-Z &/]+\s*[-–:]\s*/, '');   // "PULL - Face Pull" → "Face Pull"
const kindOf = (n: string) => n.slice(0, n.length - shortName(n).length).replace(/[\s\-–:]+$/, '');   // → "PULL"
type Draft = { weight: string; reps: string; rpe: number | null };

// Ticking a set without typing Actual reps means "as set", so the coach's number goes in;
// a range ("8-12"), "12+" or an added set has no single number and stays empty
const repsAsSet = (reps: string) => /^\s*(\d+)[^\d+]*$/.exec(reps)?.[1] ?? '';

export default function Player() {
  useKeepAwake(); // the screen stays on during a workout
  const { id } = useLocalSearchParams<{ id: string }>();
  const { me } = useAuth();
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const [a, setA] = useState<PlayerAssignment | null | undefined>(undefined);
  const [L, setL] = useState<Record<string, SetLog>>({});
  const [extra, setExtra] = useState<Record<string, number>>({});   // how many sets the client added after the coach's, per exercise; kept once ticked
  const [askRemove, setAskRemove] = useState<string | null>(null);  // the added set waiting for a second tap on "Remove set"
  const saving = useRef<Record<string, Promise<unknown>>>({}), removing = useRef(false);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [history, setHistory] = useState<SetLog[]>([]);
  const [timer, setTimer] = useState<TimerRequest>(null);
  const [own, setOwn] = useState({ open: false, m: '4', s: '0' });   // a timer length typed by hand; the last one is remembered
  useEffect(() => { AsyncStorage.getItem('timer-custom').then(v => { const n = Number(v); if (n) setOwn(o => ({ ...o, m: String(Math.floor(n / 60)), s: String(n % 60) })); }).catch(() => {}); }, []);
  const [rpeFor, setRpeFor] = useState<string | null>(null);
  const [fold, setFold] = useState<string | null>(null);     // the open timer, note, RPE help or details, as kind:exercise
  const [focus, setFocus] = useState<string | null>(null);   // the number being typed, so it can be highlighted
  const [small, setSmall] = useState<Record<string, boolean>>({});   // closed exercises, shrunk to one line
  const [act, setAct] = useState(0);                         // the exercise being worked on: its next set stands out
  const kept = useRef<Record<string, boolean>>({});          // opened or closed by hand (true = closed): stays that way, also after leaving the page
  const shrink = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(shrink.current), []);
  const [rate, setRate] = useState(false);                   // the rating screen is showing
  const exNotes = useExerciseNotes(me?.id, String(id)), loadExNotes = exNotes.load;
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  const tops = useRef<number[]>([]), scrollY = useRef(0);   // where each exercise starts on the page
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const stats = useRef<{ sets: number; total: number; volume: number; bests: number } | null>(null);
  const [party, setParty] = useState<{ sets: number; total: number; volume: number; bests: number } | null>(null);

  useEffect(() => {
    if (!id || !me) return;
    (async () => {
      try {
        const [as, logs, all, xn, saved] = await Promise.all([loadAssignment(id), logsFor(id), myLogs(me.id), exNotesFor(id), AsyncStorage.getItem('ex-kept').catch(() => null)]);
        try { const s = JSON.parse(saved || 'null'); if (s?.a === id) kept.current = s.m; } catch { /* start fresh */ }
        const map: Record<string, SetLog> = {};
        logs.forEach(l => { map[`${l.workout_exercise_id}:${l.set_no}`] = l; });
        const more: Record<string, number> = {};
        (as?.workout.exercises || []).forEach(e => { more[e.id] = Math.max(0, ...logs.filter(l => l.workout_exercise_id === e.id).map(l => l.set_no - e.sets)); });
        setExtra(more); loadExNotes(xn); setL(map); setHistory(all); setA(as);
        setSmall(Object.fromEntries((as?.workout.exercises || []).map(e => [e.id, kept.current[e.id] ?? (e.sets > 0 && Array.from({ length: e.sets + more[e.id] }, (_, k) => map[`${e.id}:${k + 1}`]?.done).every(Boolean))])));
      } catch { setA(null); }
    })();
  }, [id, me, loadExNotes]);

  const ex = a?.workout.exercises || [];
  const nSets = (e: (typeof ex)[number]) => e.sets + (extra[e.id] || 0);
  const setsDone = (x: (typeof ex)[number]) => Array.from({ length: nSets(x) }, (_, s) => L[`${x.id}:${s + 1}`]?.done).filter(Boolean).length;
  const total = ex.reduce((s, e) => s + nSets(e), 0);
  const doneCount = ex.reduce((s, e) => s + setsDone(e), 0);

  // the "Previous" column, per exercise
  const last = useMemo(() => {
    const out: Record<string, Record<number, SetLog>> = {};
    if (a) a.workout.exercises.forEach(e => { out[e.id] = prevSets(history, e, a); });
    return out;
  }, [history, a]);

  const draftOf = useCallback((key: string, exId: string, n: number): Draft => {
    if (drafts[key]) return drafts[key];
    const l = L[key], p = last[exId]?.[n];
    const w = l?.weight ?? p?.weight, r = l?.reps;   // Actual reps starts empty: nothing from last time or from the coach's number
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

  if (a === undefined) return <View style={{ flex: 1, backgroundColor: c.page, paddingTop: insets.top + 40 }}><Loading /></View>;
  if (!a) return <View style={{ flex: 1, backgroundColor: c.page, padding: 24, paddingTop: insets.top + 40 }}><Muted>{t('not_found')}</Muted><Button title={t('tab_today')} onPress={() => router.back()} /></View>;

  const persist = async (key: string, exId: string, exName: string, n: number, done: boolean, d: Draft) => {
    if (!me) return;
    const w = d.weight.replace(',', '.').trim(), r = d.reps.trim();
    const row: SetLog = { assignment_id: a.id, workout_exercise_id: exId, exercise_name: exName, set_no: n, weight: w === '' || isNaN(Number(w)) ? null : Number(w), reps: r === '' || isNaN(parseInt(r)) ? null : parseInt(r), rpe: d.rpe, done };
    const prev = L[key];
    setL(m => ({ ...m, [key]: row }));
    const save = saving.current[key] = saveSet(me.id, row);
    try { await save; } catch (e) { setL(m => ({ ...m, [key]: prev })); toast(niceError(e, t)); }
  };

  const full = (x: (typeof ex)[number]) => nSets(x) > 0 && setsDone(x) >= nSets(x);
  const open = (j: number) => !!ex[j] && !full(ex[j]);
  const now = open(act) ? act : ex.findIndex((_, j) => j > act && open(j)) >= 0 ? ex.findIndex((_, j) => j > act && open(j)) : ex.findIndex(x => !full(x));   // where the next set is
  const byHand = (exId: string, closed: boolean) => {
    clearTimeout(shrink.current); Haptics.selectionAsync(); smooth(); setSmall(m => ({ ...m, [exId]: closed }));
    kept.current = { ...kept.current, [exId]: closed }; AsyncStorage.setItem('ex-kept', JSON.stringify({ a: id, m: kept.current })).catch(() => {});
  };
  const toggle = (k: string) => { clearTimeout(shrink.current); smooth(); setFold(f => (f === k ? null : k)); };

  const tick = (key: string, e: (typeof ex)[number], k: number, n: number) => {
    const on = !L[key]?.done;
    let d = draftOf(key, e.id, n);
    if (on && !d.reps.trim()) { d = { ...d, reps: repsAsSet(n > e.sets ? '' : e.reps) }; setDrafts(m => ({ ...m, [key]: d })); }
    Haptics.impactAsync(on ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light);
    smooth();   // the line fills, the highlight moves to the next set, and other finished exercises shrink
    persist(key, e.id, e.name, n, on, d);
    setAct(k); clearTimeout(shrink.current);
    if (!on) return;
    const doneNow = (s: number) => s === n || L[`${e.id}:${s}`]?.done;
    const allDone = Array.from({ length: nSets(e) }, (_, s) => s + 1).every(doneNow);
    // other finished exercises shrink now; this one after a moment, unless something in it is touched first
    setSmall(m => { const o = { ...m }; ex.forEach(x => { if (x.id !== e.id && full(x) && !(x.id in kept.current)) o[x.id] = true; }); return o; });
    if (allDone && !(e.id in kept.current)) shrink.current = setTimeout(() => { smooth(); setSmall(m => ({ ...m, [e.id]: true })); if ((tops.current[k] ?? 0) < scrollY.current) scroller.current?.scrollTo({ y: Math.max(0, (tops.current[k] ?? 0) - 10), animated: true }); }, 1500);
    if (allDone && k + 1 >= ex.length) { setErr(''); setTimer(null); return; }
    const nextUp = !allDone ? t('next_set', { n: Array.from({ length: nSets(e) }, (_, s) => s + 1).find(s => !doneNow(s)) ?? n, of: nSets(e) }) : t('next_ex', { name: shortName(ex[k + 1].name) });
    if (e.rest_sec) setTimer({ mode: 'rest', seconds: e.rest_sec, label: t('rest'), next: nextUp, key: Date.now() });
  };

  // "Add set" goes under the last set and starts from last time's weight, or the set above's
  const addSet = (e: (typeof ex)[number], k: number) => {
    const n = nSets(e) + 1, p = last[e.id]?.[n], up = n > 1 ? draftOf(`${e.id}:${n - 1}`, e.id, n - 1) : null;
    if (n > 20) return;
    clearTimeout(shrink.current); Haptics.selectionAsync(); smooth();
    setDrafts(m => ({ ...m, [`${e.id}:${n}`]: { weight: p?.weight != null ? String(p.weight) : up?.weight ?? '', reps: '', rpe: null } }));
    setExtra(m => ({ ...m, [e.id]: (m[e.id] || 0) + 1 })); setAct(k);
  };
  // takes away the last set the client added, never the coach's; a ticked one asks for a second tap
  const dropSet = async (e: (typeof ex)[number]) => {
    const n = nSets(e), key = `${e.id}:${n}`;
    if (n <= e.sets || removing.current) return;
    clearTimeout(shrink.current); Haptics.selectionAsync();
    if (L[key]?.done && askRemove !== key) { setAskRemove(key); setTimeout(() => setAskRemove(v => (v === key ? null : v)), 3000); return; }
    setAskRemove(null); removing.current = true;
    try {
      await saving.current[key]?.catch(() => {});
      if (L[key]) await removeSet(a.id, e.id, n);
      smooth();
      setL(m => { const o = { ...m }; delete o[key]; return o; });
      setDrafts(m => { const o = { ...m }; delete o[key]; return o; });
      setExtra(m => ({ ...m, [e.id]: m[e.id] - 1 }));
    } catch (er) { toast(niceError(er, t)); } finally { removing.current = false; }
  };

  const startTimer = (seconds: number) => setTimer({ mode: 'timer', seconds, label: t('timer'), key: Date.now() });
  const ownSecs = (parseInt(own.m) || 0) * 60 + (parseInt(own.s) || 0);
  const startOwn = () => { Keyboard.dismiss(); AsyncStorage.setItem('timer-custom', String(ownSecs)).catch(() => {}); startTimer(ownSecs); };

  // the workout counts as finished from here, even if the rating is never filled in
  const finish = async () => {
    setBusy(true); setErr('');
    try {
      await exNotes.saveAll();
      if (a.completed_at) { stats.current = null; setRate(true); return; }
      await completeAssignment(a.id, a.client_note || '', a.rating ?? null);
      const doneSets = Object.values(L).filter(l => l.done);
      const volume = Math.round(doneSets.reduce((s, l) => s + (l.weight || 0) * (l.reps || 0), 0));
      const bests = ex.filter(e => {
        const best = Math.max(-1, ...doneSets.filter(l => l.workout_exercise_id === e.id && l.weight != null).map(l => Number(l.weight)));
        const before = history.filter(l => l.exercise_name === e.name && l.assignment_id !== a.id && l.done && l.weight != null).map(l => Number(l.weight));
        return best > 0 && before.length > 0 && best > Math.max(...before);
      }).length;
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      stats.current = { sets: doneCount, total, volume, bests };
      setTimer(null); setA({ ...a, completed_at: new Date().toISOString() }); setRate(true);
    } catch (e) { setErr(niceError(e, t)); } finally { setBusy(false); }
  };
  const rated = () => { if (stats.current) { setRate(false); setParty(stats.current); } else { toast(t('saved')); router.back(); } };
  const saveRating = async (rating: number | null, note: string) => {
    setBusy(true); setErr('');
    try {
      const kept = await completeAssignment(a.id, note, rating);
      setA({ ...a, rating: kept ? rating : null, client_note: note });
      if (!kept) toast(t('rating_not_saved'));
      rated();
    } catch (e) { setErr(niceError(e, t)); } finally { setBusy(false); }
  };

  const place = (k: number) => (ev: { nativeEvent: { layout: { y: number } } }) => { tops.current[k] = ev.nativeEvent.layout.y; };
  // a closed exercise in one line: "42.5 × 12, 42.5 × 11", or "1 of 3 sets" while it isn't finished
  const sumText = (e: (typeof ex)[number]) => !full(e) ? t('sets_of', { d: setsDone(e), n: nSets(e) }) : Array.from({ length: nSets(e) }, (_, j) => L[`${e.id}:${j + 1}`]).filter(l => l?.done).map(l => `${l!.weight != null ? `${Number(l!.weight)} × ` : ''}${l!.reps ?? '–'}`).join(', ');

  if (rate) return <Appear key="rate" x={40} fade style={{ flex: 1, backgroundColor: c.page }}><RateWorkout name={a.workout.name} rating={a.rating ?? null} note={a.client_note || ''} busy={busy} error={err} onBack={() => { smooth(); setErr(''); setRate(false); }} onSave={saveRating} onSkip={a.rating || a.client_note ? undefined : rated} /></Appear>;

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.page }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={[styles.head, { paddingTop: insets.top + 4, backgroundColor: c.bg }]}>
        <View style={styles.top}>
          <Pressable onPress={() => router.back()} hitSlop={10}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}><Chevron dir="left" color={c.red} strokeWidth={3} size={20} /><Text style={[styles.back, { color: c.red, flexShrink: 1 }]} numberOfLines={1}>{a.workout.name}</Text></View></Pressable>
        </View>
        <View style={[styles.line, { backgroundColor: c.line }]} accessibilityRole="progressbar" accessibilityLabel={t('sets')} accessibilityValue={{ min: 0, max: total, now: doneCount }}><View testID="line" style={{ height: 4, width: `${total ? (doneCount / total) * 100 : 0}%`, backgroundColor: c.red }} /></View>
      </View>
      <ScrollView ref={scroller} onScroll={ev => { scrollY.current = ev.nativeEvent.contentOffset.y; }} scrollEventThrottle={32} maintainVisibleContentPosition={{ minIndexForVisible: 0 }} contentContainerStyle={{ paddingHorizontal: 12, paddingTop: 12, paddingBottom: insets.bottom + 220 }} keyboardShouldPersistTaps="handled">
        {ex.map((e, x) => {
          const name = shortName(e.name), kind = kindOf(e.name), more = fold === 'more:' + e.id, hasNote = !!exNotes.texts[e.id]?.trim();
          const nextSet = x === now ? Array.from({ length: nSets(e) }, (_, k) => k + 1).find(n => !L[`${e.id}:${n}`]?.done) : 0;
          const prevDay = Object.values(last[e.id] || {}).map(p => p.scheduled_on).filter(Boolean).sort().pop();
          // the outer card stays the same view open or closed, so it can grow and shrink while its content fades
          if (small[e.id]) return (
            <View key={e.id} onLayout={place(x)} style={[styles.card, { backgroundColor: c.bg }]}>
            <Pressable key="closed" onPress={() => byHand(e.id, false)} style={styles.sum} accessibilityRole="button" accessibilityState={{ expanded: false }}>
              {full(e) ? <Svg width={28} height={28} viewBox="0 0 28 28"><Circle cx={14} cy={14} r={14} fill={c.red} /><Path d="M8.5 14.5l3.6 3.6 7.4-8" fill="none" stroke="#fff" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" /></Svg>
                : <View style={[styles.badge, { backgroundColor: c.soft }]}><Text style={{ fontFamily: fonts.bold, fontSize: 13, color: c.mut }}>{x + 1}</Text></View>}
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: fonts.bold, fontSize: 16, color: c.ink }}>{name}</Text>
                <Text style={{ fontFamily: fonts.body, fontSize: 13, color: c.mut }}>{sumText(e)}</Text>
              </View>
              <Chevron dir="down" color={c.mut} />
            </Pressable>
            </View>
          );
          return (
          <View key={e.id} onLayout={place(x)} style={[styles.card, { backgroundColor: c.bg }]}>
            <View key="open" style={styles.full}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
              <Pressable onPress={() => byHand(e.id, true)} hitSlop={{ top: 10, bottom: 10 }} style={{ flex: 1 }} accessibilityRole="button" accessibilityState={{ expanded: true }}><Text style={[styles.h, { color: c.ink }]}>{name}</Text></Pressable>
              <Pressable onPress={() => toggle('timer:' + e.id)} style={[styles.ico, fold === 'timer:' + e.id && { backgroundColor: c.soft }]} accessibilityRole="button" accessibilityLabel={t('timer')} accessibilityState={{ expanded: fold === 'timer:' + e.id }}>
                <Svg width={21} height={21} viewBox="0 0 24 24" fill="none" stroke={c.mut} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><Circle cx={12} cy={13.5} r={7.5} /><Path d="M12 9.5v4l2.5 1.5M9.5 2.5h5" /></Svg>
              </Pressable>
              {exNotes.ready ? (
                <Pressable onPress={() => toggle('note:' + e.id)} style={[styles.ico, fold === 'note:' + e.id && { backgroundColor: c.soft }]} accessibilityRole="button" accessibilityLabel={t('my_note')} accessibilityState={{ expanded: fold === 'note:' + e.id }}>
                  <Svg width={21} height={21} viewBox="0 0 24 24" fill="none" stroke={hasNote ? c.red : c.mut} strokeWidth={hasNote ? 2.2 : 1.8} strokeLinecap="round" strokeLinejoin="round"><Path d="M4 20l1-4.5L16.5 4 20 7.5 8.5 19z" /></Svg>
                </Pressable>
              ) : null}
              <Pressable onPress={() => byHand(e.id, true)} style={styles.arrow} accessible={false} testID="close"><Chevron dir="up" color={c.mut} /></Pressable>
            </View>
            <Text style={{ color: c.mut, fontFamily: fonts.body, fontSize: 13 }}>{[kind, e.rest_sec != null ? t('rest_s', { rest: e.rest_sec }) : '', e.target_rpe ? t('aim_rpe', { n: Number(e.target_rpe) }) : ''].filter(Boolean).join(' · ')}</Text>
            {e.video_url && /^https?:\/\//i.test(e.video_url) ? (
              <Pressable onPress={() => Linking.openURL(e.video_url!)} style={[styles.video, { backgroundColor: c.tint }]}><Svg width={16} height={16} viewBox="0 0 24 24"><Path d="M6 3l15 9-15 9z" fill={c.red} /></Svg><Text style={{ color: c.red, fontFamily: fonts.semibold }}>{t('watch_how')}</Text></Pressable>
            ) : null}
            {e.note ? <Text style={{ color: c.ink, fontFamily: fonts.body, fontSize: 15, lineHeight: 21, marginTop: 8 }}><Text style={{ fontFamily: fonts.bold }}>{t('coach_note')}:</Text> {e.note}</Text> : null}

            <View style={styles.headRow}>
              {[t('set'), t('last_time'), t('kg'), t('set_reps'), t('actual_reps'), 'RPE', ''].map((h, k) => h === 'RPE'
                ? <Pressable key={k} onPress={() => toggle('rpe:' + e.id)} hitSlop={12} style={COL[k]} accessibilityRole="button" accessibilityLabel={t('rpe_what')} accessibilityState={{ expanded: fold === 'rpe:' + e.id }}><Text style={[styles.th, { color: c.mut, textAlign: 'center', textDecorationLine: 'underline', textDecorationStyle: 'dotted' }]}>{h}</Text></Pressable>
                : <Text key={k} style={[styles.th, COL[k], { color: c.mut }, k > 1 && { textAlign: 'center' }]}>{h}{k === 1 && more && prevDay ? `\n${parseDay(prevDay).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}` : ''}</Text>)}
            </View>
            {Array.from({ length: nSets(e) }, (_, k) => {
              const n = k + 1, key = `${e.id}:${n}`, target = n > e.sets ? '' : e.reps, d = draftOf(key, e.id, n), done = !!L[key]?.done, p = last[e.id]?.[n], next = n === nextSet;
              const setD = (patch: Partial<Draft>) => { clearTimeout(shrink.current); setDrafts(m => ({ ...m, [key]: { ...d, ...patch } })); };
              const saveIfDone = (nd: Draft) => { if (done) persist(key, e.id, e.name, n, true, nd); };
              return (
                <View key={key} style={[styles.row, next && { backgroundColor: c.pale, paddingVertical: 6 }]}>
                  <Text style={[styles.td, COL[0], { textAlign: 'center', color: next ? c.ink : c.mut, fontFamily: next ? fonts.heading : fonts.medium }]}>{n}</Text>
                  <Pressable style={[COL[1], { minHeight: 44, justifyContent: 'center' }]} onPress={() => toggle('more:' + e.id)} accessibilityLabel={`${t('last_time')} ${p ? `${p.weight != null ? `${Number(p.weight)} × ` : ''}${p.reps ?? '–'}` : '–'}`}>
                    <Text style={[styles.td, { color: c.mut, fontSize: 13 }]} numberOfLines={1} adjustsFontSizeToFit>{p ? `${p.weight != null ? `${Number(p.weight)} × ` : ''}${p.reps ?? '–'}` : '–'}</Text>
                    {more && p?.rpe != null ? <Text style={[styles.td, { color: c.mut, fontSize: 11 }]}>RPE {Number(p.rpe)}</Text> : null}
                  </Pressable>
                  <TextInput style={[styles.num, COL[2], { color: next ? c.ink : c.mut, backgroundColor: focus === key + ':kg' ? c.soft : 'transparent' }, next && styles.numNow]} onFocus={() => { clearTimeout(shrink.current); setFocus(key + ':kg'); setTimeout(reveal, 300); }} onBlur={() => setFocus(null)} placeholder="–" placeholderTextColor={c.mut} value={d.weight} keyboardType="decimal-pad" onChangeText={v => setD({ weight: v })} onEndEditing={() => saveIfDone({ ...d })} accessibilityLabel={`${t('set')} ${n} ${t('kg')}`} />
                  <Text style={[styles.goal, COL[3], { color: next ? c.ink : c.mut }]} numberOfLines={2} accessibilityLabel={`${t('set_reps')} ${target || '–'}`}>{target || '–'}</Text>
                  <TextInput style={[styles.num, COL[4], { color: next ? c.ink : c.mut, backgroundColor: focus === key + ':reps' ? c.soft : 'transparent' }, next && styles.numNow]} onFocus={() => { clearTimeout(shrink.current); setFocus(key + ':reps'); setTimeout(reveal, 300); }} onBlur={() => setFocus(null)} placeholder="–" placeholderTextColor={c.mut} value={d.reps} keyboardType="number-pad" onChangeText={v => setD({ reps: v })} onEndEditing={() => saveIfDone({ ...d })} accessibilityLabel={`${t('set')} ${n} ${t('actual_reps')}`} />
                  <Pressable style={[COL[5], { height: 44, justifyContent: 'center' }]} onPress={() => { clearTimeout(shrink.current); setRpeFor(key); }} accessibilityLabel={`${t('set')} ${n} RPE`}>
                    <Text style={{ color: next ? c.ink : c.mut, textAlign: 'center', fontFamily: fonts.medium, fontSize: 16 }}>{d.rpe ?? '–'}</Text>
                  </Pressable>
                  <Pressable onPress={() => tick(key, e, x, n)} style={[styles.ck, COL[6]]} accessibilityRole="checkbox" accessibilityState={{ checked: done }} hitSlop={6}>
                    <SetTick done={done} next={next} size={next ? 36 : 32} />
                  </Pressable>
                  {rpeFor === key ? (
                    <Modal transparent animationType="fade" onRequestClose={() => setRpeFor(null)}>
                      <Backdrop style={styles.backdrop} onPress={() => setRpeFor(null)}>
                        <Appear y={300}><View style={[styles.rpeSheet, { backgroundColor: c.bg, paddingBottom: insets.bottom + 16 }]}>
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
                        </View></Appear>
                      </Backdrop>
                    </Modal>
                  ) : null}
                </View>
              );
            })}
            <View style={styles.setBtns}>
              {nSets(e) < 20 ? <Pressable onPress={() => addSet(e, x)} style={styles.setBtn} accessibilityRole="button"><Text style={{ color: c.red, fontFamily: fonts.semibold, fontSize: 14 }}>{t('add_set')}</Text></Pressable> : <View />}
              {extra[e.id] ? <Pressable onPress={() => dropSet(e)} style={styles.setBtn} accessibilityRole="button"><Text style={{ color: c.mut, fontFamily: fonts.medium, fontSize: 14 }}>{t(askRemove === `${e.id}:${nSets(e)}` ? 'tap_again' : 'remove_set')}</Text></Pressable> : null}
            </View>
            {fold === 'rpe:' + e.id ? <Muted style={{ marginTop: 6, fontSize: 13 }}>{t('rpe_help')}</Muted> : null}
            {holdSecs(e.reps) ? <Button kind="ghost" title={`▶\uFE0E ${t('hold_timer', { t: mmss(holdSecs(e.reps)) })}`} onPress={() => setTimer({ mode: 'hold', seconds: holdSecs(e.reps), label: name, next: t('hold_go'), key: Date.now() })} /> : null}
            {fold === 'timer:' + e.id ? (
              <>
                <View style={styles.timerRow}>
                  {TIMES.map(s => (
                    <Pressable key={s} onPress={() => startTimer(s)} style={[styles.timerBtn, { borderColor: c.line }]} accessibilityRole="button" accessibilityLabel={t('hold_timer', { t: mmss(s) })}>
                      <Text style={{ color: c.ink, fontFamily: fonts.semibold, fontSize: 15 }}>{mmss(s)}</Text>
                    </Pressable>
                  ))}
                  <Pressable onPress={() => { smooth(); setOwn(o => ({ ...o, open: !o.open })); }} style={[styles.timerBtn, { flexBasis: '31%', flexGrow: 2, borderColor: own.open ? c.red : c.line, backgroundColor: own.open ? c.red : 'transparent' }]} accessibilityRole="button" accessibilityState={{ expanded: own.open }}>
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
            {exNotes.ready && fold === 'note:' + e.id ? (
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
          </View>
          );
        })}
        {a.completed_at ? <Text style={{ textAlign: 'center', color: c.done, fontFamily: fonts.semibold, marginTop: 4 }}>{t('completed_on', { d: new Date(a.completed_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) })}</Text> : null}
        <View style={{ paddingHorizontal: 12 }}><Button title={t(a.completed_at ? 'edit_rating' : 'finish_workout')} busy={busy} onPress={finish} /></View>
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
const COL = [{ width: 24 }, { flex: 1.8, minWidth: 0 }, { flex: 1.1, minWidth: 0 }, { flex: 0.9, minWidth: 0 }, { flex: 1, minWidth: 0 }, { flex: 0.8, minWidth: 0 }, { width: 40 }] as const;

const styles = StyleSheet.create({
  head: { paddingHorizontal: 18 },
  line: { height: 4, marginHorizontal: -18, overflow: 'hidden' },
  card: { borderRadius: radius.box, marginBottom: 10, overflow: 'hidden' },
  full: { paddingHorizontal: 12, paddingTop: 14, paddingBottom: 12 },
  sum: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingTop: 8, paddingBottom: 8, minHeight: 56 },
  ico: { width: 44, height: 44, marginVertical: -8, borderRadius: radius.round, alignItems: 'center', justifyContent: 'center' },
  arrow: { width: 34, height: 44, marginVertical: -8, alignItems: 'flex-end', justifyContent: 'center' },
  badge: { width: 28, height: 28, borderRadius: radius.round, alignItems: 'center', justifyContent: 'center' },
  num: { height: 44, borderRadius: radius.ctl, padding: 0, textAlign: 'center', fontSize: 18, fontFamily: fonts.medium },
  numNow: { fontSize: 21, fontFamily: fonts.heading },
  goal: { textAlign: 'center', fontSize: 15, lineHeight: 18, fontFamily: fonts.body },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 44, gap: 10 },
  back: { fontFamily: fonts.semibold, fontSize: 16, maxWidth: 260 },
  video: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, borderRadius: radius.ctl, paddingHorizontal: 14, marginTop: 10 },
  h: { fontFamily: fonts.heading, fontSize: 19, lineHeight: 23 },
  exNote: { borderWidth: 1, borderRadius: radius.ctl, paddingHorizontal: 12, paddingVertical: 10, marginTop: 10 },
  exNoteInput: { minHeight: 52, paddingTop: 6, paddingBottom: 0, paddingHorizontal: 0, fontSize: 16, lineHeight: 21, textAlignVertical: 'top', fontFamily: fonts.body },
  headRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 4, paddingTop: 10, paddingBottom: 4 },
  th: { fontSize: 11, fontFamily: fonts.semibold },
  row: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 2, borderRadius: radius.ctl, marginTop: 2 },
  setBtns: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  setBtn: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 },
  td: { fontFamily: fonts.body, fontSize: 14 },
  inp: { borderWidth: 1, borderRadius: radius.ctl, height: 44, textAlign: 'center', fontSize: 16, fontFamily: fonts.medium },
  ck: { height: 42, alignItems: 'center', justifyContent: 'center' },
  timerRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  ownRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 },
  ownStart: { flex: 1, height: 44, borderRadius: radius.ctl, alignItems: 'center', justifyContent: 'center' },
  timerBtn: { flexBasis: '15%', flexGrow: 1, height: 44, borderRadius: radius.round, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  backdrop: { flex: 1, backgroundColor: 'rgba(10,6,7,.5)', justifyContent: 'flex-end' },
  rpeSheet: { borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, padding: 18 },
  rpeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  rpeBtn: { width: 58, height: 46, borderRadius: radius.ctl, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  partyWrap: { flex: 1, backgroundColor: 'rgba(10,6,7,.6)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  party: { borderRadius: radius.sheet, padding: 22, alignItems: 'center', alignSelf: 'stretch' },
  stat: { flex: 1, borderRadius: radius.ctl, padding: 10, alignItems: 'center' },
});
