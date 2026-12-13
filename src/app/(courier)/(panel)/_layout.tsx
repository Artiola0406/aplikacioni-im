import { Stack } from 'expo-router';

import { AppLogo } from '@/components/ui';
import { spacing, useTheme } from '@/theme';

export default function CourierPanelLayout() {
  const theme = useTheme();

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: theme.background },
        headerTintColor: theme.text,
        headerTitleStyle: { fontWeight: '800', color: theme.text },
        headerLeft: () => <AppLogo size={34} style={{ marginLeft: spacing.md }} />,
        headerShadowVisible: false,
      }}
    >
      <Stack.Screen name="index" options={{ title: 'Dërgesat', headerShown: true }} />
    </Stack>
  );
}