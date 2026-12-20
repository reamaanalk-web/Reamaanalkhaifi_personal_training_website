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
