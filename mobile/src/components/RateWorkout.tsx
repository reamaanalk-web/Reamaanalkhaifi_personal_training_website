// The screen after Finish: rate the workout out of 10 and leave a comment for the coach, both optional. Same as rateView in app/app.js.
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Pressable } from './motion';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from './ui';
import { Chevron } from './Icon';
import { fonts, useTheme } from '../lib/theme';
import { t } from '../shared/strings';

type Props = { name: string; rating: number | null; note: string; busy: boolean; error: string; onBack: () => void; onSave: (rating: number | null, note: string) => void; onSkip?: () => void };

export function RateWorkout({ name, rating, note, busy, error, onBack, onSave, onSkip }: Props) {
  const c = useTheme(), insets = useSafeAreaInsets();
  const [v, setV] = useState(rating), [text, setText] = useState(note);
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingTop: insets.top + 4, paddingBottom: insets.bottom + 32 }} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets={false}>
        <Pressable onPress={onBack} hitSlop={10} style={styles.back} accessibilityRole="button"><Chevron dir="left" color={c.red} strokeWidth={3} size={20} /><Text style={{ color: c.red, fontFamily: fonts.semibold, fontSize: 16, flexShrink: 1 }} numberOfLines={1}>{name}</Text></Pressable>
        <Text style={[styles.h, { color: c.ink }]} accessibilityRole="header">{t('rate_title')}</Text>
        <Text style={[styles.num, { color: c.mut }]}><Text style={[styles.big, { color: c.ink }]}>{v ?? '–'}</Text>/10</Text>
        <View style={styles.scale} accessibilityRole="radiogroup" accessibilityLabel={t('rate_title')}>
          {Array.from({ length: 10 }, (_, k) => k + 1).map(n => (
            <Pressable key={n} onPress={() => { Haptics.selectionAsync(); setV(n); }} style={[styles.cell, { backgroundColor: v != null && n <= v ? c.red : c.soft }]} accessibilityRole="radio" accessibilityState={{ checked: v === n }} accessibilityLabel={`${n}`}>
              <Text style={{ fontFamily: fonts.bold, fontSize: 16, color: v != null && n <= v ? '#fff' : c.mut }}>{n}</Text>
            </Pressable>
          ))}
        </View>
        <View style={styles.ends}>{[t('rate_low'), t('rate_high')].map(s => <Text key={s} style={{ color: c.mut, fontSize: 13, fontFamily: fonts.body }}>{s}</Text>)}</View>
        <Text style={{ fontFamily: fonts.semibold, color: c.ink, marginBottom: 6 }}>{t('comment')}</Text>
        <TextInput style={[styles.area, { borderColor: c.line, color: c.ink }]} value={text} onChangeText={setText} multiline maxLength={1000} placeholder={t('note_ph')} placeholderTextColor={c.mut} accessibilityLabel={t('comment')} />
        <Button title={t('save')} busy={busy} onPress={() => onSave(v, text)} />
        {error ? <Text style={{ color: c.red, fontFamily: fonts.medium, marginTop: 12 }}>{error}</Text> : null}
        {onSkip ? <Pressable onPress={onSkip} disabled={busy} style={styles.skip} accessibilityRole="button"><Text style={{ color: c.red, fontFamily: fonts.semibold, fontSize: 15 }}>{t('rate_skip')}</Text></Pressable> : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  back: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 2, minHeight: 44, maxWidth: '100%' },
  h: { fontFamily: fonts.heading, fontSize: 28, textAlign: 'center', marginTop: 18 },
  num: { fontFamily: fonts.body, fontSize: 22, textAlign: 'center', marginTop: 8, marginBottom: 12 },
  big: { fontFamily: fonts.heading, fontSize: 64 },
  scale: { flexDirection: 'row', gap: 4 },
  cell: { flex: 1, height: 52, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  ends: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8, marginBottom: 22 },
  area: { borderWidth: 1, borderRadius: 12, minHeight: 110, padding: 12, fontSize: 16, textAlignVertical: 'top', fontFamily: fonts.body },
  skip: { alignSelf: 'center', minHeight: 44, paddingHorizontal: 20, justifyContent: 'center' },
});
