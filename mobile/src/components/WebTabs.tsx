// Bottom tab bar for the browser preview only (the iPhone uses its native tab bar). Looks like the web app's bar:
// same icons, red when selected, your photo on Profile, and double-tap Profile to switch accounts.
import { Tabs } from 'expo-router/tabs';
import { Avatar } from './ui';
import { Icon, type IconName } from './Icon';
import { useAuth } from '../lib/auth';
import { useProfileTabListeners } from '../lib/switcher';
import { fonts, useTheme } from '../lib/theme';
import { t } from '../shared/strings';

export function WebTabs({ tabs, profile }: { tabs: { name: string; label: string; icon: IconName }[]; profile: string }) {
  const c = useTheme();
  const { me } = useAuth();
  const profileTab = useProfileTabListeners();
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: c.red, tabBarInactiveTintColor: c.mut,
      tabBarStyle: { backgroundColor: c.bg, borderTopColor: c.line, height: 64, paddingTop: 6 },
      tabBarLabelStyle: { fontFamily: fonts.semibold, fontSize: 11 } }}>
      {tabs.map(x => (
        <Tabs.Screen key={x.name} name={x.name} options={{ title: x.label, tabBarIcon: ({ color }) => <Icon name={x.icon} size={24} color={String(color)} /> }} />
      ))}
      <Tabs.Screen name={profile} listeners={profileTab} options={{ title: t('tab_profile'),
        tabBarIcon: ({ color, focused }) => me?.avatar_url
          ? <Avatar name={me.full_name || ''} id={me.id} url={me.avatar_url} size={focused ? 28 : 26} />
          : <Icon name="me" size={24} color={String(color)} /> }} />
    </Tabs>
  );
}
