// Coach: Workouts tab. "My workouts" (hold ≡ to reorder, slide left to Assign or Duplicate, tap to edit)
// and "Library" (categories, hearts, equipment). Mirrors #/workouts in the web app.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Pressable, ScrollView, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Button, Loading, Muted, Screen } from '../../components/ui';
import { Bell } from '../../components/Bell';
import { ReorderList } from '../../components/ReorderList';
import { SwipeRow, justSwiped } from '../../components/SwipeRow';
import { Chip, GearRow } from '../../components/Gear';
import { Icon } from '../../components/Icon';
import { toast } from '../../components/Toast';
import { LIBRARY, LIBRARY_CATS, isFav, libFavs, libWorkout, listWorkouts, reorderWorkouts, setLibFav, type LibItem, type Workout } from '../../lib/coachWorkouts';
import { fonts, useTheme, radius } from '../../lib/theme';
import { estMin } from '../../shared/logic';
import { t } from '../../shared/strings';

type Tab = 'mine' | 'lib';
let lastTab: Tab = 'mine';
let lastCat = 'all';

export default function Workouts() {
  const c = useTheme();
  const [tab, setTab] = useState<Tab>(lastTab);
  const [list, setList] = useState<Workout[] | null>(null);
  const [favs, setFavs] = useState<Record<string, boolean>>({});
  const [cat, setCat] = useState(lastCat);
  const [refreshing, setRefreshing] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [segW, setSegW] = useState(0);
  const pill = useRef(new Animated.Value(tab === 'lib' ? 1 : 0)).current;
  const slide = useRef(new Animated.Value(0)).current;

  const load = useCallback(async () => {
    const [ws, f] = await Promise.all([listWorkouts(), libFavs()]);
    setList(ws); setFavs(f);
  }, []);
  useFocusEffect(useCallback(() => { load().catch(() => setList([])); }, [load]));

  // the white highlight glides across and the content slides in from that side
  const pick = (to: Tab) => {
    if (to === tab) return;
    Haptics.selectionAsync(); lastTab = to; setTab(to);
    Animated.spring(pill, { toValue: to === 'lib' ? 1 : 0, useNativeDriver: true, speed: 18, bounciness: 4 }).start();
    slide.setValue(to === 'lib' ? 36 : -36);
    Animated.timing(slide, { toValue: 0, duration: 260, useNativeDriver: true }).start();
  };

  const heart = async (L: LibItem) => {
    const on = !isFav(L, favs);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setFavs(f => ({ ...f, [L.id]: on }));
    try { await setLibFav(L.id, on); toast(t(on ? 'faved' : 'unfaved')); }
    catch (e) { setFavs(f => ({ ...f, [L.id]: !on })); toast(/library_favorites|relation|schema/i.test(String((e as Error)?.message)) ? t('err_needs_setup') : String((e as Error)?.message || e)); }
  };

  const meta = (ex: Workout['exercises']) => `${t('n_exercises', { n: ex.length })} · ${t('about_min', { n: estMin(ex) })}`;
  const items = LIBRARY.filter(L => cat === 'all' || L.cat === cat || (cat === 'favorites' && isFav(L, favs)));

  return (
    <Screen right={<Bell />} title={t('tab_workouts')} scrollEnabled={!dragging} refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load().catch(() => {}); setRefreshing(false); }}>
      {/* My workouts | Library */}
      <View onLayout={e => setSegW(e.nativeEvent.layout.width)} style={{ flexDirection: 'row', backgroundColor: c.soft, borderRadius: radius.ctl, padding: 4, marginBottom: 14 }}>
        {segW ? <Animated.View style={{ position: 'absolute', top: 4, bottom: 4, left: 4, width: (segW - 8) / 2, borderRadius: radius.tag, backgroundColor: c.bg,
          shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 4, shadowOffset: { width: 0, height: 1 },
          transform: [{ translateX: pill.interpolate({ inputRange: [0, 1], outputRange: [0, (segW - 8) / 2] }) }] }} /> : null}
        {(['mine', 'lib'] as Tab[]).map(k => (
          <Pressable key={k} onPress={() => pick(k)} accessibilityRole="tab" accessibilityState={{ selected: tab === k }} style={{ flex: 1, paddingVertical: 9, alignItems: 'center' }}>
            <Text style={{ fontFamily: fonts.semibold, fontSize: 14, color: tab === k ? c.ink : c.mut }}>{t(k === 'mine' ? 'my_workouts' : 'library')}</Text>
          </Pressable>
        ))}
      </View>

      <Animated.View style={{ transform: [{ translateX: slide }] }}>
        {tab === 'mine' ? (
          <>
            <Button title={`+ ${t('new_workout')}`} onPress={() => router.push('/edit/new')} />
            {!list ? <Loading /> : list.length === 0 ? <Muted style={{ marginTop: 12 }}>{t('no_workouts')}</Muted> : (
              <View style={{ marginTop: 6 }}>
                <ReorderList items={list} keyOf={w => w.id!} onDragState={setDragging} gripLabel={w => `${t('reorder')}: ${w.name}`}
                  onReorder={next => { setList(next); reorderWorkouts(next.map(w => w.id!)).catch(e => { toast(String((e as Error)?.message || e)); load(); }); }}
                  renderItem={(w, grip) => (
                    <SwipeRow radius={radius.box} actions={[
                      { label: t('assign'), color: c.red, icon: 'send', onPress: () => router.push(`/assign/${w.id}`) },
                      { label: t('duplicate'), color: c.upcoming, icon: 'copy', onPress: () => router.push(`/edit/new?copy=${w.id}`) },
                    ]}>
                      <View style={{ flexDirection: 'row', borderWidth: 1, borderColor: c.line, borderRadius: radius.box, backgroundColor: c.bg, overflow: 'hidden' }}>
                        {grip}
                        <Pressable onPress={() => { if (!justSwiped()) router.push(`/edit/${w.id}`); }} style={({ pressed }) => ({ flex: 1, paddingVertical: 14, paddingRight: 14, paddingLeft: grip ? 2 : 16, backgroundColor: pressed ? c.tint : 'transparent' })}>
                          <Text style={{ fontFamily: fonts.semibold, fontSize: 16, color: c.ink }}>{w.name}</Text>
                          <Muted style={{ fontSize: 13, marginTop: 2 }}>{meta(w.exercises)} · {w.exercises.slice(0, 3).map(e => e.name).join(', ')}{w.exercises.length > 3 ? '…' : ''}</Muted>
                          <GearRow exercises={w.exercises} />
                        </Pressable>
                      </View>
                    </SwipeRow>
                  )} />
                <Muted style={{ fontSize: 12, marginTop: 10 }}>{t('swipe_tip')}</Muted>
              </View>
            )}
          </>
        ) : (
          <>
            <Muted style={{ marginBottom: 10 }}>{t('library_sub')}</Muted>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 12 }} style={{ marginHorizontal: -18 }} contentInset={{ left: 18, right: 18 }} contentOffset={{ x: -18, y: 0 }}>
              <View style={{ width: 10 }} />
              {['all', ...LIBRARY_CATS].map(k => <Chip key={k} label={t('cat_' + k)} on={k === cat} onPress={() => { Haptics.selectionAsync(); lastCat = k; setCat(k); }} />)}
              <View style={{ width: 10 }} />
            </ScrollView>
            {items.length === 0 ? <Muted>{t('no_workouts')}</Muted> : items.map(L => {
              const w = libWorkout(L), on = isFav(L, favs);
              return (
                <Pressable key={L.id} onPress={() => router.push(`/lib/${L.id}`)} style={({ pressed }) => ({ borderWidth: 1, borderColor: c.line, borderRadius: radius.box, padding: 14, marginBottom: 10, backgroundColor: pressed ? c.tint : c.bg })}>
                  <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 11, fontFamily: fonts.bold, letterSpacing: 0.5, textTransform: 'uppercase', color: c.red }}>{t('cat_' + L.cat)} · {t('lvl_' + L.level)}</Text>
                      <Text style={{ fontFamily: fonts.semibold, fontSize: 16, color: c.ink, marginTop: 3 }}>{w.name}</Text>
                      <Muted style={{ fontSize: 13, marginTop: 2 }}>{L.desc.en}</Muted>
                    </View>
                    <Pressable onPress={() => heart(L)} hitSlop={10} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`${t(on ? 'unfav' : 'fav')}: ${w.name}`}
                      style={{ width: 36, height: 36, borderRadius: radius.round, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.red + '18' : c.soft }}>
                      <Icon name="heart" size={18} color={on ? c.red : c.mut} filled={on} />
                    </Pressable>
                  </View>
                  <GearRow exercises={w.exercises} />
                  <Muted style={{ fontSize: 12, marginTop: 8 }}>{meta(w.exercises)} · {t('eq_' + L.equip)}</Muted>
                </Pressable>
              );
            })}
          </>
        )}
      </Animated.View>
    </Screen>
  );
}
