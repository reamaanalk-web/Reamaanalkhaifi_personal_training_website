// The tick at the end of a set: a dashed circle until it is done, then a soft circle with a red tick.
// Same look as .ck in the web app.
import Svg, { Circle, Path } from 'react-native-svg';
import { useTheme } from '../lib/theme';

export function SetTick({ done, size }: { done: boolean; size: number }) {
  const c = useTheme();
  return (
    <Svg width={size} height={size} viewBox="0 0 42 42">
      {done
        ? <Circle cx={21} cy={21} r={20} fill={c.pale} stroke={c.red} strokeWidth={2} />
        : <Circle cx={21} cy={21} r={20} fill="none" stroke={c.dash} strokeWidth={2} strokeDasharray={[4.2, 2.78]} />}
      {done ? <Path d="M14.3 21.8l4.5 4.5 9.1-9.8" fill="none" stroke={c.red} strokeWidth={3.3} strokeLinecap="round" strokeLinejoin="round" /> : null}
    </Svg>
  );
}
