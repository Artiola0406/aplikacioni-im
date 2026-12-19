import { Ionicons } from '@expo/vector-icons';
import { Image, type ImageSource } from 'expo-image';
import { memo, useMemo, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  type ImageSourcePropType,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { radius, typography, useTheme } from '@/theme';

export type ProductImageVariant = 'karte' | 'miniature';

const MINIATURE_WIDTH = 72;

type Props = {
  /** Burim i zgjidhur (lokal ose { uri }) — preferohet mbi imageUrl të pastër. */
  source?: ImageSourcePropType | null;
  imageUrl?: string | null;
  variant?: ProductImageVariant;
  emriProduktit?: string;
  recyclingKey?: string;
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

function burimNgaImageUrl(imageUrl?: string | null): ImageSourcePropType | null {
  const uri = imageUrl?.trim();
  if (!uri) return null;
  if (uri.startsWith('http://') || uri.startsWith('https://')) {
    return { uri };
  }
  return null;
}

function ProductImageInner({
  source,
  imageUrl,
  variant = 'karte',
  emriProduktit,
  recyclingKey,
  accessibilityLabel = 'Imazhi i produktit',
  style,
  iconSize = 36,
}: Props) {
  const theme = useTheme();
  const resolvedSource = source ?? burimNgaImageUrl(imageUrl);
  const sourceKey =
    typeof resolvedSource === 'number'
      ? `local-${resolvedSource}`
      : resolvedSource && typeof resolvedSource === 'object' && 'uri' in resolvedSource
        ? resolvedSource.uri
        : null;

  const isLocalSource = typeof resolvedSource === 'number';
  const [failedKey, setFailedKey] = useState<string | null>(null);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const showImage = Boolean(resolvedSource && sourceKey && sourceKey !== failedKey);
  const imageReady = showImage && (isLocalSource || loadedKey === sourceKey);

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
  const showPlaceholder = !imageReady;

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
      ) : null}
      {showImage && resolvedSource ? (
        <Image
          key={sourceKey ?? 'img'}
          recyclingKey={recyclingKey ?? sourceKey ?? undefined}
          source={resolvedSource as ImageSource}
          accessibilityLabel={accessibilityLabel}
          contentFit="cover"
          contentPosition="center"
          cachePolicy="memory-disk"
          transition={175}
          style={[StyleSheet.absoluteFill, !imageReady ? styles.hiddenWhileLoading : null]}
          onLoad={() => {
            if (sourceKey) setLoadedKey(sourceKey);
          }}
          onError={() => {
            if (sourceKey) setFailedKey(sourceKey);
          }}
        />
      ) : null}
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
  hiddenWhileLoading: {
    opacity: 0,
  },
});

export default memo(ProductImageInner);