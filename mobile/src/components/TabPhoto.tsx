// iOS draws tab bar icons from a plain image, so a round photo with a red ring can't be styled there.
// This draws two versions once, hidden behind the tab screens: a plain round photo (other tabs) and the same
// photo with a red ring (when you're on Profile). Saved at 3× so it stays sharp; redrawn when the photo changes.
import { useEffect, useRef, useState } from 'react';
import { Image, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';

const SIZE = 30;          // points: size of the tab icon
const SCALE = 3;          // pixels per point on iPhone
const BIG = SIZE * SCALE; // drawn at full pixel size so nothing gets stretched
const RING = 2 * SCALE;   // red ring width (2 points)

type Src = { uri: string; width: number; height: number; scale: number };

export function useTabPhoto(url: string | null | undefined, ring: string) {
  const [plain, setPlain] = useState<string | null>(null);
  const [ringed, setRinged] = useState<string | null>(null);
  const plainRef = useRef<any>(null), ringRef = useRef<any>(null);   // the native views to capture
  const loaded = useRef(0);
  useEffect(() => { setPlain(null); setRinged(null); loaded.current = 0; }, [url, ring]);

  const shoot = () => setTimeout(() => {
    const opts = { format: 'png' as const, quality: 1, result: 'tmpfile' as const, width: BIG, height: BIG };
    captureRef(plainRef, opts).then(setPlain).catch(() => setPlain(null));
    captureRef(ringRef, opts).then(setRinged).catch(() => setRinged(null));
  }, 80);
  const onLoad = () => { loaded.current += 1; if (loaded.current === 2) shoot(); };

  const face = (r: number) => (
    <View ref={r ? ringRef : plainRef} collapsable={false} style={{ width: BIG, height: BIG, borderRadius: BIG / 2, overflow: 'hidden', backgroundColor: 'transparent' }}>
      <Image source={{ uri: url! }} onLoad={onLoad} style={{ width: BIG, height: BIG, borderRadius: BIG / 2 }} />
      {r ? <View style={{ position: 'absolute', inset: 0, borderRadius: BIG / 2, borderWidth: r, borderColor: ring }} /> : null}
    </View>
  );
  const maker = url ? (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, flexDirection: 'row' }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {face(0)}{face(RING)}
    </View>
  ) : null;
  const src = (u: string): Src => ({ uri: u, width: SIZE, height: SIZE, scale: SCALE });
  return { icon: plain && ringed ? { default: src(plain), selected: src(ringed) } : null, maker };
}
