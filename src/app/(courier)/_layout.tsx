import { Redirect, Stack } from 'expo-router';
import { ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '@/context/auth-context';
import { useProfile } from '@/hooks/use-profile';
import { useCompactChrome } from '@/navigation/useCompactChrome';
import { useTheme } from '@/theme';

export default function CourierLayout() {
  const theme = useTheme();
  const { stackBrandHeaderOptions } = useCompactChrome();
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
        headerShown: false,
        headerStyle: { backgroundColor: theme.background },
        headerTintColor: theme.text,
        headerTitleStyle: { color: theme.text },
        headerShadowVisible: false,
      }}
    >
      <Stack.Screen name="(panel)" />
      <Stack.Screen
        name="order/[id]"
        options={{
          ...stackBrandHeaderOptions,
          title: 'Porosia',
        }}
      />
      <Stack.Screen
        name="profile"
        options={{
          ...stackBrandHeaderOptions,
          title: 'Profili',
        }}
      />
    </Stack>
  );
}