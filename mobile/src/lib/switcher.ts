// Account switching shared by the Profile screen, sign-in and the tab bar.
// Double-tap the Profile tab from any screen to jump to the other saved account (like Instagram).
import { useRef } from 'react';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useAuth, type SavedAccount } from './auth';
import { toast } from '../components/Toast';
import { t } from '../shared/strings';

export function useSwitcher() {
  const { accounts, switchAccount } = useAuth();
  const switchTo = async (acc: SavedAccount) => {
    try {
      const to = await switchAccount(acc.id);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace(to.role === 'coach' ? '/clients' : '/today');
      toast(t('switched_to', { name: (acc.name || '').split(' ')[0] }));
    } catch { toast(t('switch_failed')); }
  };
  const others = accounts.filter(a => !a.current);
  return { accounts, others, switchTo };
}

// Listeners for the Profile tab: two taps within 450 ms switch to the next saved account
export function useProfileTabListeners() {
  const { others, switchTo } = useSwitcher();
  const last = useRef(0);
  return {
    tabPress: () => {
      const now = Date.now();
      if (now - last.current < 450 && others.length) { last.current = 0; switchTo(others[0]); return; }
      last.current = now;
    },
  };
}
