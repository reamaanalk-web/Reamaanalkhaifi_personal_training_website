// Client tabs in the browser preview (the iPhone uses the native tab bar in _layout.tsx).
import { Redirect } from 'expo-router';
import { WebTabs } from '../../components/WebTabs';
import { useAuth } from '../../lib/auth';
import { t } from '../../shared/strings';

export default function ClientTabsWeb() {
  const { session, me } = useAuth();
  if (!session || !me) return <Redirect href="/sign-in" />;
  if (me.role === 'coach') return <Redirect href="/clients" />;
  return <WebTabs profile="profile" tabs={[{ name: 'today', label: t('tab_today'), icon: 'tToday' }, { name: 'progress', label: t('tab_progress'), icon: 'tProgress' }]} />;
}
