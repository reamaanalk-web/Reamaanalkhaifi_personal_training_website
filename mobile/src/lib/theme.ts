// Brand colours, matching the web app (app/style.css). Light and dark follow the phone's setting.
import { useColorScheme } from 'react-native';

const shared = { red: '#C8102E', red2: '#A50D26', done: '#2E9E6A', missed: '#C8102E', today: '#E39B2D', upcoming: '#6B7FA6' };

export const light = { ...shared, ink: '#141414', mut: '#7A5457', bg: '#FFFFFF', page: '#FBF4F3', soft: '#F3E6E4', line: '#EBD9D7', tint: '#FBF4F3', dark: false };
export const dark = { ...shared, ink: '#F4ECEA', mut: '#C2AAA8', bg: '#1A1214', page: '#120C0E', soft: '#33262A', line: '#3A2A2E', tint: '#251A1D', dark: true };
export type Theme = typeof light;

export function useTheme(): Theme {
  return useColorScheme() === 'dark' ? dark : light;
}

// Font family names registered in the root layout
export const fonts = {
  body: 'DMSans_400Regular',
  medium: 'DMSans_500Medium',
  semibold: 'DMSans_600SemiBold',
  bold: 'DMSans_700Bold',
  heading: 'PlayfairDisplay_700Bold',
  brand: 'Montserrat_400Regular',
};
