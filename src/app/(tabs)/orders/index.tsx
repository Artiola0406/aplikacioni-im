import { router, useFocusEffect, type Href } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import GjendjaGabim from '@/components/GjendjaGabim';
import { Badge, Banner, Button, Card, EmptyState, OfflineBanner } from '@/components/ui';
import { useAuth } from '@/context/auth-context';
import { useNetworkState } from '@/hooks/use-network-state';
import { formatEuro } from '@/lib';
import {
  formatOrderCode,
  formatOrderDate,
  getFulfillmentLabel,
  getStatusBadgeTone,
  getStatusLabel,
} from '@/lib/order-status';
import { mundTeGjurmojePorosine } from '@/lib/lokacioni/porosi-lokacioni';
import { getMyOrders } from '@/lib/orders';
import { spacing, typography, useTheme } from '@/theme';
import type { OrderRow } from '@/types';

export default function MyOrdersScreen() {
  const theme = useTheme();
  const { isAuthenticated, user, loading: authLoading } = useAuth();
  const userId = user?.id;
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const focusedRef = useRef(false);
  const requestIdRef = useRef(0);
  const ordersCountRef = useRef(0);
  const ishteOfflineRef = useRef(false);
  const { isConnected } = useNetworkState();

  useEffect(() => {
    ordersCountRef.current = orders.length;
  }, [orders]);

  const loadOrders = useCallback(async (showLoading: boolean) => {
    if (!focusedRef.current || !userId) return;

    const requestId = ++requestIdRef.current;
    if (showLoading) setLoading(true);
    else setRefreshing(true);

    const result = await getMyOrders(userId);

    if (!focusedRef.current || requestId !== requestIdRef.current) return;

    if (!result.ok) {
      setError(result.error);
    } else {
      setError(null);
      setOrders(result.orders);
    }

    if (focusedRef.current && requestId === requestIdRef.current) {
      setLoading(false);
      setRefreshing(false);
    }
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      focusedRef.current = true;
      if (!isAuthenticated) {
        setOrders([]);
        setLoading(false);
        return () => {
          focusedRef.current = false;
        };
      }

      void loadOrders(ordersCountRef.current === 0);
      return () => {
        focusedRef.current = false;
        requestIdRef.current += 1;
      };
    }, [isAuthenticated, loadOrders])
  );

  useEffect(() => {
    if (!isConnected) {
      ishteOfflineRef.current = true;
      return;
    }
    if (!ishteOfflineRef.current) return;
    ishteOfflineRef.current = false;
    void loadOrders(false);
  }, [isConnected, loadOrders]);

  const openOrder = useCallback((orderId: string) => {
    router.push(`/(tabs)/orders/${orderId}` as Href);
  }, []);

  const openTracking = useCallback((orderId: string) => {
    router.push(`/(tabs)/orders/gjurmo/${orderId}` as Href);
  }, []);

  if (authLoading) {
    return (
      <View style={[styles.safeArea, { backgroundColor: theme.background }]}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={theme.primary} />
        </View>
      </View>
    );
  }

  if (!isAuthenticated) {
    return (
      <View style={[styles.safeArea, { backgroundColor: theme.background }]}>
        <View style={styles.container}>
          <Text style={[styles.title, { color: theme.text }]}>Porositë e mia</Text>
          <EmptyState
            icon="receipt-outline"
            title="Hyr për të parë porositë"
            description="Porositë e tua shfaqen këtu pasi të hysh në llogari."
            buttonText="Hyr"
            onPress={() => router.push('/login')}
          />
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <View style={styles.container}>
        <Text style={[styles.title, { color: theme.text }]}>Porositë e mia</Text>
        {loading && orders.length === 0 ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={theme.primary} />
            <Text style={{ color: theme.textSecondary }}>Po ngarkohen porositë...</Text>
          </View>
        ) : error && orders.length === 0 ? (
          <>
            <OfflineBanner />
            <GjendjaGabim message={error} onRetry={() => void loadOrders(true)} />
          </>
        ) : (
          <>
            <OfflineBanner />
            {error && isConnected ? <Banner variant="error" message={error} /> : null}
            <FlatList
              style={styles.list}
              data={orders}
              keyExtractor={item => item.id}
              refreshing={refreshing}
              onRefresh={() => void loadOrders(false)}
              ListEmptyComponent={
                <EmptyState
                  icon="receipt-outline"
                  title="Nuk ke porosi ende"
                  description="Porositë e tua do të shfaqen këtu."
                />
              }
              renderItem={({ item }) => (
                <Pressable onPress={() => openOrder(item.id)}>
                  <Card style={styles.orderCard}>
                    <View style={styles.row}>
                      <Text style={[styles.orderCode, { color: theme.text }]}>
                        {formatOrderCode(item.id)}
                      </Text>
                      <Badge
                        label={getStatusLabel(item.status, item.fulfillment_type)}
                        tone={getStatusBadgeTone(item.status)}
                      />
                    </View>
                    <Text style={[styles.meta, { color: theme.textSecondary }]}>
                      {formatOrderDate(item.created_at)}
                    </Text>
                    <Text style={[styles.meta, { color: theme.textSecondary }]}>
                      {getFulfillmentLabel(item.fulfillment_type)}
                    </Text>
                    <Text style={[styles.total, { color: theme.text }]}>
                      {formatEuro(item.total_cents)}
                    </Text>
                    {mundTeGjurmojePorosine(item) ? (
                      <Button
                        title="Gjurmo"
                        variant="secondary"
                        onPress={() => openTracking(item.id)}
                        style={styles.trackBtn}
                      />
                    ) : null}
                  </Card>
                </Pressable>
              )}
            />
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  container: { flex: 1, padding: spacing.md },
  list: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: spacing.sm },
  title: {
    fontSize: typography.size.title,
    fontWeight: '800',
    marginBottom: spacing.sm,
  },
  orderCard: { marginBottom: spacing.sm, gap: spacing.xs },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  orderCode: { fontWeight: '800', fontSize: typography.size.body },
  meta: { fontSize: typography.size.small },
  total: { marginTop: spacing.xs, fontSize: typography.size.subtitle, fontWeight: '800' },
  trackBtn: { marginTop: spacing.sm },
});