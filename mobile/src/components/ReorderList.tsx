// A list you reorder by holding ≡ and dragging, like the web app. Rows can be different heights.
// The dragged row follows the finger, the others slide out of the way, and the new order is reported once on release.
import { ReactNode, useEffect, useRef, useState } from 'react';
import { Animated, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import * as Haptics from 'expo-haptics';

const GAP = 10;

export function ReorderList<T>({ items, keyOf, renderItem, onReorder, onDragState, gripLabel }: {
  items: T[]; keyOf: (x: T) => string; gripLabel?: (x: T) => string;
  renderItem: (x: T, grip: ReactNode | null) => ReactNode;     // grip is null when there is only one item
  onReorder: (next: T[]) => void; onDragState?: (dragging: boolean) => void;
}) {
  const heights = useRef<Record<string, number>>({});
  const offsets = useRef<Record<string, Animated.Value>>({});
  const dragY = useRef(new Animated.Value(0)).current;
  const [drag, setDrag] = useState<{ key: string; from: number } | null>(null);
  const hover = useRef(0);
  const off = (k: string) => (offsets.current[k] ||= new Animated.Value(0));
  useEffect(() => { items.forEach(x => off(keyOf(x)).setValue(0)); }, [items]);

  const shift = (from: number, to: number) => {
    const h = (heights.current[keyOf(items[from])] || 60) + GAP;
    items.forEach((x, i) => {
      if (i === from) return;
      const v = from < to && i > from && i <= to ? -h : to < from && i >= to && i < from ? h : 0;
      Animated.spring(off(keyOf(x)), { toValue: v, useNativeDriver: true, speed: 24, bounciness: 0 }).start();
    });
  };
  const targetFor = (from: number, dy: number) => {
    let i = from, acc = 0;
    if (dy > 0) { while (i < items.length - 1) { const h = (heights.current[keyOf(items[i + 1])] || 60) + GAP; if (dy > acc + h / 2) { acc += h; i++; } else break; } }
    else { while (i > 0) { const h = (heights.current[keyOf(items[i - 1])] || 60) + GAP; if (-dy > acc + h / 2) { acc += h; i--; } else break; } }
    return i;
  };

  const gripFor = (k: string, index: number, label?: string) => {
    const g = Gesture.Pan().runOnJS(true).minDistance(0)
      .onBegin(() => { hover.current = index; setDrag({ key: k, from: index }); onDragState?.(true); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); })
      .onUpdate(e => {
        dragY.setValue(e.translationY);
        const to = targetFor(index, e.translationY);
        if (to !== hover.current) { hover.current = to; shift(index, to); Haptics.selectionAsync(); }
      })
      .onFinalize(() => {
        const to = hover.current;
        dragY.setValue(0); items.forEach(x => off(keyOf(x)).setValue(0));
        setDrag(null); onDragState?.(false);
        if (to !== index) { const next = [...items]; const [m] = next.splice(index, 1); next.splice(to, 0, m); onReorder(next); }
      });
    return (
      <GestureDetector gesture={g}>
        <View accessible accessibilityRole="adjustable" accessibilityLabel={label} hitSlop={8} style={{ width: 34, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ gap: 3 }}>{[0, 1, 2].map(i => <View key={i} style={{ width: 16, height: 2, borderRadius: 1, backgroundColor: '#9C8486' }} />)}</View>
        </View>
      </GestureDetector>
    );
  };

  return (
    <View style={{ gap: GAP }}>
      {items.map((x, i) => {
        const k = keyOf(x), dragging = drag?.key === k;
        return (
          <Animated.View key={k} onLayout={e => { heights.current[k] = e.nativeEvent.layout.height; }}
            style={{ zIndex: dragging ? 10 : 0, transform: [{ translateY: dragging ? dragY : off(k) }, { scale: dragging ? 1.02 : 1 }],
              shadowColor: '#000', shadowOpacity: dragging ? 0.18 : 0, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: dragging ? 6 : 0 }}>
            {renderItem(x, items.length > 1 ? gripFor(k, i, gripLabel?.(x)) : null)}
          </Animated.View>
        );
      })}
    </View>
  );
}
