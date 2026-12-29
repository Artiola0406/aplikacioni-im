import { router, useFocusEffect, type Href } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, SectionList, StyleSheet, Text, View } from 'react-native';

import {
  Badge,
  Banner,
  Button,
  Card,
  LoadingState,
  ProgressSteps,
  Skeleton,
  StateView,
} from '@/components/ui';
import { useAuth } from '@/context/auth-context';
import { useNetworkState } from '@/hooks/use-network-state';
import { formatEuro } from '@/lib';
import {
  formatOrderCode,
  formatOrderDate,
  getFulfillmentLabel,
  getStatusBadgeTone,
  getStatusLabel,
  getStatusSteps,
  isActiveStatus,
} from '@/lib/order-status';
import { mundTeGjurmojePorosine } from '@/lib/lokacioni/porosi-lokacioni';
import { getMyOrders, ORDERS_PAGE_SIZE } from '@/lib/orders';
import { radius, spacing, typography, useTheme } from '@/theme';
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
  const limitRef = useRef(ORDERS_PAGE_SIZE);
  const [hasMore, setHasMore] = useState(false);
  const { isConnected, refresh: refreshNetwork } = useNetworkState();

  useEffect(() => {
    ordersCountRef.current = orders.length;
  }, [orders]);

  const loadOrders = useCallback(async (showLoading: boolean) => {
    if (!focusedRef.current || !userId) return;

    const requestId = ++requestIdRef.current;
    if (showLoading) setLoading(true);
    else setRefreshing(true);

    const result = await getMyOrders(userId, limitRef.current);

    if (!focusedRef.current || requestId !== requestIdRef.current) return;

    if (!result.ok) {
      setError(result.error);
    } else {
      setError(null);
      setOrders(result.orders);
      setHasMore(result.hasMore);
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

  const showMore = () => {
    limitRef.current += ORDERS_PAGE_SIZE;
    void loadOrders(false);
  };

  const openOrder = useCallback((orderId: string) => {
    router.push(`/(tabs)/orders/${orderId}` as Href);
  }, []);

  const openTracking = useCallback((orderId: string) => {
    router.push(`/(tabs)/orders/gjurmo/${orderId}` as Href);
  }, []);

  if (authLoading) {
    return (
      <View style={[styles.safeArea, styles.center, { backgroundColor: theme.background }]}>
        <LoadingState label="Po ngarkohen porositë…" />
      </View>
    );
  }

  if (!isAuthenticated) {
    return (
      <View style={[styles.safeArea, styles.center, { backgroundColor: theme.background }]}>
        <StateView
          icon="receipt-outline"
          title="Hyr për të parë porositë"
          description="Porositë e tua shfaqen këtu pasi të hysh në llogari."
          action={{ label: 'Hyr', onPress: () => router.push('/login') }}
        />
      </View>
    );
  }

  const active = orders.filter(order => isActiveStatus(order.status));
  const past = orders.filter(order => !isActiveStatus(order.status));
  const sections = [
    ...(active.length > 0 ? [{ title: 'Aktive', data: active }] : []),
    ...(past.length > 0 ? [{ title: 'Të kaluara', data: past }] : []),
  ];
  const retry = () => {
    void refreshNetwork();
    void loadOrders(orders.length === 0);
  };

  return (
    <View style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <View style={styles.container}>
        <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>Porositë e mia</Text>
        {loading && orders.length === 0 ? (
          <View style={styles.skeletons} accessibilityLabel="Po ngarkohen porositë…">
            <Skeleton style={styles.skeletonActive} />
            <Skeleton style={styles.skeletonRow} />
            <Skeleton style={styles.skeletonRow} />
          </View>
        ) : error && orders.length === 0 ? (
          <View style={styles.center}>
            <StateView
              illustration={isConnected ? 'gabim' : 'offline'}
              title={isConnected ? 'Porositë nuk u ngarkuan' : 'Nuk ka internet'}
              description={error}
              action={{ label: 'Provo përsëri', onPress: retry }}
            />
          </View>
        ) : (
          <>
            {!isConnected ? (
              <Banner
                variant="offline"
                title="Nuk ka internet"
                message="Po shfaqen porositë e ngarkuara më parë."
                actionLabel="Provo përsëri"
                onAction={retry}
              />
            ) : error ? (
              <Banner variant="error" message={error} actionLabel="Provo përsëri" onAction={retry} />
            ) : null}
            <SectionList
              style={styles.list}
              contentContainerStyle={styles.listContent}
              sections={sections}
              keyExtractor={item => item.id}
              stickySectionHeadersEnabled={false}
              refreshing={refreshing}
              onRefresh={() => void loadOrders(false)}
              ListFooterComponent={
                hasMore ? (
                  <Button title="Shfaq më shumë" variant="ghost" loading={refreshing} onPress={showMore} />
                ) : undefined
              }
              ListEmptyComponent={
                <StateView
                  icon="receipt-outline"
                  title="Ende nuk ke porosi"
                  description="Porositë e tua do të shfaqen këtu."
                  action={{ label: 'Shko te menyja', onPress: () => router.navigate('/(tabs)/home') }}
                />
              }
              renderSectionHeader={({ section }) => (
                <Text style={[styles.section, { color: theme.textSecondary }]}>{section.title}</Text>
              )}
              renderItem={({ item }) => {
                const statusLabel = getStatusLabel(item.status, item.fulfillment_type);
                const badge = (
                  <Badge
                    label={statusLabel}
                    tone={getStatusBadgeTone(item.status)}
                    style={isActiveStatus(item.status) ? undefined : styles.pastBadge}
                  />
                );
                const code = (
                  <Text style={[styles.orderCode, { color: theme.text }]}>
                    Porosia {formatOrderCode(item.id)}
                  </Text>
                );
                const steps = getStatusSteps(item.fulfillment_type);

                return (
                  <Pressable accessibilityRole="button" onPress={() => openOrder(item.id)}>
                    {isActiveStatus(item.status) ? (
                      <Card style={styles.activeCard}>
                        <View style={styles.row}>
                          {badge}
                          <Text style={[styles.meta, { color: theme.textSecondary }]}>
                            {formatOrderDate(item.created_at)}
                          </Text>
                        </View>
                        {code}
                        <Text style={[styles.meta, { color: theme.textSecondary }]}>
                          {getFulfillmentLabel(item.fulfillment_type)} · {formatEuro(item.total_cents)}
                        </Text>
                        <ProgressSteps
                          steps={steps.map(step => getStatusLabel(step, item.fulfillment_type))}
                          currentIndex={Math.max(0, steps.indexOf(item.status))}
                        />
                        {mundTeGjurmojePorosine(item) ? (
                          <Button title="Gjurmo porosinë" icon="navigate" onPress={() => openTracking(item.id)} />
                        ) : null}
                      </Card>
                    ) : (
                      <Card style={[styles.row, styles.pastCard]}>
                        <View style={styles.pastText}>
                          {code}
                          <Text style={[styles.meta, { color: theme.textSecondary }]}>
                            {getFulfillmentLabel(item.fulfillment_type)} · {formatOrderDate(item.created_at)}
                          </Text>
                        </View>
                        <View style={styles.pastSide}>
                          <Text style={[styles.total, { color: theme.text }]}>
                            {formatEuro(item.total_cents)}
                          </Text>
                          {badge}
                        </View>
                      </Card>
                    )}
                  </Pressable>
                );
              }}
            />
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  container: { flex: 1, padding: spacing.md, gap: spacing.sm },
  list: { flex: 1 },
  listContent: { flexGrow: 1, gap: spacing.sm, paddingBottom: spacing.lg },
  center: { flex: 1, justifyContent: 'center' },
  title: { fontSize: typography.size.title, fontWeight: typography.weight.extraBold },
  section: {
    fontSize: typography.size.small,
    fontWeight: typography.weight.bold,
    textTransform: 'uppercase',
    marginTop: spacing.sm,
  },
  skeletons: { gap: spacing.sm },
  skeletonActive: { height: 180, borderRadius: radius.large },
  skeletonRow: { height: 76, borderRadius: radius.large },
  activeCard: { gap: spacing.sm },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  pastCard: { alignItems: 'flex-start' },
  pastText: { flex: 1, gap: spacing.xxs },
  pastSide: { alignItems: 'flex-end', gap: spacing.xs },
  pastBadge: { alignSelf: 'flex-end' },
  orderCode: { fontSize: typography.size.body, fontWeight: typography.weight.extraBold },
  meta: { fontSize: typography.size.small },
  total: { fontSize: typography.size.body, fontWeight: typography.weight.extraBold },
});
