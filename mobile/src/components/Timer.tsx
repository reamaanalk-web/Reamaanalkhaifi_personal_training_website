// Rest and hold timer: a bottom sheet with a ring countdown, −15 / +15 / Skip, and haptics at the start and end
// (the web app's timer, done natively). The time is worked out from the clock, so it stays right in the background.
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fonts } from '../lib/theme';
import { mmss } from '../lib/workouts';
import { t } from '../shared/strings';

export type TimerRequest = { mode: 'rest' | 'hold'; seconds: number; label: string; next?: string; key: number } | null;

const R = 52, C = 2 * Math.PI * R;

export function TimerSheet({ request, onClose }: { request: TimerRequest; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const [end, setEnd] = useState(0);
  const [total, setTotal] = useState(1);
  const [now, setNow] = useState(Date.now());
  const [over, setOver] = useState(false);
  const doneFired = useRef(false);

  useEffect(() => {
    if (!request) return;
    setEnd(Date.now() + request.seconds * 1000); setTotal(Math.max(1, request.seconds)); setOver(false); doneFired.current = false;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  }, [request]);

  useEffect(() => {
    if (!request) return;
    const iv = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(iv);
  }, [request]);

  const left = Math.max(0, Math.ceil((end - now) / 1000));
  useEffect(() => {
    if (!request || left > 0 || doneFired.current || !end) return;
    doneFired.current = true; setOver(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const h = setTimeout(onClose, 4000);
    return () => clearTimeout(h);
  }, [left, request, end, onClose]);

  if (!request) return null;
  const add = (s: number) => { Haptics.selectionAsync(); const e = Math.max(Date.now(), end) + s * 1000; setEnd(e); setTotal(tt => Math.max(tt, Math.ceil((e - Date.now()) / 1000))); setOver(false); doneFired.current = false; };
  const frac = Math.min(1, left / total);
  const title = over ? t(request.mode === 'rest' ? 'rest_over' : 'hold_over') : request.label;

  return (
    <View style={[styles.sheet, { paddingBottom: insets.bottom + 14 }]} accessibilityRole="timer" accessibilityLabel={`${title} ${mmss(left)}`}>
      <View style={styles.row}>
        <View style={styles.dial}>
          <Svg width={120} height={120} viewBox="0 0 120 120">
            <Circle cx={60} cy={60} r={R} stroke="#3a2a2d" strokeWidth={9} fill="none" />
            <Circle cx={60} cy={60} r={R} stroke={request.mode === 'rest' ? '#C8102E' : '#E39B2D'} strokeWidth={9} fill="none" strokeLinecap="round"
              strokeDasharray={`${C} ${C}`} strokeDashoffset={C * (1 - frac)} transform="rotate(-90 60 60)" />
          </Svg>
          <Text style={styles.time}>{mmss(left)}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>{title}</Text>
          {request.next ? <Text style={styles.next}>{request.next}</Text> : null}
        </View>
      </View>
      <View style={styles.btns}>
        <Pressable style={styles.btn} onPress={() => add(-15)}><Text style={styles.btnText}>−15</Text></Pressable>
        <Pressable style={styles.btn} onPress={() => add(15)}><Text style={styles.btnText}>+15</Text></Pressable>
        <Pressable style={[styles.btn, styles.skip]} onPress={() => { Haptics.selectionAsync(); onClose(); }}><Text style={styles.btnText}>{over ? t('done') : t('skip')}</Text></Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: '#1d1416', borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 18, paddingTop: 16, shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 20, elevation: 20 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  dial: { width: 120, height: 120, alignItems: 'center', justifyContent: 'center' },
  time: { position: 'absolute', color: '#fff', fontFamily: fonts.bold, fontSize: 30, fontVariant: ['tabular-nums'] },
  title: { color: '#fff', fontFamily: fonts.bold, fontSize: 20 },
  next: { color: '#C2AAA8', fontFamily: fonts.body, fontSize: 14, marginTop: 4 },
  btns: { flexDirection: 'row', gap: 8, marginTop: 12 },
  btn: { flex: 1, backgroundColor: '#2b2224', borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
  skip: { backgroundColor: '#C8102E' },
  btnText: { color: '#fff', fontFamily: fonts.bold, fontSize: 15 },
});
