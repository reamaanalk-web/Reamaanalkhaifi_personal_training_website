// Rest and hold timer: a bottom sheet with a ring countdown, −15 / +15 / Skip, a ✕ to close it, sounds and haptics
// (the web app's timer, done natively). The time is worked out from the clock, so it stays right in the background.
import { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { MS, Pressable, slideTo } from './motion';
import Svg, { Circle } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fonts, radius } from '../lib/theme';
import { loadTimerSounds, playTimerSound, setTimerSoundOn, stopTimerSounds, timerSoundOn } from '../lib/timerSound';
import { mmss } from '../lib/workouts';
import { Icon } from './Icon';
import { t } from '../shared/strings';

export type TimerRequest = { mode: 'rest' | 'hold' | 'timer'; seconds: number; label: string; next?: string; key: number } | null;

const R = 52, C = 2 * Math.PI * R;

// keyed by request, so every timer starts fresh instead of inheriting "Time's up" from the one before
export function TimerSheet({ request, onClose }: { request: TimerRequest; onClose: () => void }) {
  useEffect(() => { loadTimerSounds(); return stopTimerSounds; }, []);
  // slides up when it opens; when it closes, the last timer stays on screen until it has slid away
  const [shown, setShown] = useState<TimerRequest>(request);
  if (request && request !== shown) setShown(request);
  const up = useRef(new Animated.Value(0)).current, open = !!request;
  useEffect(() => {
    const a = slideTo(up, open ? 1 : 0, open ? MS : 200);
    a.start(({ finished }) => { if (finished && !open) setShown(null); });
    return () => a.stop();
  }, [open, up]);
  if (!shown) return null;
  return (
    <Animated.View pointerEvents={open ? 'box-none' : 'none'} style={[styles.place, { transform: [{ translateY: up.interpolate({ inputRange: [0, 1], outputRange: [340, 0] }) }] }]}>
      <Sheet key={shown.key} request={shown} onClose={onClose} />
    </Animated.View>
  );
}

function Sheet({ request, onClose }: { request: NonNullable<TimerRequest>; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const [end, setEnd] = useState(() => Date.now() + request.seconds * 1000);
  const [total, setTotal] = useState(Math.max(1, request.seconds));
  const [now, setNow] = useState(Date.now());
  const [over, setOver] = useState(false);
  const [sound, setSound] = useState(timerSoundOn);
  const lastTick = useRef(request.seconds);
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; });

  useEffect(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const iv = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(iv);
  }, []);   // once per timer: the sheet is keyed by request

  const left = Math.max(0, Math.ceil((end - now) / 1000));
  useEffect(() => {
    if (left > 0 && left <= 3 && left < lastTick.current) playTimerSound('tick');
    lastTick.current = left;
    if (left > 0 || over) return;
    setOver(true);
    playTimerSound('over');
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, [left, over]);
  // closes itself 4 s after it ends, even if the screen behind it updates meanwhile
  useEffect(() => {
    if (!over) return;
    const h = setTimeout(() => close.current(), 4000);
    return () => clearTimeout(h);
  }, [over]);

  const add = (s: number) => { Haptics.selectionAsync(); const at = Date.now(), e = Math.max(at, end) + s * 1000; setNow(at); setEnd(e); setTotal(tt => Math.max(tt, Math.ceil((e - at) / 1000))); if (e > at) setOver(false); };
  const frac = Math.min(1, left / total);
  const title = over ? t(`${request.mode}_over`) : request.label;

  return (
    <View style={[styles.sheet, { paddingBottom: insets.bottom + 14 }]} accessibilityRole="timer" accessibilityLabel={`${title} ${mmss(left)}`}>
      <View style={styles.row}>
        <View style={styles.dial}>
          <Svg width={120} height={120} viewBox="0 0 120 120">
            <Circle cx={60} cy={60} r={R} stroke="#3a2a2d" strokeWidth={9} fill="none" />
            <Circle cx={60} cy={60} r={R} stroke={request.mode === 'hold' ? '#E39B2D' : '#C8102E'} strokeWidth={9} fill="none" strokeLinecap="round"
              strokeDasharray={`${C} ${C}`} strokeDashoffset={C * (1 - frac)} transform="rotate(-90 60 60)" />
          </Svg>
          <Text style={styles.time}>{mmss(left)}</Text>
        </View>
        <View style={{ flex: 1, paddingRight: 32 }}>
          <Text style={styles.title}>{title}</Text>
          {request.next ? <Text style={styles.next}>{request.next}</Text> : null}
        </View>
      </View>
      <View style={styles.btns}>
        <Pressable style={[styles.btn, styles.sound]} onPress={() => { const v = !sound; setSound(v); setTimerSoundOn(v); if (v) playTimerSound('tick'); }} accessibilityRole="button" accessibilityLabel={t(sound ? 'sound_off' : 'sound_on')}><Icon name={sound ? 'bell' : 'bellOff'} color={sound ? '#fff' : '#C2AAA8'} /></Pressable>
        <Pressable style={styles.btn} onPress={() => add(-15)}><Text style={styles.btnText}>−15</Text></Pressable>
        <Pressable style={styles.btn} onPress={() => add(15)}><Text style={styles.btnText}>+15</Text></Pressable>
        <Pressable style={[styles.btn, styles.skip]} onPress={() => { Haptics.selectionAsync(); onClose(); }}><Text style={styles.btnText}>{t(over ? 'done' : request.mode === 'rest' ? 'skip' : 'stop')}</Text></Pressable>
      </View>
      <Pressable style={styles.close} hitSlop={6} onPress={() => { Haptics.selectionAsync(); onClose(); }} accessibilityRole="button" accessibilityLabel={t('close')}><Text style={styles.closeText}>✕</Text></Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  place: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  sheet: { backgroundColor: '#1d1416', borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, paddingHorizontal: 18, paddingTop: 16, shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 20, elevation: 20 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  dial: { width: 120, height: 120, alignItems: 'center', justifyContent: 'center' },
  time: { position: 'absolute', color: '#fff', fontFamily: fonts.bold, fontSize: 30, fontVariant: ['tabular-nums'] },
  title: { color: '#fff', fontFamily: fonts.bold, fontSize: 20 },
  next: { color: '#C2AAA8', fontFamily: fonts.body, fontSize: 14, marginTop: 4 },
  close: { position: 'absolute', top: 8, right: 8, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  closeText: { color: '#fff', fontFamily: fonts.bold, fontSize: 18 },
  btns: { flexDirection: 'row', gap: 8, marginTop: 12 },
  btn: { flex: 1, backgroundColor: '#2b2224', borderRadius: radius.ctl, paddingVertical: 12, alignItems: 'center' },
  sound: { flexGrow: 0, flexShrink: 0, flexBasis: 52, justifyContent: 'center' },
  skip: { backgroundColor: '#C8102E' },
  btnText: { color: '#fff', fontFamily: fonts.bold, fontSize: 15 },
});
