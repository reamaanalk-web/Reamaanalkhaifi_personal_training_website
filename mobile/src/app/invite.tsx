// Coach: invite a client (name, email, optional WhatsApp). Then send them the login message on WhatsApp
// or with the iPhone share sheet. Opened from Clients or prefilled from a consultation request. Mirrors #/invite.
import { useState } from 'react';
import { Linking, Text, TextInput, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { router, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Button, DetailScreen, Label, Muted } from '../components/ui';
import { toast } from '../components/Toast';
import { saveInvite } from '../lib/consults';
import { waLink } from '../lib/clients';
import { WEB_APP } from '../lib/links';
import { fonts, useTheme, radius } from '../lib/theme';
import { t } from '../shared/strings';

export default function InviteClient() {
  const c = useTheme();
  const p = useLocalSearchParams<{ name?: string; email?: string; phone?: string }>();
  const [f, setF] = useState({ full_name: p.name || '', email: p.email || '', phone: p.phone || '' });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const field = { borderWidth: 1, borderColor: c.line, borderRadius: radius.ctl, backgroundColor: c.bg, paddingHorizontal: 14, height: 48, fontSize: 16, color: c.ink, fontFamily: fonts.body } as const;
  const ok = f.full_name.trim() && /\S+@\S+\.\S+/.test(f.email.trim());

  const save = async () => {
    setBusy(true);
    try {
      const data = { full_name: f.full_name.trim(), email: f.email.trim().toLowerCase(), phone: f.phone.trim() || null };
      await saveInvite(data);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setMsg(t('invite_msg', { name: data.full_name.split(' ')[0], link: WEB_APP, email: data.email }));
    } catch (e) { toast(/duplicate/i.test(String((e as Error)?.message)) ? t('err_duplicate') : String((e as Error)?.message || e)); }
    finally { setBusy(false); }
  };

  const wa = msg ? waLink(f.phone, msg) : null;
  return (
    <DetailScreen back={t('tab_clients')}>
      <Text style={{ fontFamily: fonts.heading, fontSize: 28, color: c.ink, marginTop: 6 }} accessibilityRole="header">{t('invite_client')}</Text>
      {!msg ? (
        <>
          <Muted style={{ marginTop: 4 }}>{t('invite_sub')}</Muted>
          <Label>{t('name')}</Label>
          <TextInput style={field} value={f.full_name} onChangeText={v => setF({ ...f, full_name: v })} maxLength={80} autoCapitalize="words" textContentType="name" />
          <Label>{t('email')}</Label>
          <TextInput style={field} value={f.email} onChangeText={v => setF({ ...f, email: v })} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" textContentType="emailAddress" />
          <Label>{t('phone_optional')}</Label>
          <TextInput style={field} value={f.phone} onChangeText={v => setF({ ...f, phone: v })} keyboardType="phone-pad" placeholder="+968 9…" placeholderTextColor={c.mut} textContentType="telephoneNumber" />
          <View style={{ marginTop: 8 }}><Button title={t('save_invite')} disabled={!ok} busy={busy} onPress={save} /></View>
        </>
      ) : (
        <>
          <View style={{ backgroundColor: c.bg, borderRadius: radius.box, padding: 14, marginTop: 12 }}>
            <Text style={{ fontFamily: fonts.bold, color: c.ink, fontSize: 16 }}>{t('invite_saved')}</Text>
            <Muted style={{ marginTop: 2 }}>{t('invite_next')}</Muted>
          </View>
          <Text selectable style={{ backgroundColor: c.bg, borderRadius: radius.box, padding: 14, marginTop: 12, color: c.ink, fontFamily: fonts.body, fontSize: 15, lineHeight: 21 }}>{msg}</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {wa ? <View style={{ flex: 1 }}><Button title={t('send_whatsapp')} onPress={() => Linking.openURL(wa)} /></View> : null}
            <View style={{ flex: 1 }}><Button title={t('copy_msg')} kind={wa ? 'ghost' : 'primary'} onPress={async () => { await Clipboard.setStringAsync(msg); Haptics.selectionAsync(); toast(t('copied')); }} /></View>
          </View>
          <Button title={t('done')} kind="ghost" onPress={() => router.back()} />
        </>
      )}
    </DetailScreen>
  );
}
