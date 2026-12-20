// Heaviest weight per workout over time, drawn the same way as the web app (steps, soft fill, dot on the latest).
import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Line, Path, Text as SvgText } from 'react-native-svg';
import { parseDay } from '../shared/logic';
import { fonts, useTheme } from '../lib/theme';
import { t } from '../shared/strings';

export function WeightChart({ points }: { points: { d: string; w: number }[] }) {
  const c = useTheme();
  const [W, setW] = useState(0);
  const H = 150, L = 40, R = 14, T = 16, B = 26;
  const s = points;
  const draw = W > 0 && s.length > 0;
  let lo = 0, hi = 1, step = 1, path = '', ticks: number[] = [];
  const x = (k: number) => (s.length === 1 ? (L + W - R) / 2 : L + (k * (W - L - R)) / (s.length - 1));
  let y = (v: number) => v;
  if (draw) {
    const ws = s.map(p => p.w); lo = Math.min(...ws); hi = Math.max(...ws);
    if (hi === lo) { lo = Math.max(0, lo - 2); hi = hi + 2; }
    step = Math.max(1, Math.ceil((hi - lo) / 3)); lo = Math.floor(lo / step) * step; hi = lo + step * 3;
    y = (v: number) => H - B - ((v - lo) / (hi - lo)) * (H - B - T);
    path = s.map((p, k) => (k ? `H${x(k)}V${y(p.w)}` : `M${x(0)} ${y(p.w)}`)).join('');
    ticks = [0, 1, 2, 3].map(k => lo + k * step);
  }
  const fmt = (d: string) => parseDay(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  return (
    <View onLayout={e => setW(e.nativeEvent.layout.width)} accessibilityLabel={t('chart_label')} accessible style={{ height: H }}>
      {draw ? (
        <Svg width={W} height={H}>
          {ticks.map(v => [
            <Line key={'l' + v} x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke={c.line} />,
            <SvgText key={'t' + v} x={L - 6} y={y(v) + 4} textAnchor="end" fontSize={11} fill={c.mut} fontFamily={fonts.body}>{String(v)}</SvgText>,
          ])}
          <Path d={`${path}V${H - B}H${x(0)}Z`} fill={c.red} opacity={0.12} />
          <Path d={path} fill="none" stroke={c.red} strokeWidth={2.5} strokeLinejoin="round" />
          <Circle cx={x(s.length - 1)} cy={y(s[s.length - 1].w)} r={4.5} fill={c.red} />
          <SvgText x={L} y={H - 6} fontSize={11} fill={c.mut} fontFamily={fonts.body}>{fmt(s[0].d)}</SvgText>
          <SvgText x={W - R} y={H - 6} textAnchor="end" fontSize={11} fill={c.mut} fontFamily={fonts.body}>{fmt(s[s.length - 1].d)}</SvgText>
        </Svg>
      ) : null}
    </View>
  );
}
