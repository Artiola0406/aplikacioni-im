import { useCallback, useMemo } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import AppCompactHeader from '@/components/ui/AppCompactHeader';
import { spacing, useTheme } from '@/theme';

export const TAB_BAR_BODY_HEIGHT = 56;
export const TAB_BAR_ICON_SIZE = 23;
const TAB_BAR_LABEL_SIZE = 11;

export function useCompactChrome() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  const renderHeader = useCallback(() => <AppCompactHeader />, []);

  const tabBarStyle = useMemo(
    () => ({
      backgroundColor: theme.surface,
      borderTopColor: theme.border,
      height: TAB_BAR_BODY_HEIGHT + insets.bottom,
      paddingBottom: insets.bottom,
      paddingTop: spacing.xs,
    }),
    [insets.bottom, theme.border, theme.surface]
  );

  const tabScreenOptions = useMemo(
    () => ({
      headerShown: true,
      header: renderHeader,
      headerShadowVisible: false,
      tabBarStyle,
      tabBarActiveTintColor: theme.primaryStrong,
      tabBarInactiveTintColor: theme.textSecondary,
      tabBarLabelStyle: { fontSize: TAB_BAR_LABEL_SIZE, marginBottom: 0 },
      tabBarShowLabel: true,
    }),
    [renderHeader, tabBarStyle, theme.primaryStrong, theme.textSecondary]
  );

  const stackBrandHeaderOptions = useMemo(
    () => ({
      headerShown: true,
      header: renderHeader,
      headerShadowVisible: false,
    }),
    [renderHeader]
  );

  return { tabScreenOptions, stackBrandHeaderOptions, tabBarStyle, theme };
}