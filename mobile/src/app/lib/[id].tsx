// Coach: one library workout — what it is, equipment, every exercise. "Copy & adjust" opens the editor;
// "Use as is & assign" saves it to your workouts and goes straight to Assign. Mirrors #/lib/<id>.
import { useCallback, useState } from 'react';
import { Text, View } from 'react-native';
import { Pressable } from '../../components/motion';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Button, DetailScreen, Muted } from '../../components/ui';
import { GearChips } from '../../components/Gear';
import { Icon } from '../../components/Icon';
import { toast } from '../../components/Toast';
import { LIBRARY, isFav, libFavs, libWorkout, saveWorkout, setLibFav } from '../../lib/coachWorkouts';
import { fonts, useTheme, radius } from '../../lib/theme';
import { estMin } from '../../shared/logic';
import { t } from '../../shared/strings';

export default function LibWorkout() {
  const c = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const L = LIBRARY.find(x => x.id === id);
  const [favs, setFavs] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState(false);
  useFocusEffect(useCallback(() => { libFavs().then(setFavs).catch(() => {}); }, []));
  if (!L) return <DetailScreen back={t('library')}><Muted>{t('not_found')}</Muted></DetailScreen>;
  const w = libWorkout(L), on = isFav(L, favs);
  const heart = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setFavs(f => ({ ...f, [L.id]: !on }));
    try { await setLibFav(L.id, !on); toast(t(!on ? 'faved' : 'unfaved')); } catch { setFavs(f => ({ ...f, [L.id]: on })); toast(t('err_needs_setup')); }
  };
  const stat = (v: string | number, label: string) => (
    <View style={{ flex: 1, backgroundColor: c.bg, borderRadius: radius.box, paddingVertical: 12, alignItems: 'center' }}>
      <Text style={{ fontFamily: fonts.bold, fontSize: 20, color: c.ink }}>{v}</Text>
      <Text style={{ fontSize: 12, color: c.mut, fontFamily: fonts.body }}>{label}</Text>
    </View>
  );
  return (
    <DetailScreen back={t('library')} right={
      <Pressable onPress={heart} hitSlop={10} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={t(on ? 'unfav' : 'fav')}
        style={{ width: 36, height: 36, borderRadius: radius.round, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.red + '18' : c.soft }}>
        <Icon name="heart" size={20} color={on ? c.red : c.mut} filled={on} />
      </Pressable>}>
      <Text style={{ fontSize: 11, fontFamily: fonts.bold, letterSpacing: 0.5, textTransform: 'uppercase', color: c.red, marginTop: 8 }}>{t('cat_' + L.cat)} · {t('lvl_' + L.level)} · {t('eq_' + L.equip)}</Text>
      <Text style={{ fontFamily: fonts.heading, fontSize: 28, color: c.ink, marginTop: 4 }} accessibilityRole="header">{w.name}</Text>
      <Muted style={{ marginTop: 4 }}>{L.desc.en}</Muted>
      <View style={{ flexDirection: 'row', gap: 8, marginVertical: 14 }}>
        {stat(w.exercises.length, t('exercises'))}{stat(w.exercises.reduce((s, e) => s + e.sets, 0), t('sets'))}{stat(estMin(w.exercises), t('minutes'))}
      </View>
      <View style={{ backgroundColor: c.bg, borderRadius: radius.box, padding: 14, marginBottom: 14, gap: 12 }}>
        <Text style={{ color: c.ink, fontFamily: fonts.body, fontSize: 14 }}><Text style={{ fontFamily: fonts.bold }}>{t('notes_label')} </Text>{w.notes}</Text>
        <GearChips exercises={w.exercises} />
      </View>
      <View style={{ backgroundColor: c.bg, borderRadius: radius.box, overflow: 'hidden', marginBottom: 16 }}>
        {w.exercises.map((e, k) => (
          <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderTopWidth: k ? 1 : 0, borderTopColor: c.soft }}>
            <View style={{ width: 28, height: 28, borderRadius: radius.round, backgroundColor: c.soft, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontFamily: fonts.bold, fontSize: 13, color: c.ink }}>{k + 1}</Text></View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: fonts.semibold, fontSize: 15, color: c.ink }}>{e.name}</Text>
              {e.note ? <Muted style={{ fontSize: 12 }}><Text style={{ fontFamily: fonts.bold }}>{t('coach_note')}:</Text> {e.note}</Muted> : null}
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={{ fontFamily: fonts.semibold, fontSize: 14, color: c.ink }}>{e.sets} × {e.reps}</Text>
              {e.rest_sec ? <Muted style={{ fontSize: 12 }}>{t('rest_s', { rest: e.rest_sec })}</Muted> : null}
              {e.target_rpe ? <Muted style={{ fontSize: 12 }}>{t('target_rpe')} {Number(e.target_rpe)}</Muted> : null}
            </View>
          </View>
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <View style={{ flex: 1 }}><Button title={t('use_edit')} kind="ghost" onPress={() => router.push(`/edit/new?lib=${L.id}`)} /></View>
        <View style={{ flex: 1 }}><Button title={t('add_assign')} busy={busy} onPress={async () => {
          setBusy(true);
          try { const wid = await saveWorkout(w); toast(t('added')); router.push(`/assign/${wid}`); } catch (e) { toast(String((e as Error)?.message || e)); } finally { setBusy(false); }
        }} /></View>
      </View>
    </DetailScreen>
  );
}
