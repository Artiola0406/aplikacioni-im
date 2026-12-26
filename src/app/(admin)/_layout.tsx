import { Redirect, Stack } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LoadingState } from '@/components/ui';
import { useAuth } from '@/context/auth-context';
import { useProfile } from '@/hooks/use-profile';
import { useStackScreenOptions } from '@/navigation/useStackScreenOptions';
import { useTheme } from '@/theme';

export default function AdminLayout() {
  const theme = useTheme();
  const stackScreenOptions = useStackScreenOptions();
  const { isAuthenticated, loading: authLoading } = useAuth();
  const { isAdmin, loading: profileLoading } = useProfile();

  if (authLoading || profileLoading) {
    return (
      <SafeAreaView style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: theme.background }}>
        <LoadingState label="Po ngarkohet…" />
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
        ...stackScreenOptions,
        headerShown: false,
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
        }}
      />
    </Stack>
  );
}