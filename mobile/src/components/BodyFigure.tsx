// The body figure for body measurements: a red line where each measurement is taken, with its latest value and the
// change since the entry before (green when it went down, orange when it went up). Tap a line or label to fill it in.
// Figure drawings: react-native-body-highlighter, MIT (see THIRD_PARTY.md).
import { View, useWindowDimensions } from 'react-native';
import { Pressable } from './motion';
import Svg, { G, Path, Text as SvgText } from 'react-native-svg';
import body from '../shared/generated/body.json';
import { BM_KEYS, fmtNum, toUnit, type BmKey, type Measurement, type Unit } from '../lib/measurements';
import { fonts, useTheme } from '../lib/theme';
import { t } from '../shared/strings';

type Lines = Record<BmKey, { y: number; x1: number; x2: number; side: 'L' | 'R' }>;
const B = body as unknown as { viewBox: [number, number, number, number]; parts: { s: string; d: string }[]; lines: Lines };

export function BodyFigure({ latest, prev, unit, onPick }: { latest: Measurement | null; prev: Measurement | null; unit: Unit; onPick: (k: BmKey) => void }) {
  const c = useTheme();
  const { width } = useWindowDimensions();
  const W = 352, H = 450, s = 440 / B.viewBox[3], fw = B.viewBox[2] * s, ox = (W - fw) / 2, oy = 4;
  const tx = (u: number) => (u - B.viewBox[0]) * s + ox, ty = (v: number) => (v - B.viewBox[1]) * s + oy;
  const skin = c.dark ? '#3A2C2F' : '#EADCDA', muscle = c.dark ? '#4A383B' : '#E2D2D0', hair = c.dark ? '#141011' : '#3A2A2C';
  const plain = new Set(['head', 'hands', 'feet', 'ankles', 'knees', 'neck']);
  // labels level with their line, pushed down so labels on one side never overlap
  const labY: Record<string, number> = {};
  (['L', 'R'] as const).forEach(sd => { let last = -999; BM_KEYS.filter(k => B.lines[k].side === sd).sort((a, b) => B.lines[a].y - B.lines[b].y).forEach(k => { const y = Math.max(ty(B.lines[k].y) - 22, last + 64); labY[k] = y; last = y; }); });
  const boxW = Math.min(width - 36 - 14, 420);
  return (
    <View accessible={false}>
      <Svg width={boxW} height={(boxW * H) / W} viewBox={`0 0 ${W} ${H}`}>
        <G transform={`translate(${ox} ${oy}) scale(${s}) translate(${-B.viewBox[0]} ${-B.viewBox[1]})`}>
          {B.parts.map((p, i) => <Path key={i} d={p.d} fill={p.s === 'hair' ? hair : plain.has(p.s) ? skin : muscle} stroke={c.bg} strokeWidth={2} />)}
        </G>
        {BM_KEYS.map(k => {
          const L = B.lines[k], X1 = tx(L.x1) - 2, X2 = tx(L.x2) + 2, Y = ty(L.y), LY = labY[k] + 22, left = L.side === 'L';
          const v = latest ? toUnit(latest[`${k}_cm`], unit) : null, p = prev ? toUnit(prev[`${k}_cm`], unit) : null;
          const d = v != null && p != null ? Math.round((v - p) * 10) / 10 : null;
          const chg = d == null ? '' : d === 0 ? '±0' : (d > 0 ? '↑ +' : '↓ −') + fmtNum(Math.abs(d));
          const x0 = left ? 8 : 280, lead = left ? `M${X1} ${Y} L${X1 - 8} ${LY} H74` : `M${X2} ${Y} L${X2 + 8} ${LY} H276`;
          return (
            <G key={k}>
              <Path d={lead} fill="none" stroke={c.mut} strokeWidth={1} strokeDasharray="3 3" opacity={0.7} />
              <Path d={`M${X1} ${Y} H${X2}`} stroke={c.red} strokeWidth={3} strokeLinecap="round" />
              <SvgText x={x0} y={labY[k] + 12} fontSize={12} fill={c.mut} fontFamily={fonts.body}>{t('bm_' + k)}</SvgText>
              <SvgText x={x0} y={labY[k] + 32} fontSize={15} fill={c.ink} fontFamily={fonts.bold}>{v != null ? `${fmtNum(v)} ${unit}` : '—'}</SvgText>
              {chg ? <SvgText x={x0} y={labY[k] + 48} fontSize={11} fill={d! > 0 ? c.today : d! < 0 ? c.done : c.mut} fontFamily={fonts.bold}>{chg}</SvgText> : null}
            </G>
          );
        })}
      </Svg>
      {/* tap areas sit on top of the drawing as ordinary buttons: one over each label, one over each line */}
      {BM_KEYS.map(k => {
        const L = B.lines[k], k2 = boxW / W, Y = ty(L.y), X1 = tx(L.x1), X2 = tx(L.x2), left = L.side === 'L';
        const v = latest ? toUnit(latest[`${k}_cm`], unit) : null;
        const label = `${t('bm_' + k)}${v != null ? `: ${fmtNum(v)} ${unit}` : ''}`;
        return [
          <Pressable key={k + 'l'} onPress={() => onPick(k)} accessibilityRole="button" accessibilityLabel={label}
            style={{ position: 'absolute', left: (left ? 0 : 272) * k2, top: (labY[k] - 4) * k2, width: 80 * k2, height: 58 * k2 }} />,
          <Pressable key={k + 'b'} onPress={() => onPick(k)} accessibilityElementsHidden importantForAccessibility="no"
            style={{ position: 'absolute', left: (X1 - 4) * k2, top: (Y - 12) * k2, width: (X2 - X1 + 8) * k2, height: 24 * k2 }} />,
        ];
      })}
    </View>
  );
}
