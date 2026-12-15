import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useMemo, useState } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { radius, typography, useTheme } from '@/theme';

export type ProductImageVariant = 'karte' | 'miniature';

const MINIATURE_WIDTH = 72;

type Props = {
  imageUrl?: string | null;
  variant?: ProductImageVariant;
  emriProduktit?: string;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  iconSize?: number;
};

function inicialetEmrit(emri: string): string {
  const fjale = emri.trim().split(/\s+/).filter(Boolean);
  if (fjale.length === 0) return '';
  if (fjale.length === 1) {
    return fjale[0].slice(0, 2).toLocaleUpperCase('sq');
  }
  const a = fjale[0]?.[0] ?? '';
  const b = fjale[1]?.[0] ?? '';
  return `${a}${b}`.toLocaleUpperCase('sq');
}

export default function ProductImage({
  imageUrl,
  variant = 'karte',
  emriProduktit,
  accessibilityLabel = 'Imazhi i produktit',
  style,
  iconSize = 36,
}: Props) {
  const theme = useTheme();
  const uri = imageUrl?.trim() || null;
  const [failedForUri, setFailedForUri] = useState<string | null>(null);
  const imageFailed = Boolean(uri && failedForUri === uri);
  const imageUri = uri && !imageFailed ? uri : null;

  const variantFrame = useMemo((): ViewStyle => {
    if (variant === 'miniature') {
      return {
        width: MINIATURE_WIDTH,
        aspectRatio: 1,
        borderRadius: radius.medium,
      };
    }
    return {
      width: '100%',
      aspectRatio: 4 / 3,
      borderRadius: radius.medium,
    };
  }, [variant]);

  const placeholderLetters = emriProduktit ? inicialetEmrit(emriProduktit) : '';
  const showPlaceholder = !imageUri;

  return (
    <View
      style={[
        styles.container,
        variantFrame,
        { backgroundColor: theme.surfaceMuted },
        style,
      ]}
    >
      {showPlaceholder ? (
        placeholderLetters ? (
          <Text
            style={[styles.initials, { color: theme.textSecondary }]}
            accessibilityLabel={accessibilityLabel}
          >
            {placeholderLetters}
          </Text>
        ) : (
          <Ionicons name="fast-food-outline" size={iconSize} color={theme.textSecondary} />
        )
      ) : (
        <Image
          key={imageUri}
          source={{ uri: imageUri }}
          accessibilityLabel={accessibilityLabel}
          contentFit="cover"
          contentPosition="center"
          transition={200}
          style={StyleSheet.absoluteFill}
          onError={() => {
            if (uri) setFailedForUri(uri);
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    fontSize: typography.size.subtitle,
    fontWeight: typography.weight.bold,
  },
});