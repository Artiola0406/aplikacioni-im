import { Stack } from 'expo-router';

import { useCompactChrome } from '@/navigation/useCompactChrome';
import { useTheme } from '@/theme';

export default function CourierPanelLayout() {
  const theme = useTheme();
  const { stackBrandHeaderOptions } = useCompactChrome();

  return (
    <Stack
      screenOptions={{
        ...stackBrandHeaderOptions,
        headerStyle: { backgroundColor: theme.background },
        headerTintColor: theme.text,
      }}
    >
      <Stack.Screen name="index" options={{ title: 'Dërgesat', headerShown: true }} />
    </Stack>
  );
}