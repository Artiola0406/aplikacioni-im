import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, type StyleProp, type ViewStyle } from 'react-native';

import { radius, useTheme } from '@/theme';

const PULSE_MS = 700;

type Props = {
  style?: StyleProp<ViewStyle>;
};

/** Vendmbajtës gjatë ngarkimit; pulsimi fiket kur sistemi kërkon më pak lëvizje. */
export default function Skeleton({ style }: Props) {
  const theme = useTheme();
  const [opacity] = useState(() => new Animated.Value(1));

  useEffect(() => {
    let aktiv = true;
    let animation: Animated.CompositeAnimation | null = null;

    void AccessibilityInfo.isReduceMotionEnabled().then(reduce => {
      if (!aktiv || reduce) return;
      animation = Animated.loop(
        Animated.sequence([
          Animated.timing(opacity, { toValue: 0.5, duration: PULSE_MS, useNativeDriver: true }),
          Animated.timing(opacity, { toValue: 1, duration: PULSE_MS, useNativeDriver: true }),
        ])
      );
      animation.start();
    });

    return () => {
      aktiv = false;
      animation?.stop();
    };
  }, [opacity]);

  return (
    <Animated.View
      style={[{ backgroundColor: theme.surfaceMuted, borderRadius: radius.small, opacity }, style]}
    />
  );
}
