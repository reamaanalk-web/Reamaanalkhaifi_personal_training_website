// Shared building blocks in the BBR style: screen with the BBR mark and a large serif title,
// rounded cards, brand buttons. Matches the web app's look, with native iOS scrolling and safe areas.
import type { ReactNode } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, View, type ViewStyle, Image } from 'react-native';
import { Pressable } from './motion';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { Chevron } from './Icon';
import { fonts, useTheme, radius } from '../lib/theme';

export function Screen({ title, kicker, children, refreshing, onRefresh, right, scrollEnabled = true }: { title?: string; kicker?: string; children: ReactNode; refreshing?: boolean; onRefresh?: () => void; right?: ReactNode; scrollEnabled?: boolean }) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.page }}
      contentContainerStyle={{ paddingTop: insets.top + 2, paddingBottom: insets.bottom + 110, paddingHorizontal: 18 }}
      contentInsetAdjustmentBehavior="never"
      automaticallyAdjustContentInsets={false}
      scrollEnabled={scrollEnabled}
      keyboardShouldPersistTaps="handled"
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
  const base = [styles.card, { backgroundColor: c.bg }, style];
  if (!onPress) return <View style={base}>{children}</View>;
  return (
    <Pressable onPress={() => { Haptics.selectionAsync(); onPress(); }} style={({ pressed }) => [base, pressed && { backgroundColor: c.soft }]}>
      {children}
    </Pressable>
  );
}

export function Button({ title, onPress, kind = 'primary', busy, disabled, fill }: { title: string; onPress: () => void; kind?: 'primary' | 'ghost'; busy?: boolean; disabled?: boolean; fill?: boolean }) {
  const c = useTheme();
  const primary = kind === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled || busy}
      onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); onPress(); }}
      style={({ pressed }) => [styles.btn, fill && { flexGrow: 1 }, { backgroundColor: primary ? c.red : c.soft, opacity: disabled ? 0.5 : pressed ? 0.85 : 1 }]}
    >
      {busy ? <ActivityIndicator color={primary ? '#fff' : c.dark ? '#FF9DAA' : c.red} /> : <Text style={[styles.btnText, { color: primary ? '#fff' : c.dark ? '#FF9DAA' : c.red }]}>{title}</Text>}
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

// Same colours as the web app, picked from the person's id so it never changes between screens
const AV_COLORS = ['#C8102E', '#5C4A4C', '#A50D26', '#7A5457', '#141414', '#9C5A60'];
export function Avatar({ name, size = 44, id, url }: { name: string; size?: number; id?: string; url?: string | null }) {
  let h = 0; for (const ch of id || name || '') h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const initials = (name || '').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
  const box = { width: size, height: size, borderRadius: size / 2 };
  if (url) return <Image source={{ uri: url }} style={box} accessibilityIgnoresInvertColors />;
  return (
    <View style={[box, { backgroundColor: id ? AV_COLORS[h % AV_COLORS.length] : '#A50D26', alignItems: 'center', justifyContent: 'center' }]}>
      <Text style={{ color: '#fff', fontFamily: fonts.bold, fontSize: size * 0.36 }}>{initials || '?'}</Text>
    </View>
  );
}

export function Loading() {
  const c = useTheme();
  return <View style={{ paddingVertical: 40 }}><ActivityIndicator color={c.red} /></View>;
}

const styles = StyleSheet.create({
  brandbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 26, marginBottom: 2 },
  brand: { fontFamily: fonts.brand, fontSize: 15, letterSpacing: 4.8 },
  kicker: { fontFamily: fonts.body, fontSize: 14, marginTop: 4 },
  title: { fontFamily: fonts.heading, fontSize: 30, lineHeight: 34, marginTop: 2, marginBottom: 14 },
  card: { borderRadius: radius.box, padding: 14, marginBottom: 8 },
  btn: { paddingHorizontal: 14, borderRadius: radius.ctl, paddingVertical: 14, alignItems: 'center', justifyContent: 'center', marginTop: 10, minHeight: 50 },
  btnText: { textAlign: 'center', fontFamily: fonts.semibold, fontSize: 16 },
  label: { fontFamily: fonts.semibold, fontSize: 14, marginTop: 14, marginBottom: 6 },
});

// Top of a pushed screen: back chevron + label on the left, optional button on the right; the page below scrolls.
export function DetailScreen({ back, right, children, onBack, onScroll }: { back: string; right?: ReactNode; children: ReactNode; onBack?: () => void; onScroll?: (y: number) => void }) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView style={{ flex: 1, backgroundColor: c.page }} keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive" automaticallyAdjustKeyboardInsets
      onScroll={onScroll ? e => onScroll(e.nativeEvent.contentOffset.y) : undefined} scrollEventThrottle={100}
      contentContainerStyle={{ paddingTop: insets.top + 2, paddingBottom: insets.bottom + 40, paddingHorizontal: 18 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 40 }}>
        <Pressable onPress={() => { Haptics.selectionAsync(); (onBack || (() => { if (router.canGoBack()) router.back(); else router.replace('/'); }))(); }} hitSlop={10} accessibilityRole="button" style={{ paddingVertical: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}><Chevron dir="left" color={c.red} strokeWidth={3} size={20} /><Text style={{ color: c.red, fontFamily: fonts.semibold, fontSize: 17 }}>{back}</Text></View>
        </Pressable>
        {right}
      </View>
      {children}
    </ScrollView>
  );
}
