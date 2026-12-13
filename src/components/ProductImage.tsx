import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/theme';

type Props = {
  uri: string | null | undefined;
  style?: StyleProp<ViewStyle>;
  borderRadius?: number;
};

function isHttpUrl(value: string): boolean {
  const v = value.trim();
  if (!v) return false;
  try {
    const u = new URL(v);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

export default function ProductImage({ uri, style, borderRadius = 12 }: Props) {
  const theme = useTheme();
  const [failed, setFailed] = useState(false);
  const showPlaceholder = failed || !uri || !isHttpUrl(uri);

  return (
    <View
      style={[
        styles.frame,
        { borderRadius, backgroundColor: theme.surfaceMuted },
        style,
      ]}
    >
      {showPlaceholder ? (
        <Ionicons name="fast-food-outline" size={28} color={theme.textSecondary} />
      ) : (
        <Image
          source={{ uri: uri.trim() }}
          style={[StyleSheet.absoluteFill, { borderRadius }]}
          contentFit="cover"
          onError={() => setFailed(true)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    width: '100%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});