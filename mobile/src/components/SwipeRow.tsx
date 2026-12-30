// Slide a row left to reveal its actions (Reschedule, Remove…), like the web app. Rounded, same height as the row.
// Only one row is open at a time, like iPhone Mail.
import { ReactNode, useRef } from 'react';
import { Text, View } from 'react-native';
import { RectButton } from 'react-native-gesture-handler';
import Swipeable, { type SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';
import * as Haptics from 'expo-haptics';
import { fonts, radius as corner } from '../lib/theme';
import { Icon, type IconName } from './Icon';

export type SwipeAction = { label: string; color: string; icon?: IconName; onPress: () => void };
let openRow: SwipeableMethods | null = null;
// A swipe should never also count as a tap on the row underneath: rows check this before opening.
let lastSwipe = 0;
export const justSwiped = () => Date.now() - lastSwipe < 450 || openRow !== null;

export function SwipeRow({ actions, children, radius = corner.ctl }: { actions: SwipeAction[]; children: ReactNode; radius?: number }) {
  const ref = useRef<SwipeableMethods>(null);
  return (
    <Swipeable ref={ref} friction={1.6} rightThreshold={36} overshootRight={false}
      onSwipeableWillOpen={() => { Haptics.selectionAsync(); if (openRow && openRow !== ref.current) openRow.close(); openRow = ref.current; }}
      onSwipeableClose={() => { if (openRow === ref.current) openRow = null; lastSwipe = Date.now(); }}
      onSwipeableOpenStartDrag={() => { lastSwipe = Date.now(); }}
      onSwipeableCloseStartDrag={() => { lastSwipe = Date.now(); }}
      onSwipeableOpen={() => { lastSwipe = Date.now(); }}
      containerStyle={{ borderRadius: radius }}
      renderRightActions={() => (
        <View style={{ flexDirection: 'row', gap: 6, paddingLeft: 6 }}>
          {actions.map(a => (
            <RectButton key={a.label} onPress={() => { ref.current?.close(); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); a.onPress(); }}
              style={{ width: 92, borderRadius: radius, backgroundColor: a.color, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 }}>
              <View accessible accessibilityRole="button" accessibilityLabel={a.label} style={{ alignItems: 'center', gap: 4 }}>
                {a.icon ? <Icon name={a.icon} size={20} color="#fff" /> : null}
                <Text style={{ color: '#fff', fontFamily: fonts.semibold, fontSize: 13, textAlign: 'center' }}>{a.label}</Text>
              </View>
            </RectButton>
          ))}
        </View>
      )}>
      {children}
    </Swipeable>
  );
}
