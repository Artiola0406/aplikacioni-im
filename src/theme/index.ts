import { useColorScheme } from 'react-native';

import { brand, palette, type AppPalette } from './colors';
import { radius, shadow, spacing } from './spacing';

export { brand, palette, radius, shadow, spacing };
export type { AppPalette };

export function getTheme(scheme: 'light' | 'dark' | null | undefined) {
  const mode = scheme === 'dark' ? 'dark' : 'light';
  return {
    ...palette[mode],
    scheme: mode,
    primary: brand.primary,
    accent: brand.accent,
  };
}

export type AppTheme = ReturnType<typeof getTheme>;

export function useAppTheme(): AppTheme {
  const scheme = useColorScheme();
  return getTheme(scheme);
}