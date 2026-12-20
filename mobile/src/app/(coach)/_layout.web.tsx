// Coach tabs in the browser preview (the iPhone uses the native tab bar in _layout.tsx).
import { Redirect } from 'expo-router';
import { WebTabs } from '../../components/WebTabs';
import { useAuth } from '../../lib/auth';
import { t } from '../../shared/strings';

export default function CoachTabsWeb() {
  const { session, me } = useAuth();
  if (!session || !me) return <Redirect href="/sign-in" />;
  if (me.role !== 'coach') return <Redirect href="/today" />;
  return <WebTabs profile="coach-profile" tabs={[{ name: 'clients', label: t('tab_clients'), icon: 'tClients' }, { name: 'workouts', label: t('tab_workouts'), icon: 'tWorkouts' }]} />;
}
