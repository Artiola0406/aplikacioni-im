import { Stack } from 'expo-router';

export default function CourierPanelLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: '#F4F4F6' },
        headerTitleStyle: { fontWeight: '800', color: '#111827' },
        headerShadowVisible: false,
      }}
    >
      <Stack.Screen name="index" options={{ title: 'Dërgesat', headerShown: true }} />
    </Stack>
  );
}