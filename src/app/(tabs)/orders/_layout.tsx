import { Stack } from 'expo-router';

import { useStackScreenOptions } from '@/navigation/useStackScreenOptions';

export default function OrdersLayout() {
  const stackScreenOptions = useStackScreenOptions();

  return (
    <Stack screenOptions={stackScreenOptions}>
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen
        name="[id]"
        options={{
          title: 'Detajet e porosisë',
          headerShown: true,
        }}
      />
      <Stack.Screen
        name="gjurmo/[id]"
        options={{
          title: 'Gjurmo porosinë',
          headerShown: true,
        }}
      />
    </Stack>
  );
}