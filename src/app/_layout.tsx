import { Stack } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { SesioniProvider, useSesioni } from '@/auth/sesioni';
import NjoftimToastMount from '@/components/njoftimet/NjoftimToastMount';
import PushNjoftimetMount from '@/components/PushNjoftimetMount';
import { OrderStatusToastProvider } from '@/components/OrderStatusToastProvider';
import { NjoftimetProvider } from '@/context/njoftimet-context';
import { CartProvider, useCart } from '@/context/cart-context';
import { ProfileProvider } from '@/context/profile-context';
import { RestaurantSettingsProvider } from '@/context/restaurant-settings-context';
import { radius, spacing, useTheme } from '@/theme';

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
      <Stack.Screen name="restaurant/[id]" />
      <Stack.Screen name="meny-supabase" />
      <Stack.Screen name="artikull/[id]" />
      <Stack.Screen name="order/[id]" />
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