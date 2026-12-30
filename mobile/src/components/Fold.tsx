// A rounded box with a title that folds open/closed; remembers its state on this phone (like the web app's "min-" keys).
import { ReactNode, useEffect, useState } from 'react';
import { LayoutAnimation, Pressable, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { fonts, useTheme, radius } from '../lib/theme';
import { Chevron } from './Icon';

export function Fold({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  const c = useTheme();
  const [min, setMin] = useState(false);
  useEffect(() => { AsyncStorage.getItem('min-' + id).then(v => setMin(v === '1')).catch(() => {}); }, [id]);
  const toggle = () => {
    Haptics.selectionAsync(); LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    const n = !min; setMin(n); AsyncStorage.setItem('min-' + id, n ? '1' : '0').catch(() => {});
  };
  return (
    <View style={{ borderWidth: 1, borderColor: c.line, borderRadius: radius.box, paddingHorizontal: 16, paddingVertical: 4, marginBottom: 12, backgroundColor: c.bg }}>
      <Pressable onPress={toggle} accessibilityRole="button" accessibilityState={{ expanded: !min }} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12 }}>
        <Text style={{ flex: 1, fontFamily: fonts.bold, fontSize: 13, letterSpacing: 0.6, textTransform: 'uppercase', color: c.red }}>{title}</Text>
        <Chevron dir={min ? 'down' : 'up'} color={c.mut} />
      </Pressable>
      {min ? null : <View style={{ paddingBottom: 10 }}>{children}</View>}
    </View>
  );
}

// One label/value line; empty values show a muted "Not added yet"
export function KV({ label, value, placeholder, onPress }: { label: string; value?: string | null; placeholder: string; onPress?: () => void }) {
  const c = useTheme();
  const has = value != null && value !== '';
  return (
    <View style={{ flexDirection: 'row', gap: 12, paddingVertical: 9, borderTopWidth: 1, borderTopColor: c.soft }}>
      <Text style={{ maxWidth: '50%', flexShrink: 0, color: c.mut, fontFamily: fonts.body, fontSize: 14 }}>{label}</Text>
      <Text onPress={has ? onPress : undefined} style={{ flex: 1, textAlign: 'right', fontSize: 14, fontFamily: has ? fonts.semibold : fonts.body, color: has ? (onPress ? c.red : c.ink) : c.mut, fontStyle: has ? 'normal' : 'italic' }}>{has ? value : placeholder}</Text>
    </View>
  );
}
