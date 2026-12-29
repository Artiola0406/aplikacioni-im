import { Stack, type ErrorBoundaryProps } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { SesioniProvider, useSesioni } from '@/auth/sesioni';
import NjoftimToastMount from '@/components/njoftimet/NjoftimToastMount';
import PushNjoftimetMount from '@/components/PushNjoftimetMount';
import ShportaToastMount from '@/components/ShportaToast';
import { OrderStatusToastProvider } from '@/components/OrderStatusToastProvider';
import { AppLogo, ErrorState, LoadingState, StateView } from '@/components/ui';
import { NjoftimetProvider } from '@/context/njoftimet-context';
import { CartProvider, useCart } from '@/context/cart-context';
import { ProfileProvider } from '@/context/profile-context';
import { RestaurantSettingsProvider } from '@/context/restaurant-settings-context';
import { supabaseKonfiguruar } from '@/lib/supabase';
import { spacing, useTheme } from '@/theme';

/** Expo Router e shfaq kur një ekran rrëzohet gjatë vizatimit. */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  const theme = useTheme();

  useEffect(() => {
    if (__DEV__) console.warn('[ErrorBoundary]', error);
  }, [error]);

  return (
    <View style={[styles.loading, { backgroundColor: theme.background }]}>
      <ErrorState
        title="Diçka shkoi keq"
        message="Ndodhi një gabim i papritur. Provo përsëri; nëse përsëritet, mbylle dhe hape aplikacionin."
        onRetry={() => void retry()}
      />
    </View>
  );
}

function RootStack() {
  const theme = useTheme();
  const { loading, error, riprovo } = useSesioni();
  const { isHydrated, hydrationError, retryHydration } = useCart();

  const hapjaDeshtoi = error ?? hydrationError;

  if (hapjaDeshtoi) {
    return (
      <SafeAreaView style={[styles.loading, { backgroundColor: theme.background }]}>
        <StateView
          illustration="gabim"
          title="Nuk mundëm ta hapim"
          description={hapjaDeshtoi}
          action={{ label: 'Provo përsëri', onPress: error ? riprovo : retryHydration }}
        />
      </SafeAreaView>
    );
  }

  if (loading || !isHydrated) {
    return (
      <SafeAreaView style={[styles.loading, { backgroundColor: theme.background }]}>
        <AppLogo />
        <LoadingState label="Po hapet Porosia…" />
      </SafeAreaView>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="artikull/[id]" />
      <Stack.Screen name="(admin)" options={{ headerShown: false }} />
      <Stack.Screen name="(courier)" options={{ headerShown: false }} />
      <Stack.Screen name="login" />
      <Stack.Screen name="register" />
      <Stack.Screen name="checkout" />
      <Stack.Screen name="zgjedh-lokacionin" options={{ presentation: 'modal' }} />
      <Stack.Screen name="njoftimet" />
    </Stack>
  );
}

export default function RootLayout() {
  const theme = useTheme();

  if (!supabaseKonfiguruar) {
    return (
      <View style={[styles.loading, { backgroundColor: theme.background }]}>
        <ErrorState
          title="Aplikacioni nuk është konfiguruar"
          message="Mungojnë të dhënat e lidhjes me serverin. Instalo versionin e fundit të aplikacionit."
        />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="auto" />
      <SesioniProvider>
        <ProfileProvider>
          <PushNjoftimetMount>
            <NjoftimetProvider>
              <RestaurantSettingsProvider>
                <CartProvider>
                  <OrderStatusToastProvider>
                    <NjoftimToastMount />
                    <RootStack />
                    <ShportaToastMount />
                  </OrderStatusToastProvider>
                </CartProvider>
              </RestaurantSettingsProvider>
            </NjoftimetProvider>
          </PushNjoftimetMount>
        </ProfileProvider>
      </SesioniProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
});