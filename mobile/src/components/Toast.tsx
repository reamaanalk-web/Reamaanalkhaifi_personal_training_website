// Small message that slides up for a moment ("Switched to Dana"), like the web app's toast. Call toast('…') from anywhere.
import { useEffect, useRef, useState } from 'react';
import { Animated, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fonts, radius } from '../lib/theme';

let show: ((m: string) => void) | null = null;
export const toast = (m: string) => show?.(m);

export function ToastHost() {
  const insets = useSafeAreaInsets();
  const [msg, setMsg] = useState('');
  const a = useRef(new Animated.Value(0)).current;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    show = m => {
      setMsg(m); if (timer.current) clearTimeout(timer.current);
      Animated.spring(a, { toValue: 1, useNativeDriver: true }).start();
      timer.current = setTimeout(() => Animated.timing(a, { toValue: 0, duration: 200, useNativeDriver: true }).start(), 2200);
    };
    return () => { show = null; };
  }, [a]);
  return (
    <Animated.View pointerEvents="none" accessibilityLiveRegion="polite"
      style={{ position: 'absolute', alignSelf: 'center', bottom: insets.bottom + 96, opacity: a, transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }],
        backgroundColor: '#1C1416', paddingHorizontal: 18, paddingVertical: 11, borderRadius: radius.ctl, maxWidth: '86%' }}>
      <Text style={{ color: '#fff', fontFamily: fonts.semibold, fontSize: 14, textAlign: 'center' }}>{msg}</Text>
    </Animated.View>
  );
}
