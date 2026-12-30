// The tick at the end of a set: an empty ring (red for the next set to do), then a soft circle with a red tick.
// Same look as .ck in the web app. The done state fades in and settles, instead of switching.
import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { useTheme } from '../lib/theme';
import { slideTo } from './motion';

export function SetTick({ done, next, size }: { done: boolean; next: boolean; size: number }) {
  const c = useTheme();
  const a = useRef(new Animated.Value(done ? 1 : 0)).current;
  useEffect(() => { slideTo(a, done ? 1 : 0, 200).start(); }, [a, done]);
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="0 0 42 42">
        <Circle cx={21} cy={21} r={19.5} fill={next ? c.bg : 'none'} stroke={next ? c.red : c.line} strokeWidth={next ? 2.5 : 2} />
      </Svg>
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: a, transform: [{ scale: a.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1] }) }] }]}>
        <Svg width={size} height={size} viewBox="0 0 42 42">
          <Circle cx={21} cy={21} r={19.5} fill={c.pale} stroke={c.pale} strokeWidth={2} />
          <Path d="M14.3 21.8l4.5 4.5 9.1-9.8" fill="none" stroke={c.red} strokeWidth={3.3} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      </Animated.View>
    </View>
  );
}
