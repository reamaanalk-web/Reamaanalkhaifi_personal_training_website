// The strip at the top of a workout: a ring per exercise that fills as its sets are ticked, then Finish.
// Same look as .rings in the web app. It slides so the current exercise sits in the middle.
import { type ComponentRef, useEffect, useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { fonts, useTheme } from '../lib/theme';
import { t } from '../shared/strings';

const ITEM = 88, PAD = 10, SCREEN_PAD = 18, ROUND = 2 * Math.PI * 18;
const shortName = (n: string) => n.replace(/^[A-Z][A-Z &/]+\s*[-–:]\s*/, ''); // "PULL - Face Pull" → "Face Pull"

type Ex = { id: string; name: string; sets: number };

export function ExerciseRings<T extends Ex>({ exercises, current, setsDone, onPick }: { exercises: T[]; current: number; setsDone: (x: T) => number; onPick: (k: number) => void }) {
  const c = useTheme();
  const { width } = useWindowDimensions();
  const strip = useRef<ComponentRef<typeof ScrollView>>(null);
  const center = (animated: boolean) => strip.current?.scrollTo({ x: Math.max(0, PAD + (current + 0.5) * ITEM - width / 2), animated });
  useEffect(() => { center(true); }, [current, width]);

  const count = exercises.length;
  const left = exercises.filter(x => x.sets > 0 && setsDone(x) < x.sets).length;
  const items = [
    ...exercises.map((x, k) => {
      const n = setsDone(x);
      return { key: x.id, part: x.sets ? n / x.sets : 0, num: k + 1, name: shortName(x.name), label: `${t('ex_x_of_y', { x: k + 1, y: count })}: ${x.name}, ${n}/${x.sets} ${t('sets')}` };
    }),
    { key: 'finish', part: 0, num: null, name: t('finish'), label: t('finish') },
  ];

  return (
    <View style={{ marginTop: 6, marginBottom: 12 }}>
      <ScrollView ref={strip} horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" onContentSizeChange={() => center(false)}
        style={{ marginHorizontal: -SCREEN_PAD }} contentContainerStyle={{ paddingHorizontal: PAD }}>
        {items.map((x, k) => {
          const on = k === current, full = x.part >= 1;
          return (
            <Pressable key={x.key} onPress={() => onPick(k)} style={styles.item} accessibilityRole="button" accessibilityLabel={x.label} accessibilityState={{ selected: on }}>
              <View style={[styles.line, { backgroundColor: c.line, left: k ? 0 : '50%', right: k < items.length - 1 ? 0 : '50%' }]} />
              <View style={styles.ring}>
                <Svg width={52} height={52} viewBox="0 0 52 52" style={StyleSheet.absoluteFill}>
                  <Circle cx={26} cy={26} r={on ? 24 : 20} fill={c.bg} stroke={on ? c.ink : c.bg} strokeWidth={2.5} />
                  <Circle cx={26} cy={26} r={18} fill={full ? c.red : c.bg} stroke={full ? c.red : c.line} strokeWidth={4} />
                  {x.part > 0 && !full ? <Circle cx={26} cy={26} r={18} fill="none" stroke={c.red} strokeWidth={4} strokeDasharray={[x.part * ROUND, ROUND]} transform="rotate(-90 26 26)" /> : null}
                  {full || x.num === null ? <Path d="M19 26.5l5 5 9.5-10" fill="none" stroke={full ? '#fff' : c.mut} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" /> : null}
                </Svg>
                {!full && x.num !== null ? <Text style={{ color: c.ink, fontFamily: fonts.bold, fontSize: 15 }}>{x.num}</Text> : null}
              </View>
              <Text numberOfLines={3} style={[styles.name, { color: on ? c.ink : c.mut, fontFamily: on ? fonts.heading : fonts.medium }]}>{x.name}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
      <View style={styles.count}>
        <Text style={{ color: c.mut, fontFamily: fonts.semibold, fontSize: 14 }}>{current < count ? t('ex_x_of_y', { x: current + 1, y: count }) : ''}</Text>
        <Text style={{ color: c.mut, fontFamily: fonts.semibold, fontSize: 14 }}>{left ? t('n_left', { n: left }) : count ? t('all_done') : ''}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  item: { width: ITEM, alignItems: 'center', gap: 4 },
  line: { position: 'absolute', top: 25, height: 2 },
  ring: { width: 52, height: 52, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 12, lineHeight: 15, textAlign: 'center', paddingHorizontal: 4 },
  count: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 },
});
