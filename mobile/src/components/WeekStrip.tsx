// Week strip: swipe sideways week by week (4 back, 8 ahead), month above, coloured dot per day (done / missed / today / upcoming).
// Same as the web app's week strip.
import { useMemo, useRef, useState } from 'react';
import { FlatList, Text, View, useWindowDimensions } from 'react-native';
import { Pressable } from './motion';
import * as Haptics from 'expo-haptics';
import { addDays, parseDay, today, ymd } from '../shared/logic';
import { fonts, radius, useTheme } from '../lib/theme';

export type DayMark = 'done' | 'missed' | 'today' | 'up';
const weekStart = (d: Date) => addDays(d, -d.getDay());
const month = (d: Date) => d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });

export function WeekStrip({ selected, marks, onPick, inset = 18 }: { selected: string; marks: Record<string, DayMark>; onPick?: (day: string) => void; inset?: number }) {
  const c = useTheme();
  const { width } = useWindowDimensions();
  const W = width - inset * 2;
  const ws0 = weekStart(today()), selWs = ymd(weekStart(parseDay(selected)));
  const pages = useMemo(() => Array.from({ length: 13 }, (_, k) => addDays(ws0, (k - 4) * 7)), [ymd(ws0)]);
  const start = Math.max(0, pages.findIndex(p => ymd(p) === selWs));
  const [page, setPage] = useState(start);
  const list = useRef<FlatList<Date>>(null);
  const col = { done: c.done, missed: c.missed, today: c.today, up: c.upcoming } as const;
  const now = ymd(today());
  return (
    <View style={{ marginBottom: 6 }}>
      <Text style={{ fontFamily: fonts.semibold, color: c.mut, fontSize: 13, marginBottom: 6 }}>{month(addDays(pages[page], 3))}</Text>
      <FlatList ref={list} data={pages} horizontal pagingEnabled showsHorizontalScrollIndicator={false} keyExtractor={d => ymd(d)}
        initialScrollIndex={start} getItemLayout={(_, i) => ({ length: W, offset: W * i, index: i })} style={{ width: W }}
        onMomentumScrollEnd={e => { const i = Math.round(e.nativeEvent.contentOffset.x / W); if (i !== page) { setPage(i); Haptics.selectionAsync(); } }}
        onScroll={e => { const i = Math.round(e.nativeEvent.contentOffset.x / W); if (i !== page && i >= 0 && i < pages.length) setPage(i); }} scrollEventThrottle={64}
        renderItem={({ item: ws }) => (
          <View style={{ width: W, flexDirection: 'row', gap: 4 }}>
            {[0, 1, 2, 3, 4, 5, 6].map(i => {
              const d = addDays(ws, i), s = ymd(d), m = marks[s], sel = s === selected;
              return (
                <Pressable key={s} disabled={!onPick} onPress={() => onPick?.(s)} accessibilityLabel={d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}
                  style={{ flex: 1, alignItems: 'center', paddingTop: 6, paddingBottom: 5 }}>
                  <Text style={{ fontSize: 11, color: c.mut, fontFamily: fonts.body }}>{d.toLocaleDateString('en-GB', { weekday: 'short' })}</Text>
                  <View style={{ width: 36, height: 36, borderRadius: radius.round, marginTop: 2, alignItems: 'center', justifyContent: 'center', backgroundColor: sel ? c.red : 'transparent' }}>
                    <Text style={{ fontSize: 16, fontFamily: fonts.bold, color: sel ? '#fff' : s === now ? c.red : c.ink }}>{d.getDate()}</Text>
                  </View>
                  <View style={{ width: 6, height: 6, borderRadius: 3, marginTop: 3, backgroundColor: m ? col[m] : 'transparent' }} />
                </Pressable>
              );
            })}
          </View>
        )} />
    </View>
  );
}

// Colour key under the strip
export function MarkLegend({ labels }: { labels: Record<DayMark, string> }) {
  const c = useTheme();
  const col = { today: c.today, up: c.upcoming, done: c.done, missed: c.missed } as const;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginBottom: 14 }}>
      {(['today', 'up', 'done', 'missed'] as DayMark[]).map(k => (
        <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: col[k] }} />
          <Text style={{ fontSize: 12, color: c.mut, fontFamily: fonts.body }}>{labels[k]}</Text>
        </View>
      ))}
    </View>
  );
}
