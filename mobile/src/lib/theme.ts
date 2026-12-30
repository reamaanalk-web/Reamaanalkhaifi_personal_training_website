// Brand colours, matching the web app (app/style.css). Light and dark follow the phone's setting.
import { useColorScheme } from 'react-native';

const shared = { red: '#C8102E', red2: '#A50D26', done: '#2E9E6A', missed: '#C8102E', today: '#E39B2D', upcoming: '#6B7FA6' };

export const light = { ...shared, ink: '#141414', mut: '#7A5457', bg: '#FFFFFF', page: '#FBF4F3', soft: '#F3E6E4', line: '#EBD9D7', tint: '#FBF4F3', dash: '#D3B9B6', pale: '#FCE3E6', dark: false };
export const dark = { ...shared, ink: '#F4ECEA', mut: '#C2AAA8', bg: '#1A1214', page: '#120C0E', soft: '#33262A', line: '#3A2A2E', tint: '#251A1D', dash: '#5D464B', pale: '#3B161D', dark: true };
export type Theme = typeof light;

export function useTheme(): Theme {
  return useColorScheme() === 'dark' ? dark : light;
}

// Font family names registered in the root layout
export const fonts = {
  body: 'NunitoSans_400Regular',
  medium: 'NunitoSans_500Medium',
  semibold: 'NunitoSans_600SemiBold',
  bold: 'NunitoSans_700Bold',
  heading: 'NunitoSans_800ExtraBold',
  brand: 'Montserrat_400Regular',
};

// Corner sizes, the same on every screen and in the web app (--r-box and friends in app/style.css). Use these instead of a number:
// box = cards, panels, videos, stat tiles; ctl = buttons, inputs, and boxes inside a box; tag = small labels;
// sheet = pop-ups; round = chips, calendar days, icon buttons (36), number badges (28). Cards are c.bg on c.page with no outline; inputs, chips and icon buttons have a 1 px outline. Buttons are 50 high, inputs 48.
export const radius = { box: 16, ctl: 12, tag: 8, sheet: 24, round: 999 };
