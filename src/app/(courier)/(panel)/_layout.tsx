import { Stack } from 'expo-router';

export default function CourierPanelLayout() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ title: 'Korrieri', headerShown: true }} />
    </Stack>
  );
}