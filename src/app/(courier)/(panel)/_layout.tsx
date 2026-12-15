import { Stack } from 'expo-router';

import AppHeaderTitle from '@/components/ui/AppHeaderTitle';
import { useTheme } from '@/theme';

export default function CourierPanelLayout() {
  const theme = useTheme();

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: theme.background },
        headerTintColor: theme.text,
        headerTitleStyle: { fontWeight: '800', color: theme.text },
        headerTitle: () => <AppHeaderTitle logoSize={38} />,
        headerTitleAlign: 'left',
        headerShadowVisible: false,
      }}
    >
      <Stack.Screen name="index" options={{ title: 'Dërgesat', headerShown: true }} />
    </Stack>
  );
}