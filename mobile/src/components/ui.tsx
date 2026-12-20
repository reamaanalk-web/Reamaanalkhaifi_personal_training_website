// Shared building blocks in the BBR style: screen with the BBR mark and a large serif title,
// rounded cards, brand buttons. Matches the web app's look, with native iOS scrolling and safe areas.
import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { fonts, useTheme } from '../lib/theme';

export function Screen({ title, kicker, children, refreshing, onRefresh, right }: { title?: string; kicker?: string; children: ReactNode; refreshing?: boolean; onRefresh?: () => void; right?: ReactNode }) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.bg }}
      contentContainerStyle={{ paddingTop: insets.top + 10, paddingBottom: insets.bottom + 110, paddingHorizontal: 18 }}
      contentInsetAdjustmentBehavior="never"
      refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={c.red} /> : undefined}
    >
      <View style={styles.brandbar}>
        <Text style={[styles.brand, { color: c.ink }]} accessibilityLabel="BBR">BBR</Text>
        {right}
      </View>
      {kicker ? <Text style={[styles.kicker, { color: c.mut }]}>{kicker}</Text> : null}
      {title ? <Text style={[styles.title, { color: c.ink }]} accessibilityRole="header">{title}</Text> : null}
      {children}
    </ScrollView>
  );
}

export function Card({ children, style, onPress }: { children: ReactNode; style?: ViewStyle; onPress?: () => void }) {
  const c = useTheme();
  const base = [styles.card, { borderColor: c.line, backgroundColor: c.bg }, style];
  if (!onPress) return <View style={base}>{children}</View>;
  return (
    <Pressable onPress={() => { Haptics.selectionAsync(); onPress(); }} style={({ pressed }) => [base, pressed && { backgroundColor: c.soft }]}>
      {children}
    </Pressable>
  );
}

export function Button({ title, onPress, kind = 'primary', busy, disabled }: { title: string; onPress: () => void; kind?: 'primary' | 'ghost'; busy?: boolean; disabled?: boolean }) {
  const c = useTheme();
  const primary = kind === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled || busy}
      onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); onPress(); }}
      style={({ pressed }) => [styles.btn, { backgroundColor: primary ? c.red : c.tint, opacity: disabled ? 0.5 : pressed ? 0.85 : 1 }]}
    >
      {busy ? <ActivityIndicator color={primary ? '#fff' : c.red} /> : <Text style={[styles.btnText, { color: primary ? '#fff' : c.red }]}>{title}</Text>}
    </Pressable>
  );
}

export function Label({ children }: { children: ReactNode }) {
  const c = useTheme();
  return <Text style={[styles.label, { color: c.ink }]}>{children}</Text>;
}

export function Muted({ children, style }: { children: ReactNode; style?: object }) {
  const c = useTheme();
  return <Text style={[{ color: c.mut, fontFamily: fonts.body, fontSize: 14, lineHeight: 20 }, style]}>{children}</Text>;
}

export function Avatar({ name, size = 44 }: { name: string; size?: number }) {
  const c = useTheme();
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: c.red2, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: '#fff', fontFamily: fonts.bold, fontSize: size * 0.36 }}>{initials || '?'}</Text>
    </View>
  );
}

export function Loading() {
  const c = useTheme();
  return <View style={{ paddingVertical: 40 }}><ActivityIndicator color={c.red} /></View>;
}

const styles = StyleSheet.create({
  brandbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 30, marginBottom: 6 },
  brand: { fontFamily: fonts.brand, fontSize: 15, letterSpacing: 4.8 },
  kicker: { fontFamily: fonts.body, fontSize: 14, marginTop: 4 },
  title: { fontFamily: fonts.heading, fontSize: 30, lineHeight: 34, marginTop: 2, marginBottom: 14 },
  card: { borderWidth: 1, borderRadius: 16, padding: 14, marginBottom: 8 },
  btn: { borderRadius: 14, paddingVertical: 14, alignItems: 'center', justifyContent: 'center', marginTop: 10, minHeight: 50 },
  btnText: { fontFamily: fonts.semibold, fontSize: 16 },
  label: { fontFamily: fonts.semibold, fontSize: 14, marginTop: 14, marginBottom: 6 },
});
