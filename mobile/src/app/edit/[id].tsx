// Coach: build or edit a workout (also "Duplicate" with ?copy=<id> and "Copy & adjust" from the library with ?lib=<id>).
// Name, the name clients see, notes, equipment, and each exercise: sets, reps, target RPE, rest, video, coaching tip.
// Mirrors #/edit/<id> in the web app and saves the same way.
import { useEffect, useState } from 'react';
import { LayoutAnimation, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Button, DetailScreen, Label, Loading, Muted } from '../../components/ui';
import { Chip, GearChips } from '../../components/Gear';
import { toast } from '../../components/Toast';
import { EXERCISE_NAMES, LIBRARY, archiveWorkout, copyName, libWorkout, listWorkouts, saveWorkout, type WExercise, type Workout } from '../../lib/coachWorkouts';
import { fonts, useTheme, radius } from '../../lib/theme';
import { t } from '../../shared/strings';

const RESTS = [0, 30, 45, 60, 90, 120, 180];
const RPES = [6, 7, 7.5, 8, 8.5, 9, 10];
type Row = WExercise & { key: string };
let n = 0; const key = () => `r${++n}`;

export default function EditWorkout() {
  const c = useTheme();
  const { id, copy, lib } = useLocalSearchParams<{ id: string; copy?: string; lib?: string }>();
  const isNew = id === 'new';
  const [w, setW] = useState<Omit<Workout, 'exercises'> | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [copyOf, setCopyOf] = useState<string | null>(null);
  const [focus, setFocus] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    (async () => {
      let base: Workout = { id: null, name: '', notes: '', client_name: '', exercises: [{ name: '', sets: 3, reps: '10', rest_sec: 60, video_url: '', note: '' }] };
      const L = isNew && lib ? LIBRARY.find(x => x.id === lib) : null;
      if (L) base = libWorkout(L);
      if (!isNew || copy) {
        const f = (await listWorkouts()).find(x => x.id === (isNew ? copy : id));
        if (!f) { setW({ id: null, name: '' }); toast(t('not_found')); return; }
        if (isNew) { setCopyOf(f.name); base = { id: null, name: copyName(f.name, t('copy_suffix')), notes: f.notes || '', client_name: f.client_name || '', exercises: f.exercises.map(({ id: _i, position: _p, ...e }) => e) }; }
        else base = f;
      }
      const { exercises, ...rest } = base;
      setW({ ...rest, notes: rest.notes || '', client_name: rest.client_name || '' });
      setRows(exercises.map(e => ({ ...e, video_url: e.video_url || '', note: e.note || '', key: key() })));
    })().catch(e => toast(String((e as Error)?.message || e)));
  }, [id, copy, lib]);

  const anim = () => LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
  const setRow = (k: string, patch: Partial<Row>) => setRows(rs => rs.map(r => (r.key === k ? { ...r, ...patch } : r)));
  const move = (i: number, d: number) => { Haptics.selectionAsync(); anim(); setRows(rs => { const x = [...rs]; [x[i], x[i + d]] = [x[i + d], x[i]]; return x; }); };
  const removeRow = (k: string) => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); anim(); setRows(rs => rs.filter(r => r.key !== k)); };
  const addRow = () => { anim(); setRows(rs => { const p = rs[rs.length - 1]; return [...rs, { name: '', sets: p?.sets || 3, reps: p?.reps || '10', rest_sec: p?.rest_sec ?? 60, video_url: '', note: '', key: key() }]; }); };

  const save = async (then: boolean) => {
    if (!w) return;
    const ex = rows.filter(r => r.name.trim()).map(({ key: _k, ...e }) => ({ ...e, name: e.name.trim(), reps: String(e.reps || '').trim() || '10', video_url: (e.video_url || '').trim(), note: (e.note || '').trim() }));
    if (!w.name.trim()) return toast(t('need_name'));
    if (!ex.length) return toast(t('need_exercise'));
    setBusy(then ? 'sva' : 'sv');
    try {
      const wid = await saveWorkout({ ...w, name: w.name.trim(), notes: (w.notes || '').trim(), client_name: (w.client_name || '').trim(), exercises: ex });
      toast(t('saved')); Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      if (then) router.replace(`/assign/${wid}`); else router.back();
    } catch (e) { toast(/needs_setup/.test(String((e as Error)?.message)) ? t('err_needs_setup') : String((e as Error)?.message || e)); }
    finally { setBusy(null); }
  };

  if (!w) return <DetailScreen back={t('tab_workouts')}><Loading /></DetailScreen>;
  const field = { borderWidth: 1, borderColor: c.line, borderRadius: radius.ctl, paddingHorizontal: 14, height: 48, fontSize: 16, color: c.ink, fontFamily: fonts.body, backgroundColor: c.bg } as const;
  const small = { ...field, fontSize: 15 } as const;

  return (
    <DetailScreen back={t('tab_workouts')}>
      <Text style={{ fontFamily: fonts.heading, fontSize: 28, color: c.ink, marginTop: 6 }} accessibilityRole="header">{w.id ? t('edit_workout') : copyOf ? t('copy_workout') : t('new_workout')}</Text>
      {copyOf ? <Text style={{ backgroundColor: c.bg, color: c.ink, borderRadius: radius.box, padding: 12, marginTop: 10, fontFamily: fonts.body, fontSize: 14, overflow: 'hidden' }}>{t('copy_hint', { name: copyOf })}</Text> : null}

      <Label>{t('workout_name')}</Label>
      <TextInput style={field} value={w.name} onChangeText={v => setW({ ...w, name: v })} maxLength={120} placeholder={t('workout_name_ph')} placeholderTextColor={c.mut} />
      <Label>{t('client_name')}</Label>
      <TextInput style={field} value={w.client_name || ''} onChangeText={v => setW({ ...w, client_name: v })} maxLength={120} placeholder={t('client_name_ph')} placeholderTextColor={c.mut} />
      <Muted style={{ fontSize: 12, marginTop: 4 }}>{t('client_name_hint')}</Muted>
      <Label>{t('workout_notes')}</Label>
      <TextInput style={field} value={w.notes || ''} onChangeText={v => setW({ ...w, notes: v })} maxLength={300} placeholder={t('workout_notes_ph')} placeholderTextColor={c.mut} />

      <View style={{ backgroundColor: c.bg, borderRadius: radius.box, padding: 14, marginTop: 14 }}><GearChips exercises={rows.filter(r => r.name.trim())} /></View>

      <Label>{t('exercises')}</Label>
      {rows.map((r, i) => {
        const q = r.name.trim().toLowerCase();
        const sugg = focus === r.key && q ? EXERCISE_NAMES.filter(x => x.toLowerCase().includes(q) && x.toLowerCase() !== q).slice(0, 6) : [];
        return (
          <View key={r.key} style={{ borderRadius: radius.box, padding: 12, marginBottom: 10, backgroundColor: c.bg, gap: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View style={{ width: 28, height: 28, borderRadius: radius.round, backgroundColor: c.red, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#fff', fontFamily: fonts.bold, fontSize: 13 }}>{i + 1}</Text></View>
              <TextInput style={[small, { flex: 1, minWidth: 0 }]} value={r.name} onChangeText={v => setRow(r.key, { name: v })} onFocus={() => setFocus(r.key)} onBlur={() => setTimeout(() => setFocus(f => (f === r.key ? null : f)), 150)}
                placeholder={t('exercise_name')} placeholderTextColor={c.mut} maxLength={120} accessibilityLabel={`${t('exercise_name')} ${i + 1}`} autoCapitalize="words" />
              {([['↑', -1, i > 0, t('move_up')], ['↓', 1, i < rows.length - 1, t('move_down')]] as const).map(([s, d, ok, label]) => (
                <Pressable key={s} disabled={!ok} onPress={() => move(i, d)} accessibilityRole="button" accessibilityLabel={label} hitSlop={4}
                  style={{ width: 36, height: 36, borderRadius: radius.round, borderWidth: 1, borderColor: c.line, alignItems: 'center', justifyContent: 'center', opacity: ok ? 1 : 0.35 }}>
                  <Text style={{ color: c.ink, fontFamily: fonts.bold }}>{s}</Text>
                </Pressable>
              ))}
              <Pressable onPress={() => removeRow(r.key)} accessibilityRole="button" accessibilityLabel={t('remove')} hitSlop={4}
                style={{ width: 36, height: 36, borderRadius: radius.round, borderWidth: 1, borderColor: c.line, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ color: c.red, fontFamily: fonts.bold }}>✕</Text>
              </Pressable>
            </View>
            {sugg.length ? (
              <View style={{ borderWidth: 1, borderColor: c.line, borderRadius: radius.ctl, overflow: 'hidden', marginTop: -4 }}>
                {sugg.map((s, k) => (
                  <Pressable key={s} onPress={() => { Haptics.selectionAsync(); setRow(r.key, { name: s }); setFocus(null); }} style={({ pressed }) => ({ paddingVertical: 10, paddingHorizontal: 14, borderTopWidth: k ? 1 : 0, borderTopColor: c.soft, backgroundColor: pressed ? c.tint : c.bg })}>
                    <Text style={{ color: c.ink, fontFamily: fonts.body, fontSize: 15 }}>{s}</Text>
                  </Pressable>
                ))}
              </View>
            ) : null}
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 12, color: c.mut, fontFamily: fonts.semibold, marginBottom: 4 }}>{t('sets')}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: c.line, borderRadius: radius.ctl, height: 48, overflow: 'hidden' }}>
                  {(['−', '+'] as const).map((s, k) => {
                    const btn = <Pressable key={s} onPress={() => { Haptics.selectionAsync(); setRow(r.key, { sets: Math.min(20, Math.max(1, (Number(r.sets) || 3) + (k ? 1 : -1))) }); }} accessibilityRole="button" accessibilityLabel={`${t('sets')} ${s}`}
                      style={{ width: 40, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center', backgroundColor: c.tint }}><Text style={{ color: c.red, fontFamily: fonts.bold, fontSize: 18 }}>{s}</Text></Pressable>;
                    return k ? [<Text key="v" style={{ flex: 1, textAlign: 'center', fontFamily: fonts.semibold, fontSize: 16, color: c.ink }}>{r.sets}</Text>, btn] : btn;
                  })}
                </View>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 12, color: c.mut, fontFamily: fonts.semibold, marginBottom: 4 }}>{t('set_reps')}</Text>
                <TextInput style={[small, { textAlign: 'center' }]} value={String(r.reps)} onChangeText={v => setRow(r.key, { reps: v })} maxLength={20} placeholder="10" placeholderTextColor={c.mut} accessibilityLabel={`${t('set_reps')} ${i + 1}`} />
              </View>
            </View>
            {([['target_rpe', [null, ...RPES], r.target_rpe ?? null, (v: number | null) => setRow(r.key, { target_rpe: v })],
               ['rest', RESTS.includes(Number(r.rest_sec)) ? RESTS : [...RESTS, Number(r.rest_sec)], Number(r.rest_sec), (v: number | null) => setRow(r.key, { rest_sec: v || 0 })]] as const).map(([lab, opts, cur, set]) => (
              <View key={lab}>
                <Text style={{ fontSize: 12, color: c.mut, fontFamily: fonts.semibold, marginBottom: 6 }}>{t(lab)}</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }} keyboardShouldPersistTaps="handled">
                  {(opts as (number | null)[]).map(v => <Chip key={String(v)} label={v == null || v === 0 ? '–' : lab === 'rest' ? `${v} s` : String(v)} on={v === cur || (lab === 'rest' && !v && !cur)} onPress={() => { Haptics.selectionAsync(); (set as (v: number | null) => void)(v); }} />)}
                </ScrollView>
              </View>
            ))}
            <TextInput style={small} value={r.video_url || ''} onChangeText={v => setRow(r.key, { video_url: v })} placeholder={t('video_ph')} placeholderTextColor={c.mut} autoCapitalize="none" keyboardType="url" autoCorrect={false} />
            <View>
              <Text style={{ fontSize: 12, color: c.mut, fontFamily: fonts.semibold, marginBottom: 4 }}>{t('coach_note')}</Text>
              <TextInput style={small} value={r.note || ''} onChangeText={v => setRow(r.key, { note: v })} placeholder={t('note_ex_ph')} placeholderTextColor={c.mut} maxLength={300} accessibilityLabel={`${t('coach_note')} ${i + 1}`} />
            </View>
          </View>
        );
      })}
      <Pressable onPress={addRow} accessibilityRole="button" style={{ paddingVertical: 12, alignItems: 'center' }}>
        <Text style={{ color: c.red, fontFamily: fonts.semibold, fontSize: 16 }}>+ {t('add_exercise')}</Text>
      </Pressable>

      <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
        <View style={{ flex: 1 }}><Button title={t('save')} kind="ghost" busy={busy === 'sv'} onPress={() => save(false)} /></View>
        <View style={{ flex: 1 }}><Button title={t('save_assign')} busy={busy === 'sva'} onPress={() => save(true)} /></View>
      </View>
      {w.id ? (
        <Pressable accessibilityRole="button" style={{ paddingVertical: 14, alignItems: 'center' }} onPress={async () => {
          if (!armed) { setArmed(true); Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning); setTimeout(() => setArmed(false), 3000); return; }
          try { await archiveWorkout(w.id!); toast(t('removed')); router.back(); } catch (e) { toast(String((e as Error)?.message || e)); }
        }}>
          <Text style={{ color: c.red, fontFamily: fonts.semibold, fontSize: 15 }}>{armed ? t('tap_again') : t('delete_workout')}</Text>
        </Pressable>
      ) : null}
    </DetailScreen>
  );
}
