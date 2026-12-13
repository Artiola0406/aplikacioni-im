import { colors } from './colors';
import { radius as themeRadius, spacing as themeSpacing } from './tokens';
import { useTheme } from './useTheme';

export { colors };
export type { ThemeColor, ThemeColors, ThemeMode } from './colors';
export { fonts, shadows, typography } from './tokens';
export { useTheme };

export const radius = {
  ...themeRadius,
  md: themeRadius.medium,
  lg: themeRadius.large,
  pill: themeRadius.round,
} as const;

export const spacing = {
  ...themeSpacing,
  screen: themeSpacing.md,
} as const;

export function useAppTheme() {
  const theme = useTheme();
  return {
    ...theme,
    danger: theme.error,
    dangerSurface: theme.errorSurface,
    textMuted: theme.textSecondary,
    chip: theme.surfaceMuted,
    chipText: theme.textSecondary,
    offerSurface: theme.primarySurface,
    unavailable: theme.textSecondary,
    skeleton: theme.surfaceMuted,
    skeletonHighlight: theme.primarySurface,
  };
}
