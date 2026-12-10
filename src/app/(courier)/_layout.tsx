import { Redirect, Stack } from 'expo-router';
import { ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '@/context/auth-context';
import { useProfile } from '@/hooks/use-profile';

export default function CourierLayout() {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const { isCourier, loading: profileLoading } = useProfile();

  if (authLoading || profileLoading) {
    return (
      <SafeAreaView style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#EE6C3A" />
      </SafeAreaView>
    );
  }

  if (!isAuthenticated) {
    return <Redirect href="/login" />;
  }

  if (!isCourier) {
    return <Redirect href="/(tabs)/home" />;
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(panel)" />
      <Stack.Screen name="order/[id]" options={{ headerShown: true, title: 'Porosia' }} />
    </Stack>
  );
}