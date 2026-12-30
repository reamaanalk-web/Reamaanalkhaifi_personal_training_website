// The tick at the end of a set: an empty ring (red for the next set to do), then a soft circle with a red tick.
// Same look as .ck in the web app.
import Svg, { Circle, Path } from 'react-native-svg';
import { useTheme } from '../lib/theme';

export function SetTick({ done, next, size }: { done: boolean; next: boolean; size: number }) {
  const c = useTheme();
  return (
    <Svg width={size} height={size} viewBox="0 0 42 42">
      <Circle cx={21} cy={21} r={19.5} fill={done ? c.pale : next ? c.bg : 'none'} stroke={done ? c.pale : next ? c.red : c.line} strokeWidth={next ? 2.5 : 2} />
      {done ? <Path d="M14.3 21.8l4.5 4.5 9.1-9.8" fill="none" stroke={c.red} strokeWidth={3.3} strokeLinecap="round" strokeLinejoin="round" /> : null}
    </Svg>
  );
}
