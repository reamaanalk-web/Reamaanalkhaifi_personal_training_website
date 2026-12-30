// Assessments: body measurements. Coach: /body/<client id>; client: /body/me. The figure shows where each measurement
// is taken with the latest value and change; add or edit an entry (date, seven sizes, optional private photos);
// history with who added each. Units (cm / in) are the coach's choice. Mirrors #/body in the web app.
import { useCallback, useState } from 'react';
import { Image, KeyboardAvoidingView, Modal, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import { Appear, Pressable, smooth } from '../../components/motion';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { Button, DetailScreen, Label, Loading, Muted } from '../../components/ui';
import { BodyFigure } from '../../components/BodyFigure';
import { DayPicker, type DayPickRequest } from '../../components/DayPicker';
import { Chevron } from '../../components/Icon';
import { toast } from '../../components/Toast';
import { useAuth } from '../../lib/auth';
import { loadClient, type ClientProfile } from '../../lib/clients';
import { BM_KEYS, deleteMeasurement, fmtNum, fromUnit, lengthUnit, measurements, pickProgressPhoto, progressPhotoUrls, saveMeasurement, setLengthUnit, toUnit, uploadProgressPhoto,
  type BmKey, type Measurement, type Unit } from '../../lib/measurements';
import { fonts, useTheme, radius } from '../../lib/theme';
import { parseDay, today, ymd } from '../../shared/logic';
import { t } from '../../shared/strings';

const VIEWS = ['front', 'side', 'back'] as const;
const day = (d: string) => parseDay(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

export default function BodyMeasurements() {
  const c = useTheme();
  const { me } = useAuth();
  const { id } = useLocalSearchParams<{ id: string }>();
  const coach = me?.role === 'coach', cid = coach ? String(id) : me?.id || '';
  const [cl, setCl] = useState<ClientProfile | null | undefined>(undefined);
  const [list, setList] = useState<Measurement[] | null | undefined>(undefined);
  const [unit, setUnit] = useState<Unit>('cm');
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [sheet, setSheet] = useState<{ entry: Measurement | null; focus?: BmKey } | null>(null);

  const load = useCallback(async () => {
    if (!cid) return;
    const [p, l, u] = await Promise.all([coach ? loadClient(cid) : Promise.resolve(me as ClientProfile), measurements(cid), lengthUnit()]);
    setCl(p); setList(l); setUnit(u);
    const L = l?.[0]; if (L) setUrls(await progressPhotoUrls([L.photo_front, L.photo_side, L.photo_back]));
  }, [cid, coach, me]);
  useFocusEffect(useCallback(() => { load().catch(() => setList(null)); }, [load]));

  const back = coach ? (cl?.full_name || '').split(' ')[0] || t('back') : t('tab_progress');
  if (cl === undefined || list === undefined) return <DetailScreen back={back}><Loading /></DetailScreen>;
  if (!cl) return <DetailScreen back={back}><Muted>{t('not_found')}</Muted></DetailScreen>;
  if (list === null) return <DetailScreen back={back}><Text style={{ fontFamily: fonts.heading, fontSize: 28, color: c.ink, marginTop: 6 }}>{t('body_measurements')}</Text><Muted style={{ marginTop: 10 }}>{t('err_needs_setup')}</Muted></DetailScreen>;

  const first = (cl.full_name || '').split(' ')[0];
  const latest = list[0] || null, prev = list[1] || null;
  const who = (m: Measurement) => (m.entered_by && m.entered_by === m.client_id ? first : t('by_coach'));
  const canEdit = (m: Measurement) => coach || m.entered_by === me?.id;
  const photos = latest ? VIEWS.filter(v => latest[`photo_${v}`] && urls[latest[`photo_${v}`]!]) : [];

  return (
    <View style={{ flex: 1, backgroundColor: c.page }}>
      <DetailScreen back={back}>
        <Text style={{ fontFamily: fonts.heading, fontSize: 28, color: c.ink, marginTop: 6 }} accessibilityRole="header">{t('body_measurements')}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 4, marginBottom: 10 }}>
          <Muted style={{ flex: 1, fontSize: 13 }}>{latest ? t('bm_latest', { d: day(latest.taken_on), who: who(latest) }) : t('bm_none')}</Muted>
          {coach ? (
            <View style={{ flexDirection: 'row', backgroundColor: c.soft, borderRadius: radius.ctl, padding: 4, width: 112 }} accessibilityLabel={t('bm_units')}>
              {(['cm', 'in'] as Unit[]).map(u => (
                <Pressable key={u} onPress={async () => { if (u === unit) return; Haptics.selectionAsync(); smooth(); setUnit(u); try { await setLengthUnit(u); } catch (e) { toast(String((e as Error)?.message || e)); } }}
                  accessibilityRole="button" accessibilityState={{ selected: u === unit }} style={{ flex: 1, paddingVertical: 6, borderRadius: radius.tag, alignItems: 'center', backgroundColor: u === unit ? c.bg : 'transparent' }}>
                  <Text style={{ fontFamily: fonts.bold, fontSize: 13, color: u === unit ? c.ink : c.mut }}>{u}</Text>
                </Pressable>
              ))}
            </View>
          ) : null}
        </View>
        <View style={{ backgroundColor: c.bg, borderRadius: radius.box, padding: 6, alignItems: 'center' }}>
          <BodyFigure latest={latest} prev={prev} unit={unit} onPick={k => { Haptics.selectionAsync(); setSheet({ entry: null, focus: k }); }} />
        </View>
        <Button title={`+ ${t('add_measurements')}`} onPress={() => setSheet({ entry: null })} />

        {photos.length ? (
          <>
            <Label>{t('photos_on', { d: day(latest!.taken_on) })}</Label>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {photos.map(v => (
                <View key={v} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
                  <Image source={{ uri: urls[latest![`photo_${v}`]!] }} style={{ width: '100%', aspectRatio: 3 / 4, borderRadius: radius.ctl }} />
                  <Muted style={{ fontSize: 12 }}>{t('photo_' + v)}</Muted>
                </View>
              ))}
            </View>
          </>
        ) : null}

        {list.length ? (
          <>
            <Label>{t('bm_history')}</Label>
            <View style={{ backgroundColor: c.bg, borderRadius: radius.box, overflow: 'hidden' }}>
              {list.map((m, i) => (
                <Pressable key={m.id} disabled={!canEdit(m)} onPress={() => setSheet({ entry: m })} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderTopWidth: i ? 1 : 0, borderTopColor: c.soft, backgroundColor: pressed ? c.tint : c.bg })}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontFamily: fonts.semibold, fontSize: 15, color: c.ink }}>{day(m.taken_on)}</Text>
                    <Muted style={{ fontSize: 13 }}>{BM_KEYS.filter(k => m[`${k}_cm`] != null).slice(0, 3).map(k => `${t('bm_' + k)} ${fmtNum(toUnit(m[`${k}_cm`], unit)!)}`).join(' · ')}</Muted>
                  </View>
                  <Text style={{ fontSize: 12, fontFamily: fonts.bold, color: c.mut, backgroundColor: c.soft, paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.tag, overflow: 'hidden' }}>{who(m)}</Text>
                  {canEdit(m) ? <Chevron dir="right" color={c.mut} strokeWidth={3} size={16} /> : null}
                </Pressable>
              ))}
            </View>
          </>
        ) : null}
      </DetailScreen>
      {sheet ? <EntrySheet client={cl} entry={sheet.entry} focus={sheet.focus} unit={unit} uid={me!.id} coach={coach} onClose={saved => { setSheet(null); if (saved) load().catch(() => {}); }} /> : null}
    </View>
  );
}

function EntrySheet({ client, entry, focus, unit, uid, coach, onClose }: { client: ClientProfile; entry: Measurement | null; focus?: BmKey; unit: Unit; uid: string; coach: boolean; onClose: (saved: boolean) => void }) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const e = entry;
  const [date, setDate] = useState(e?.taken_on || ymd(today()));
  const [vals, setVals] = useState<Record<BmKey, string>>(() => Object.fromEntries(BM_KEYS.map(k => [k, e ? String(toUnit(e[`${k}_cm`], unit) ?? '') : ''])) as Record<BmKey, string>);
  const [photos, setPhotos] = useState<Record<string, string | null>>({ front: e?.photo_front || null, side: e?.photo_side || null, back: e?.photo_back || null });
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [pickReq, setPickReq] = useState<DayPickRequest>(null);
  const [busy, setBusy] = useState(false);
  const [armed, setArmed] = useState(false);
  const [err, setErr] = useState('');
  useFocusEffect(useCallback(() => { progressPhotoUrls(Object.values(photos)).then(setUrls).catch(() => {}); }, []));
  const src = (p: string | null) => (!p ? null : p.startsWith('data:') ? `data:image/jpeg;base64,${p.slice(5)}` : urls[p]);
  const save = async () => {
    const row: Record<string, unknown> = { client_id: client.id, taken_on: date };
    let any = false;
    BM_KEYS.forEach(k => { const cm = fromUnit(vals[k], unit); row[`${k}_cm`] = cm; if (cm != null) any = true; });
    if (!any) { setErr(t('bm_need_one')); return; }
    setBusy(true);
    try {
      for (const v of VIEWS) { const p = photos[v]; row[`photo_${v}`] = p && p.startsWith('data:') ? await uploadProgressPhoto(client.id, p) : p; }
      if (e) row.id = e.id;
      await saveMeasurement(uid, row as never);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); toast(t('bm_saved')); onClose(true);
    } catch (x) { setErr(String((x as Error)?.message) === 'needs_setup' ? t('err_needs_setup') : String((x as Error)?.message || x)); }
    finally { setBusy(false); }
  };
  const field = { borderWidth: 1, borderColor: c.line, borderRadius: radius.ctl, backgroundColor: c.bg, paddingLeft: 14, paddingRight: 40, height: 48, fontSize: 16, color: c.ink, fontFamily: fonts.body } as const;
  return (
    <Modal transparent animationType="fade" onRequestClose={() => onClose(false)}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: 'rgba(10,6,7,.5)', justifyContent: 'flex-end' }}>
        <Appear y={500} style={{ maxHeight: '92%' }}>
        <View style={{ backgroundColor: c.bg, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, flexShrink: 1 }}>
          <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 16 }} keyboardShouldPersistTaps="handled">
            <Text style={{ fontFamily: fonts.heading, fontSize: 22, color: c.ink }}>{t(e ? 'edit_measurements' : 'add_measurements')}</Text>
            <Label>{t('bm_date')}</Label>
            <Pressable onPress={() => setPickReq({ title: t('bm_date'), text: client.full_name || '', current: date, past: true, ok: t('save'), resolve: d => { if (d) setDate(d); } })}
              style={{ ...field, paddingRight: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }} accessibilityRole="button">
              <Text style={{ fontFamily: fonts.medium, fontSize: 16, color: c.ink }}>{day(date)}</Text>
              <Chevron dir="down" color={c.mut} />
            </Pressable>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 12 }}>
              {BM_KEYS.map(k => (
                <View key={k} style={{ width: '47%', flexGrow: 1 }}>
                  <Text style={{ fontSize: 13, fontFamily: fonts.semibold, color: c.mut, marginBottom: 4 }}>{t('bm_' + k)}</Text>
                  <View>
                    <TextInput autoFocus={focus === k} style={field} value={vals[k]} keyboardType="decimal-pad" placeholder="—" placeholderTextColor={c.mut}
                      onChangeText={v => setVals(s => ({ ...s, [k]: v }))} accessibilityLabel={`${t('bm_' + k)} (${unit})`} />
                    <Text style={{ position: 'absolute', right: 12, top: 14, color: c.mut, fontSize: 13, fontFamily: fonts.medium }}>{unit}</Text>
                  </View>
                </View>
              ))}
            </View>
            <Label>{t('bm_photos')}</Label>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {VIEWS.map(v => (
                <Pressable key={v} onPress={async () => { const p = await pickProgressPhoto().catch(() => null); if (p) setPhotos(s => ({ ...s, [v]: p })); }} accessibilityRole="button" accessibilityLabel={`${t('photo_add')}: ${t('photo_' + v)}`}
                  style={{ flex: 1, alignItems: 'center', gap: 4 }}>
                  <View style={{ width: '100%', aspectRatio: 3 / 4, borderRadius: radius.ctl, borderWidth: 1, borderStyle: src(photos[v]) ? 'solid' : 'dashed', borderColor: c.line, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
                    {src(photos[v]) ? <Image source={{ uri: src(photos[v])! }} style={{ width: '100%', height: '100%' }} /> : <Text style={{ color: c.mut, fontSize: 22 }}>＋</Text>}
                  </View>
                  <Muted style={{ fontSize: 12 }}>{t('photo_' + v)}</Muted>
                </Pressable>
              ))}
            </View>
            <Muted style={{ fontSize: 12, marginTop: 6 }}>{t('bm_photos_private')}</Muted>
            {err ? <Text style={{ color: c.red, fontFamily: fonts.semibold, marginTop: 10 }}>{err}</Text> : null}
            <Button title={t('save')} busy={busy} onPress={save} />
            <Button title={t('cancel')} kind="ghost" onPress={() => onClose(false)} />
            {e && (coach || e.entered_by === uid) ? (
              <Pressable accessibilityRole="button" style={{ paddingVertical: 14, alignItems: 'center' }} onPress={async () => {
                if (!armed) { setArmed(true); Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning); setTimeout(() => setArmed(false), 3000); return; }
                try { await deleteMeasurement(e.id); toast(t('bm_deleted')); onClose(true); } catch (x) { setErr(String((x as Error)?.message || x)); }
              }}>
                <Text style={{ color: c.red, fontFamily: fonts.semibold }}>{armed ? t('tap_again') : t('bm_delete')}</Text>
              </Pressable>
            ) : null}
          </ScrollView>
        </View>
        </Appear>
      </KeyboardAvoidingView>
      <DayPicker req={pickReq} onClose={() => setPickReq(null)} />
    </Modal>
  );
}
