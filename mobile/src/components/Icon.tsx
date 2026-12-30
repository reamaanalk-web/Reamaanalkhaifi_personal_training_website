// The web app's own icons (synced from app/app.js), drawn with react-native-svg so both apps match.
import { SvgXml } from 'react-native-svg';
import icons from '../shared/generated/icons.json';

export type IconName = keyof typeof icons.ui;
export type GearName = keyof typeof icons.gear;

const svg = (body: string, color: string, sw: number, fill = 'none') =>
  `<svg viewBox="0 0 24 24" fill="${fill}" stroke="${color}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`;

export function Icon({ name, size = 20, color = '#141414', strokeWidth = 1.8, filled }: { name: IconName; size?: number; color?: string; strokeWidth?: number; filled?: boolean }) {
  return <SvgXml xml={svg(icons.ui[name], color, strokeWidth, filled ? color : 'none')} width={size} height={size} accessibilityElementsHidden importantForAccessibility="no" />;
}

export function GearIcon({ name, size = 16, color = '#141414' }: { name: GearName; size?: number; color?: string }) {
  return <SvgXml xml={svg(icons.gear[name], color, 1.7)} width={size} height={size} accessibilityElementsHidden importantForAccessibility="no" />;
}

// Drawn chevron (text arrows like ⌄ sit too low on iPhone). dir: which way it points.
const CHEV = { down: 'M6 9l6 6 6-6', up: 'M6 15l6-6 6 6', right: 'M9 6l6 6-6 6', left: 'M15 6l-6 6 6 6' };
export function Chevron({ dir = 'down', size = 18, color = '#7A5457', strokeWidth = 2.2 }: { dir?: keyof typeof CHEV; size?: number; color?: string; strokeWidth?: number }) {
  return <SvgXml xml={svg(`<path d="${CHEV[dir]}"/>`, color, strokeWidth)} width={size} height={size} accessibilityElementsHidden importantForAccessibility="no" />;
}
