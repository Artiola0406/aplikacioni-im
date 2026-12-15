import { Redirect, Stack } from 'expo-router';
import { ActivityIndicator, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '@/context/auth-context';
import { useProfile } from '@/hooks/use-profile';
import { useTheme } from '@/theme';

export default function AdminLayout() {
  const theme = useTheme();
  const { isAuthenticated, loading: authLoading } = useAuth();
  const { isAdmin, loading: profileLoading } = useProfile();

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

  if (!isAdmin) {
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
      <Stack.Screen name="shto-produkt" options={{ headerShown: true, title: 'Shto produkt' }} />
      <Stack.Screen name="ndrysho-produkt/[id]" options={{ headerShown: true, title: 'Ndrysho produktin' }} />
      <Stack.Screen
        name="order/[id]"
        options={{
          headerShown: true,
          title: 'Porosia',
          headerBackButtonDisplayMode: Platform.OS === 'ios' ? 'minimal' : undefined,
        }}
      />
    </Stack>
  );
}