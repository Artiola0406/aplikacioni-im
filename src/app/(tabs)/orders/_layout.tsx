import { Stack } from 'expo-router';
import { Platform } from 'react-native';

import { useTheme } from '@/theme';

export default function OrdersLayout() {
  const theme = useTheme();

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: theme.background },
        headerTintColor: theme.text,
        headerShadowVisible: false,
        contentStyle: { backgroundColor: theme.background },
      }}
    >
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen
        name="[id]"
        options={{
          title: 'Detajet e porosisë',
          headerBackTitle: Platform.OS === 'ios' ? 'Porositë' : undefined,
          headerBackButtonDisplayMode: Platform.OS === 'ios' ? 'minimal' : undefined,
        }}
      />
      <Stack.Screen
        name="gjurmo/[id]"
        options={{
          title: 'Gjurmo porosinë',
          headerBackTitle: Platform.OS === 'ios' ? 'Kthehu' : undefined,
          headerBackButtonDisplayMode: Platform.OS === 'ios' ? 'minimal' : undefined,
        }}
      />
    </Stack>
  );
}