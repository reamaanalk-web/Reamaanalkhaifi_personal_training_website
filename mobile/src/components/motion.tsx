// Movement, the same everywhere (the web app uses the same speed and curve: MO in app/app.js).
// The tap itself always counts straight away; only the picture catches up. Nothing moves with the phone's "Reduce Motion" on.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Easing, LayoutAnimation, Pressable as Plain, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';

export const MS = 240;
export const EASE = Easing.bezier(0.2, 0.7, 0.2, 1);

let still = false;
AccessibilityInfo.isReduceMotionEnabled().then(v => { still = v; }).catch(() => {});
AccessibilityInfo.addEventListener('reduceMotionChanged', v => { still = v; });

// Call right before a state change that opens, closes, adds, removes or moves something: the next update glides instead of jumping.
export function smooth() {
  if (still) return;
  const fade = { type: LayoutAnimation.Types.easeInEaseOut, property: LayoutAnimation.Properties.opacity };
  LayoutAnimation.configureNext({ duration: MS, create: fade, update: { type: LayoutAnimation.Types.easeInEaseOut }, delete: fade });
}

export const slideTo = (v: Animated.Value, toValue: number, duration = MS) => Animated.timing(v, { toValue, duration: still ? 0 : duration, easing: EASE, useNativeDriver: true });

// Use this instead of React Native's Pressable for anything that looks like a button, chip or row: it gives a little while pressed.
const Moving = Animated.createAnimatedComponent(Plain);
export function Pressable({ style, onPressIn, onPressOut, ...rest }: PressableProps) {
  const [pressed, setPressed] = useState(false);
  const scale = useRef(new Animated.Value(1)).current;
  const flat = (typeof style === 'function' ? style({ pressed, hovered: false } as never) : style) as StyleProp<ViewStyle>;
  return (
    <Moving {...rest} style={[flat, { transform: [{ scale }] }] as never}
      onPressIn={e => { if (typeof style === 'function') setPressed(true); slideTo(scale, still ? 1 : 0.97, 120).start(); onPressIn?.(e); }}
      onPressOut={e => { if (typeof style === 'function') setPressed(false); slideTo(scale, 1, 160).start(); onPressOut?.(e); }} />
  );
}
// The dimmed area behind a pop-up, and big areas that shouldn't move when touched
export { Plain as Backdrop };

// Eases its content in when it appears: from below (pop-ups; use with a Modal that fades) or from the side (a next step).
export function Appear({ children, y = 0, x = 0, fade, style }: { children: ReactNode; y?: number; x?: number; fade?: boolean; style?: StyleProp<ViewStyle> }) {
  const a = useRef(new Animated.Value(still || (!x && !y && !fade) ? 1 : 0)).current;
  useEffect(() => { slideTo(a, 1).start(); }, [a]);
  const move = (from: number) => a.interpolate({ inputRange: [0, 1], outputRange: [from, 0] });
  return <Animated.View style={[style, { opacity: fade ? a : 1, transform: [{ translateY: move(y) }, { translateX: move(x) }] }]}>{children}</Animated.View>;
}

// An arrow (or anything) that turns half a turn when `open` changes
export function Turn({ open, children }: { open: boolean; children: ReactNode }) {
  const a = useRef(new Animated.Value(open ? 1 : 0)).current;
  useEffect(() => { slideTo(a, open ? 1 : 0).start(); }, [a, open]);
  return <Animated.View style={{ transform: [{ rotate: a.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] }) }] }}>{children}</Animated.View>;
}
