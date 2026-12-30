// Profile for coach and client: who's signed in, saved accounts (switch / add another), and Sign out
// (with the same "Sign out?" check as the web app). Double-tapping the Profile tab also switches accounts.
import { useEffect, useState } from 'react';
import * as Haptics from 'expo-haptics';
import { ActivityIndicator, Alert, Linking, Platform, Text, View } from 'react-native';
import { Pressable } from '../components/motion';
import { PRIVACY_URL } from '../lib/links';
import { myDeletionRequest, requestDeletion } from '../lib/consults';
import { relDay, ymd } from '../shared/logic';
import { router } from 'expo-router';
import { Avatar, Button, Card, Label, Muted, Screen } from '../components/ui';
import { useAuth } from '../lib/auth';
import { useSwitcher } from '../lib/switcher';
import { pickAndSaveAvatar, removeAvatar } from '../lib/photo';
import { Icon } from '../components/Icon';
import { Bell } from '../components/Bell';
import { toast } from '../components/Toast';
import { fonts, useTheme, radius } from '../lib/theme';
import { t } from '../shared/strings';

export default function ProfileScreen() {
  const c = useTheme();
  const { me, signOut, addAccount, reloadMe } = useAuth();
  const [photoBusy, setPhotoBusy] = useState(false);
  const photo = async (fn: () => Promise<boolean | void>, msg: string) => {
    setPhotoBusy(true);
    try { if ((await fn()) !== false) { await reloadMe(); toast(msg); } }
    catch (e) { toast(String((e as Error)?.message) === 'photo_permission' ? t('change_photo') : String((e as Error)?.message || e)); }
    finally { setPhotoBusy(false); }
  };
  const { accounts, switchTo } = useSwitcher();
  const coach = me?.role === 'coach';
  const confirmOut = () => {
    const go = async () => { await signOut(); router.replace('/'); };
    if (Platform.OS === 'web') { if (window.confirm(t('out_text'))) go(); return; }
    Alert.alert(t('out_title'), t('out_text'), [{ text: t('cancel'), style: 'cancel' }, { text: t('sign_out'), style: 'destructive', onPress: go }]);
  };
  // Clients can't delete their own account: the coach creates and deletes accounts. This sends the coach a request (her bell).
  const [delReq, setDelReq] = useState<{ created_at: string } | null>(null);
  useEffect(() => { if (me && !coach) myDeletionRequest(me.id).then(setDelReq).catch(() => {}); }, [me?.id, coach]);
  const requestDelete = () => {
    const go = async () => {
      try { await requestDeletion(me!.id); setDelReq({ created_at: new Date().toISOString() }); Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); toast(t('req_sent')); }
      catch (e) { toast(String((e as Error)?.message) === 'needs_setup' ? t('err_needs_setup') : String((e as Error)?.message || e)); }
    };
    if (Platform.OS === 'web') { if (window.confirm(t('req_delete_text'))) go(); return; }
    Alert.alert(t('req_delete_title'), t('req_delete_text'), [{ text: t('cancel'), style: 'cancel' }, { text: t('req_delete_btn'), style: 'destructive', onPress: go }]);
  };
  const add = async () => { await addAccount(); router.replace('/sign-in'); };
  return (
    <Screen title={t('tab_profile')} right={coach ? <Bell /> : undefined}>
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <Pressable onPress={() => me && photo(() => pickAndSaveAvatar(me.id), t('photo_saved'))} accessibilityRole="button" accessibilityLabel={t('change_photo')} disabled={photoBusy}>
            <Avatar name={me?.full_name || me?.email || ''} id={me?.id} url={me?.avatar_url} size={64} />
            <View style={{ position: 'absolute', right: -2, bottom: -2, width: 26, height: 26, borderRadius: radius.round, backgroundColor: c.red, borderWidth: 2, borderColor: c.bg, alignItems: 'center', justifyContent: 'center' }}>
              {photoBusy ? <ActivityIndicator size="small" color="#fff" /> : <Icon name="cam" size={14} color="#fff" strokeWidth={2} />}
            </View>
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: fonts.bold, fontSize: 19, color: c.ink }}>{me?.full_name || me?.email}</Text>
            <Muted>{coach ? t('role_coach') : t('role_client')}</Muted>
            {me?.avatar_url ? <Text onPress={() => photo(removeAvatar, t('photo_removed'))} accessibilityRole="button" style={{ color: c.red, fontFamily: fonts.semibold, fontSize: 13, marginTop: 4 }}>{t('remove_photo')}</Text> : null}
          </View>
        </View>
      </Card>

      {coach || accounts.length > 1 ? (
        <>
          <Label>{t('accounts')}</Label>
          <View style={{ backgroundColor: c.bg, borderRadius: radius.box, overflow: 'hidden', marginBottom: 10 }}>
            {accounts.map((a, k) => (
              <View key={a.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderTopWidth: k ? 1 : 0, borderTopColor: c.soft }}>
                <Avatar name={a.name} id={a.id} url={a.avatar} size={36} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: fonts.semibold, color: c.ink, fontSize: 15 }} numberOfLines={1}>{a.name}</Text>
                  <Muted style={{ fontSize: 12 }}>{t(a.role === 'coach' ? 'role_coach' : 'role_client')} · {a.email}</Muted>
                </View>
                {a.current
                  ? <Text style={{ color: '#2E9E6A', fontFamily: fonts.semibold, fontSize: 13 }}>{t('acc_current')}</Text>
                  : <Pressable onPress={() => switchTo(a)} accessibilityRole="button" accessibilityLabel={`${t('acc_switch')}: ${a.name}`} style={({ pressed }) => ({ backgroundColor: pressed ? c.red2 : c.red, borderRadius: radius.ctl, paddingHorizontal: 14, paddingVertical: 8 })}>
                      <Text style={{ color: '#fff', fontFamily: fonts.semibold, fontSize: 13 }}>{t('acc_switch')}</Text>
                    </Pressable>}
              </View>
            ))}
          </View>
          <Button title={`+ ${t('add_account')}`} kind="ghost" onPress={add} />
          {accounts.length > 1 ? <Muted style={{ fontSize: 13, marginBottom: 8 }}>{t('switch_tip')}</Muted> : null}
        </>
      ) : null}

      <Button title={t('sign_out')} kind="ghost" onPress={confirmOut} />
      <Text onPress={() => Linking.openURL(PRIVACY_URL)} accessibilityRole="link" style={{ color: c.mut, fontFamily: fonts.medium, fontSize: 13, textAlign: 'center', paddingTop: 16 }}>{t('privacy_policy')}</Text>
      {coach ? null : delReq
        ? <Muted style={{ fontSize: 13, textAlign: 'center', paddingVertical: 12 }}>{t('req_pending', { d: relDay(ymd(new Date(delReq.created_at)), t) })}</Muted>
        : <Text onPress={requestDelete} accessibilityRole="button" style={{ color: c.mut, fontFamily: fonts.medium, fontSize: 13, textAlign: 'center', paddingVertical: 12 }}>{t('req_delete')}</Text>}
    </Screen>
  );
}
