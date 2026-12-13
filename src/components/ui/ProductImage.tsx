import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/theme';

type Props = {
  imageUrl?: string | null;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  iconSize?: number;
};

export default function ProductImage({
  imageUrl,
  accessibilityLabel = 'Imazhi i produktit',
  style,
  iconSize = 36,
}: Props) {
  const theme = useTheme();
  const uri = imageUrl?.trim() || null;
  const [failedUri, setFailedUri] = useState<string | null>(null);
  const imageUri = uri && uri !== failedUri ? uri : null;

  return (
    <View style={[styles.container, { backgroundColor: theme.surfaceMuted }, style]}>
      {imageUri ? (
        <Image
          source={{ uri: imageUri }}
          accessibilityLabel={accessibilityLabel}
          contentFit="cover"
          style={StyleSheet.absoluteFill}
          onError={() => setFailedUri(imageUri)}
        />
      ) : (
        <Ionicons name="fast-food-outline" size={iconSize} color={theme.textSecondary} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
});
