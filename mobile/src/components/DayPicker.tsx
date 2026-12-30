// "Move this workout": pick a new day from the next 9 weeks (a completed one can also go back in time). Bottom sheet; resolves with YYYY-MM-DD or null.
import { useEffect, useRef, useState } from 'react';
import { Modal, ScrollView, Text, View } from 'react-native';
import { Appear, Backdrop, Pressable } from './motion';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { Button } from './ui';
import { addDays, today, ymd } from '../shared/logic';
import { fonts, useTheme, radius } from '../lib/theme';
import { t } from '../shared/strings';

export type DayPickRequest = { title: string; text: string; current: string; resolve: (d: string | null) => void; past?: boolean; around?: boolean; ok?: string } | null;

export function DayPicker({ req, onClose }: { req: DayPickRequest; onClose: () => void }) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const [pick, setPick] = useState<string | null>(null);
  const sv = useRef<{ scrollTo: (o: { x: number; animated: boolean }) => void } | null>(null);
  useEffect(() => { setPick(req?.current ?? null); }, [req]);
  if (!req) return null;
  // future days (rescheduling), 60 days either side (moving a completed workout; the client page loads the same range)
  // or the last half year (dating a measurement)
  const days = req.around ? Array.from({ length: 121 }, (_, i) => addDays(today(), i - 60)) : req.past ? Array.from({ length: 181 }, (_, i) => addDays(today(), i - 180)) : Array.from({ length: 63 }, (_, i) => addDays(today(), i));
  const curIdx = Math.max(0, days.findIndex(d => ymd(d) === req.current));
  const done = (v: string | null) => { req.resolve(v); onClose(); };
  return (
    <Modal transparent animationType="fade" onRequestClose={() => done(null)}>
      <Backdrop style={{ flex: 1, backgroundColor: 'rgba(10,6,7,.5)', justifyContent: 'flex-end' }} onPress={() => done(null)}>
        <Appear y={360}>
        <Backdrop onPress={() => {}} style={{ backgroundColor: c.bg, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, padding: 20, paddingBottom: insets.bottom + 16 }}>
          <Text style={{ fontFamily: fonts.heading, fontSize: 22, color: c.ink }}>{req.title}</Text>
          <Text style={{ fontFamily: fonts.body, color: c.mut, marginTop: 4, marginBottom: 14 }}>{req.text}</Text>
          <ScrollView ref={sv as never} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 4 }}
            onLayout={() => sv.current?.scrollTo({ x: Math.max(0, curIdx * 56 - 120), animated: false })}>
            {days.map(d => {
              const s = ymd(d), on = s === pick, cur = s === req.current;
              return (
                <Pressable key={s} onPress={() => { Haptics.selectionAsync(); setPick(s); }} accessibilityRole="button" accessibilityState={{ selected: on }}
                  accessibilityLabel={d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}
                  style={{ width: 48, alignItems: 'center', paddingVertical: 4 }}>
                  <Text style={{ fontSize: 11, color: c.mut, fontFamily: fonts.body }}>{d.toLocaleDateString('en-GB', { weekday: 'short' })}</Text>
                  <View style={{ width: 40, height: 40, borderRadius: radius.round, marginVertical: 2, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: on ? c.red : cur ? c.mut : 'transparent', backgroundColor: on ? c.red : 'transparent' }}>
                    <Text style={{ fontSize: 17, color: on ? '#fff' : c.ink, fontFamily: fonts.bold }}>{d.getDate()}</Text>
                  </View>
                  <Text style={{ fontSize: 11, color: c.mut, fontFamily: fonts.body }}>{d.toLocaleDateString('en-GB', { month: 'short' })}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
          <View style={{ height: 14 }} />
          <Button title={req.ok || t('move_btn')} disabled={!pick || pick === req.current} onPress={() => done(pick)} />
          <Button title={t('cancel')} kind="ghost" onPress={() => done(null)} />
        </Backdrop>
        </Appear>
      </Backdrop>
    </Modal>
  );
}
