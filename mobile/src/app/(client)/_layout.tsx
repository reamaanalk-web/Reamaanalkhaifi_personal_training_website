// Client tabs: native iOS tab bar (SF Symbols), same three tabs and icons as the web app.
import { Redirect } from 'expo-router';
import { NativeTabs } from 'expo-router/native-tabs';
import { useAuth } from '../../lib/auth';
import { useProfileTabListeners } from '../../lib/switcher';
import { useTheme } from '../../lib/theme';
import { t } from '../../shared/strings';

export default function ClientTabs() {
  const { session, me } = useAuth();
  const c = useTheme();
  const profileTab = useProfileTabListeners();
  if (!session || !me) return <Redirect href="/sign-in" />;
  if (me.role === 'coach') return <Redirect href="/clients" />;
  return (
    <NativeTabs tintColor={c.red}>
      <NativeTabs.Trigger name="today">
        <NativeTabs.Trigger.Icon sf={{ default: 'flame', selected: 'flame.fill' }} />
        <NativeTabs.Trigger.Label>{t('tab_today')}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="progress">
        <NativeTabs.Trigger.Icon sf={{ default: 'trophy', selected: 'trophy.fill' }} />
        <NativeTabs.Trigger.Label>{t('tab_progress')}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="profile" listeners={profileTab}>
        {me.avatar_url
          ? <NativeTabs.Trigger.Icon src={{ uri: me.avatar_url, width: 28, height: 28 }} renderingMode="original" />
          : <NativeTabs.Trigger.Icon sf={{ default: 'person.crop.circle', selected: 'person.crop.circle.fill' }} />}
        <NativeTabs.Trigger.Label>{t('tab_profile')}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
