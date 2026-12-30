// Bell in the top corner for the coach (like Instagram): a red badge with the number of new consultation requests.
import { useCallback, useState } from 'react';
import { Text, View } from 'react-native';
import { Pressable } from './motion';
import { router, useFocusEffect } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Icon } from './Icon';
import { newRequestCount } from '../lib/consults';
import { fonts, useTheme } from '../lib/theme';
import { t } from '../shared/strings';

export function Bell() {
  const c = useTheme();
  const [n, setN] = useState(0);
  useFocusEffect(useCallback(() => { newRequestCount().then(setN).catch(() => {}); }, []));
  return (
    <Pressable onPress={() => { Haptics.selectionAsync(); router.push('/consults'); }} hitSlop={10} accessibilityRole="button"
      accessibilityLabel={n ? `${t('notifications')}: ${t('new_notes', { n })}` : t('notifications')}
      style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name="bell" size={25} color={c.ink} />
      {n ? (
        <View style={{ position: 'absolute', top: 2, right: 0, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, backgroundColor: c.red, borderWidth: 2, borderColor: c.page, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: '#fff', fontSize: 10, fontFamily: fonts.bold, lineHeight: 12 }}>{n > 9 ? '9+' : n}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}
