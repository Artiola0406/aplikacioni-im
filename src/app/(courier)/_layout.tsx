import { Redirect, Stack } from 'expo-router';
import { ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '@/context/auth-context';
import { AppLogo } from '@/components/ui';
import { useProfile } from '@/hooks/use-profile';
import { spacing, useTheme } from '@/theme';

export default function CourierLayout() {
  const theme = useTheme();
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
          headerShown: true,
          title: 'Porosia',
          headerLeft: () => <AppLogo size={34} style={{ marginLeft: spacing.md }} />,
        }}
      />
    </Stack>
  );
}