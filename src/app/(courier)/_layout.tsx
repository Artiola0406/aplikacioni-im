import { Redirect, Stack } from 'expo-router';
import { ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '@/context/auth-context';
import { useProfile } from '@/hooks/use-profile';
import { useStackScreenOptions } from '@/navigation/useStackScreenOptions';
import { useTheme } from '@/theme';

export default function CourierLayout() {
  const theme = useTheme();
  const stackScreenOptions = useStackScreenOptions();
  const { isAuthenticated, loading: authLoading } = useAuth();
  const { isCourier, loading: profileLoading } = useProfile();

  if (authLoading || profileLoading) {
    return (
      <SafeAreaView style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={theme.primary} />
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
    <Stack
      screenOptions={{
        ...stackScreenOptions,
        headerShown: false,
      }}
    >
      <Stack.Screen name="(panel)" />
      <Stack.Screen
        name="order/[id]"
        options={{
          headerShown: true,
          title: 'Porosia',
        }}
      />
      <Stack.Screen
        name="profile"
        options={{
          headerShown: true,
          title: 'Profili',
        }}
      />
    </Stack>
  );
}