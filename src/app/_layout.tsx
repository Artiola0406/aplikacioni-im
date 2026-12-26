import { Stack, type ErrorBoundaryProps } from 'expo-router';
import { useEffect } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { SesioniProvider, useSesioni } from '@/auth/sesioni';
import NjoftimToastMount from '@/components/njoftimet/NjoftimToastMount';
import PushNjoftimetMount from '@/components/PushNjoftimetMount';
import ShportaToastMount from '@/components/ShportaToast';
import { OrderStatusToastProvider } from '@/components/OrderStatusToastProvider';
import { ErrorState } from '@/components/ui';
import { NjoftimetProvider } from '@/context/njoftimet-context';
import { CartProvider, useCart } from '@/context/cart-context';
import { ProfileProvider } from '@/context/profile-context';
import { RestaurantSettingsProvider } from '@/context/restaurant-settings-context';
import { supabaseKonfiguruar } from '@/lib/supabase';
import { radius, spacing, useTheme } from '@/theme';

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

  if (loading) {
    return (
      <SafeAreaView style={[styles.loading, { backgroundColor: theme.background }]}>
        <ActivityIndicator size="large" color={theme.primary} />
        <Text style={[styles.loadingText, { color: theme.textSecondary }]}>Po verifikohet sesioni...</Text>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={[styles.loading, { backgroundColor: theme.background }]}>
        <Text style={[styles.errorText, { color: theme.error }]}>{error}</Text>
        <Pressable onPress={riprovo} style={[styles.retryButton, { backgroundColor: theme.primary }]}>
          <Text style={[styles.retryText, { color: theme.onPrimary }]}>Provo përsëri</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  if (hydrationError) {
    return (
      <SafeAreaView style={[styles.loading, { backgroundColor: theme.background }]}>
        <Text style={[styles.errorText, { color: theme.error }]}>{hydrationError}</Text>
        <Pressable onPress={retryHydration} style={[styles.retryButton, { backgroundColor: theme.primary }]}>
          <Text style={[styles.retryText, { color: theme.onPrimary }]}>Provo përsëri</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  if (!isHydrated) {
    return (
      <SafeAreaView style={[styles.loading, { backgroundColor: theme.background }]}>
        <ActivityIndicator size="large" color={theme.primary} />
        <Text style={[styles.loadingText, { color: theme.textSecondary }]}>Po ngarkohet shporta...</Text>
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
  loadingText: { marginTop: spacing.sm, fontSize: 16 },
  errorText: { fontSize: 16, textAlign: 'center', marginBottom: spacing.md },
  retryButton: { borderRadius: radius.medium, padding: spacing.sm },
  retryText: { fontWeight: '700' },
});