// Coach tabs: native iOS tab bar (SF Symbols), same three tabs and icons as the web app.
import { Redirect } from 'expo-router';
import { NativeTabs } from 'expo-router/native-tabs';
import { useAuth } from '../../lib/auth';
import { useProfileTabListeners } from '../../lib/switcher';
import { useTabPhoto } from '../../components/TabPhoto';
import { useTheme } from '../../lib/theme';
import { t } from '../../shared/strings';

export default function CoachTabs() {
  const { session, me } = useAuth();
  const c = useTheme();
  const profileTab = useProfileTabListeners();
  const photo = useTabPhoto(me?.avatar_url, c.red);
  if (!session || !me) return <Redirect href="/sign-in" />;
  if (me.role !== 'coach') return <Redirect href="/today" />;
  return (
    <>
    {photo.maker}
    <NativeTabs tintColor={c.red}>
      <NativeTabs.Trigger name="clients">
        <NativeTabs.Trigger.Icon sf={{ default: 'person.text.rectangle', selected: 'person.text.rectangle.fill' }} />
        <NativeTabs.Trigger.Label>{t('tab_clients')}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="workouts">
        <NativeTabs.Trigger.Icon sf={{ default: 'list.clipboard', selected: 'list.clipboard.fill' }} />
        <NativeTabs.Trigger.Label>{t('tab_workouts')}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="coach-profile" listeners={profileTab}>
        {photo.icon
          ? <NativeTabs.Trigger.Icon src={photo.icon} renderingMode="original" />
          : <NativeTabs.Trigger.Icon sf={{ default: 'person.crop.circle', selected: 'person.crop.circle.fill' }} />}
        <NativeTabs.Trigger.Label>{t('tab_profile')}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
    </>
  );
}
