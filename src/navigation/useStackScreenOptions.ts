import { useMemo } from 'react';
import { Platform } from 'react-native';

import { typography, useTheme } from '@/theme';

/**
 * Opsione të unifikuara për ekranet sekondare me shigjetë kthimi.
 * Parandalon etiketat e grupit të rrugës (p.sh. "(tabs)") në titullin e kthimit.
 */
export function useStackScreenOptions() {
  const theme = useTheme();

  return useMemo(
    () => ({
      headerStyle: { backgroundColor: theme.background },
      headerTintColor: theme.text,
      headerTitleStyle: {
        color: theme.text,
        fontWeight: typography.weight.bold,
      },
      headerShadowVisible: false,
      headerBackTitleVisible: false,
      headerBackTitle: Platform.OS === 'ios' ? 'Kthehu' : undefined,
      headerBackButtonDisplayMode: 'minimal' as const,
      contentStyle: { backgroundColor: theme.background },
    }),
    [theme]
  );
}