// iOS draws tab bar icons from a plain image, so a round photo with a red ring can't be styled there.
// This draws it once, hidden behind the tab screens (photo in a circle + red border), saves it as a small PNG, and hands back
// the file for the Profile tab icon. Redrawn when the photo changes.
import { useEffect, useRef, useState } from 'react';
import { Image, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';

const SIZE = 30;     // points, the size of the tab icon
const RING = 2;      // red border width

export function useTabPhoto(url: string | null | undefined, ring: string) {
  const [uri, setUri] = useState<string | null>(null);
  const ref = useRef<any>(null);   // the native view to capture
  useEffect(() => { setUri(null); }, [url, ring]);
  const maker = url ? (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View ref={ref} collapsable={false} style={{ width: SIZE, height: SIZE, borderRadius: SIZE / 2, borderWidth: RING, borderColor: ring, overflow: 'hidden', backgroundColor: 'transparent' }}>
        <Image source={{ uri: url }} style={{ width: '100%', height: '100%', borderRadius: SIZE / 2 }}
          onLoad={() => setTimeout(() => {
            captureRef(ref, { format: 'png', quality: 1, result: 'tmpfile' }).then(setUri).catch(() => setUri(null));
          }, 50)} />
      </View>
    </View>
  ) : null;
  return { icon: uri ? { uri, width: SIZE, height: SIZE } : null, maker };
}
