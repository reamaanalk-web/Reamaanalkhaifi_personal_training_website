// Equipment a workout needs, worked out from its exercise names: a compact icon row for cards, and "You'll need" chips.
import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { GearIcon } from './Icon';
import { Pressable, slideTo } from './motion';
import { gearOf } from '../lib/coachWorkouts';
import { fonts, useTheme, radius } from '../lib/theme';
import { t } from '../shared/strings';

export function GearRow({ exercises, max = 6 }: { exercises: { name: string }[]; max?: number }) {
  const c = useTheme();
  const list = gearOf(exercises);
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 8 }} accessibilityLabel={list.map(k => t('gear_' + k)).join(', ')}>
      {list.slice(0, max).map(k => (
        <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <GearIcon name={k} size={15} color={c.mut} />
          <Text style={{ fontSize: 11, color: c.mut, fontFamily: fonts.body }}>{t('gear_' + k)}</Text>
        </View>
      ))}
      {list.length > max ? <Text style={{ fontSize: 11, color: c.mut, fontFamily: fonts.semibold }}>+{list.length - max}</Text> : null}
    </View>
  );
}

export function GearChips({ exercises }: { exercises: { name: string }[] }) {
  const c = useTheme();
  return (
    <View>
      <Text style={{ fontFamily: fonts.semibold, fontSize: 13, color: c.ink, marginBottom: 8 }}>{t('you_need')}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {gearOf(exercises).map(k => (
          <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: c.line, backgroundColor: c.bg, borderRadius: radius.round, paddingHorizontal: 10, paddingVertical: 6 }}>
            <GearIcon name={k} size={16} color={c.red} />
            <Text style={{ fontSize: 13, color: c.ink, fontFamily: fonts.medium }}>{t('gear_' + k)}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

// Chip used for categories, clients, days and options
// The chosen (red) look lies over the plain one and fades in and out
export function Chip({ label, on, onPress }: { label: string; on?: boolean; onPress: () => void }) {
  const c = useTheme();
  const a = useRef(new Animated.Value(on ? 1 : 0)).current;
  useEffect(() => { slideTo(a, on ? 1 : 0, 180).start(); }, [a, on]);
  const look = (bg: string, line: string, color: string) => ({ overflow: 'hidden', borderRadius: radius.round, borderWidth: 1, borderColor: line, backgroundColor: bg, color,
    paddingHorizontal: 14, paddingVertical: 8, fontFamily: fonts.semibold, fontSize: 14 }) as const;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: !!on }}>
      <Text style={look(c.bg, c.line, c.ink)}>{label}</Text>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: a }]}><Text style={look(c.red, c.red, '#fff')}>{label}</Text></Animated.View>
    </Pressable>
  );
}
