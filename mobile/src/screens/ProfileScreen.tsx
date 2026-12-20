// Profile for coach and client: who's signed in, and Sign out (with the same "Sign out?" check as the web app).
import { Alert, Platform, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Avatar, Button, Card, Muted, Screen } from '../components/ui';
import { useAuth } from '../lib/auth';
import { fonts, useTheme } from '../lib/theme';
import { t } from '../shared/strings';

export default function ProfileScreen() {
  const c = useTheme();
  const { me, signOut } = useAuth();
  const confirmOut = () => {
    const go = async () => { await signOut(); router.replace('/sign-in'); };
    if (Platform.OS === 'web') { if (window.confirm(t('out_text'))) go(); return; }
    Alert.alert(t('out_title'), t('out_text'), [{ text: t('cancel'), style: 'cancel' }, { text: t('sign_out'), style: 'destructive', onPress: go }]);
  };
  return (
    <Screen title={t('tab_profile')}>
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <Avatar name={me?.full_name || me?.email || ''} size={56} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: fonts.bold, fontSize: 19, color: c.ink }}>{me?.full_name || me?.email}</Text>
            <Muted>{me?.role === 'coach' ? t('role_coach') : t('role_client')}</Muted>
          </View>
        </View>
      </Card>
      <Button title={t('sign_out')} kind="ghost" onPress={confirmOut} />
    </Screen>
  );
}
