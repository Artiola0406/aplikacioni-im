import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import {
  Alert,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { RealtimeChannel } from '@supabase/supabase-js';

import KartaLokacionitKlientit from '@/components/lokacioni/KartaLokacionitKlientit';
import OrderStatusStepper from '@/components/OrderStatusStepper';
import {
  Badge,
  Banner,
  Button,
  Card,
  LoadingState,
  OfflineBanner,
  StateView,
} from '@/components/ui';
import { useNetworkState } from '@/hooks/use-network-state';
import { formatDeliveryFee, formatEuro } from '@/lib';
import { meMbrojtje } from '@/lib/me-mbrojtje';
import {
  canReleaseFromCourier,
  formatOrderCode,
  formatOrderDate,
  getAllowedAdminActions,
  getFulfillmentLabel,
  getStatusBadgeTone,
  getStatusLabel,
} from '@/lib/order-status';
import { adminReleaseOrder, adminSetOrderStatus, getOrder } from '@/lib/orders';
import { supabase } from '@/lib/supabase';
import { radius, shadows, spacing, typography, useTheme } from '@/theme';
import type { OrderItemRow, OrderRow, OrderStatus } from '@/types';

const POLL_MS = 20_000;

function normalizeId(raw: string | string[] | undefined): string | undefined {
  if (raw === undefined) return undefined;
  return Array.isArray(raw) ? raw[0] : raw;
}

export default function AdminOrderDetailScreen() {
  const theme = useTheme();
  const { id: idParam } = useLocalSearchParams<{ id: string | string[] }>();
  const id = normalizeId(idParam);
  const [order, setOrder] = useState<OrderRow | null>(null);
  const [items, setItems] = useState<OrderItemRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const { isConnected } = useNetworkState();
  const focusedRef = useRef(false);
  const requestIdRef = useRef(0);
  const realtimeSubscribedRef = useRef(false);
  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopPolling = useCallback(() => {
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  }, []);

  const loadOrder = useCallback(
    async (showLoading: boolean) => {
      if (!id || !focusedRef.current) return;
      const requestId = ++requestIdRef.current;
      const isCurrent = () => focusedRef.current && requestId === requestIdRef.current;
      if (showLoading) setLoading(true);

      await meMbrojtje(
        async () => {
          const result = await getOrder(id);
          if (!isCurrent()) return;

          if (!result.ok) {
            setError(result.error);
            // Kur dështon vetëm rifreskimi, të dhënat e fundit mbeten në ekran.
            if (result.notFound) {
              setOrder(null);
              setItems([]);
            }
            return;
          }

          setError(null);
          setOrder(result.order);
          setItems(result.items);
        },
        {
          onGabim: message => {
            if (isCurrent()) setError(message);
          },
          onFund: () => {
            if (isCurrent()) setLoading(false);
          },
        }
      );
    },
    [id]
  );

  const startPollingIfNeeded = useCallback(() => {
    // Kohëmatësi ekzistues nuk rinis, se gabimet e përsëritura të kanalit do ta shtynin pa fund.
    if (pollTimerRef.current || !focusedRef.current || realtimeSubscribedRef.current) return;
    pollTimerRef.current = setInterval(() => {
      if (realtimeSubscribedRef.current) {
        stopPolling();
        return;
      }
      void loadOrder(false);
    }, POLL_MS);
  }, [loadOrder, stopPolling]);

  useFocusEffect(
    useCallback(() => {
      if (!id) return;
      focusedRef.current = true;
      realtimeSubscribedRef.current = false;
      void loadOrder(true);

      // `wait`: SUBSCRIBED vjen vetëm kur ndryshimet dëgjohen vërtet; përndryshe vazhdon kontrolli periodik.
      const channel: RealtimeChannel = supabase
        .channel(`admin-order-detail-${id}-${Date.now()}`, {
          config: { postgres_changes_options: { wait: true } },
        })
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'orders', filter: `id=eq.${id}` },
          () => {
            void loadOrder(false);
          }
        )
        .subscribe(status => {
          if (!focusedRef.current) return;
          realtimeSubscribedRef.current = status === 'SUBSCRIBED';
          if (status === 'SUBSCRIBED') {
            stopPolling();
            void loadOrder(false);
          } else if (
            status === 'CHANNEL_ERROR' ||
            status === 'TIMED_OUT' ||
            status === 'CLOSED'
          ) {
            startPollingIfNeeded();
          }
        });

      startPollingIfNeeded();

      return () => {
        focusedRef.current = false;
        requestIdRef.current += 1;
        realtimeSubscribedRef.current = false;
        stopPolling();
        void supabase.removeChannel(channel);
        setLoading(true);
      };
    }, [id, loadOrder, startPollingIfNeeded, stopPolling])
  );

  const runStatusUpdate = useCallback(
    async (status: OrderStatus) => {
      if (!id || saving) return;

      setSaving(true);
      await meMbrojtje(
        async () => {
          const result = await adminSetOrderStatus(id, status);
          if (!result.ok) Alert.alert('Gabim', result.error);
        },
        { onGabim: message => Alert.alert('Gabim', message), onFund: () => setSaving(false) }
      );

      await loadOrder(false);
    },
    [id, loadOrder, saving]
  );

  const onAction = useCallback(
    (status: OrderStatus, isCancel: boolean) => {
      if (isCancel) {
        Alert.alert(
          'Anulo porosinë',
          'Je i sigurt që dëshiron ta anulosh këtë porosi?',
          [
            { text: 'Jo', style: 'cancel' },
            {
              text: 'Po, anuloje',
              style: 'destructive',
              onPress: () => void runStatusUpdate(status),
            },
          ]
        );
        return;
      }
      void runStatusUpdate(status);
    },
    [runStatusUpdate]
  );

  const runRelease = useCallback(async () => {
    if (!id || saving) return;

    setSaving(true);
    await meMbrojtje(
      async () => {
        const result = await adminReleaseOrder(id);
        if (!result.ok) Alert.alert('Gabim', result.error);
      },
      { onGabim: message => Alert.alert('Gabim', message), onFund: () => setSaving(false) }
    );

    await loadOrder(false);
  }, [id, loadOrder, saving]);

  const onRelease = useCallback(() => {
    Alert.alert(
      'Liro nga korrieri',
      'Porosia i hiqet korrierit dhe kthehet te «Gati». Pastaj mund ta marrë një korrier tjetër ose mund ta anulosh.',
      [
        { text: 'Jo', style: 'cancel' },
        { text: 'Po, liroje', style: 'destructive', onPress: () => void runRelease() },
      ]
    );
  }, [runRelease]);

  const onCall = useCallback(async (phone: string) => {
    const digits = phone.replace(/\s/g, '');
    const url = `tel:${digits}`;
    try {
      const can = await Linking.canOpenURL(url);
      if (!can) {
        Alert.alert('Nuk u hap', 'Telefoni nuk mund të hapet nga ky pajisje.');
        return;
      }
      await Linking.openURL(url);
    } catch {
      Alert.alert('Nuk u hap', 'Telefoni nuk mund të hapet nga ky pajisje.');
    }
  }, []);

  const backToOrders = () => router.navigate('/(admin)/(panel)/orders');

  if (!id) {
    return (
      <SafeAreaView style={[styles.safe, styles.centered, { backgroundColor: theme.background }]}>
        <StateView
          illustration="nuk-u-gjet"
          title="Porosia nuk u gjet"
          action={{ label: 'Te porositë', onPress: backToOrders }}
        />
      </SafeAreaView>
    );
  }

  if (loading) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
        <LoadingState label="Po ngarkohet porosia..." />
      </SafeAreaView>
    );
  }

  if (!order || order.id !== id) {
    return (
      <SafeAreaView style={[styles.safe, styles.centered, { backgroundColor: theme.background }]}>
        <StateView
          illustration="gabim"
          title="Porosia nuk u ngarkua"
          description={error ?? 'Porosia nuk u gjet.'}
          action={{ label: 'Provo përsëri', onPress: () => void loadOrder(true) }}
          secondaryAction={{ label: 'Te porositë', onPress: backToOrders }}
        />
      </SafeAreaView>
    );
  }

  const fulfillmentType = order.fulfillment_type ?? 'delivery';
  const isDelivery = fulfillmentType === 'delivery';
  const actions = getAllowedAdminActions(order.status, fulfillmentType);
  const showCourierHint = isDelivery && order.status === 'ready_for_delivery';
  const canRelease = canReleaseFromCourier(order.status, fulfillmentType, order.courier_id);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]} edges={['bottom']}>
      <Stack.Screen options={{ title: `Porosia ${formatOrderCode(order.id)}` }} />
      <ScrollView contentContainerStyle={styles.content}>
        <OfflineBanner />
        {error ? (
          <Banner
            variant="error"
            message={error}
            actionLabel="Provo përsëri"
            onAction={() => void loadOrder(false)}
          />
        ) : null}
        <View style={styles.head}>
          <Text style={[styles.meta, { color: theme.textSecondary }]}>
            {formatOrderDate(order.created_at)} · {getFulfillmentLabel(fulfillmentType)}
          </Text>
          <Badge
            label={getStatusLabel(order.status, fulfillmentType)}
            tone={getStatusBadgeTone(order.status)}
          />
        </View>
        <OrderStatusStepper status={order.status} fulfillmentType={fulfillmentType} />

        <Card style={styles.sectionCard}>
          <View style={styles.client}>
            <View style={[styles.avatar, { backgroundColor: theme.primarySurface }]}>
              <Ionicons name="person" size={24} color={theme.primaryStrong} />
            </View>
            <View style={styles.flex}>
              <Text style={[styles.section, { color: theme.text }]}>{order.customer_name}</Text>
              <Text style={[styles.line, { color: theme.textSecondary }]}>{order.customer_phone}</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Telefono klientin"
              onPress={() => void onCall(order.customer_phone)}
              style={[styles.callBtn, { backgroundColor: theme.success }]}
            >
              <Ionicons name="call" size={24} color={theme.surface} />
            </Pressable>
          </View>
          {isDelivery && order.delivery_instructions ? (
            <Text style={[styles.line, { color: theme.textSecondary }]}>
              {order.delivery_instructions}
            </Text>
          ) : null}
        </Card>

        {isDelivery ? (
          <KartaLokacionitKlientit
            deliveryAddress={order.delivery_address}
            deliveryLat={order.delivery_lat}
            deliveryLng={order.delivery_lng}
          />
        ) : null}

        <Card style={styles.sectionCard}>
          <Text style={[styles.section, { color: theme.text }]}>Produktet</Text>
          {items.map(item => (
            <View key={item.id} style={styles.itemRow}>
              <View style={styles.flex}>
                <Text style={[styles.itemName, { color: theme.text }]}>
                  {item.quantity} × {item.product_name}
                </Text>
                {item.note ? (
                  <Text style={[styles.itemNote, { color: theme.primaryStrong }]}>
                    Shënim: {item.note}
                  </Text>
                ) : null}
              </View>
              <Text style={[styles.itemName, { color: theme.text }]}>
                {formatEuro(item.line_total_cents)}
              </Text>
            </View>
          ))}
          <View style={[styles.totalRow, styles.totalStrong, { borderTopColor: theme.border }]}>
            <Text style={{ color: theme.textSecondary }}>Nëntotali</Text>
            <Text style={{ color: theme.text }}>{formatEuro(order.subtotal_cents)}</Text>
          </View>
          <View style={styles.totalRow}>
            <Text style={{ color: theme.textSecondary }}>Dërgesa</Text>
            <Text style={{ color: theme.text }}>{formatDeliveryFee(order.delivery_fee_cents)}</Text>
          </View>
          <View style={styles.totalRow}>
            <Text style={[styles.total, { color: theme.text }]}>Totali</Text>
            <Text style={[styles.total, { color: theme.text }]}>{formatEuro(order.total_cents)}</Text>
          </View>
        </Card>

        {showCourierHint ? (
          <Banner message={order.courier_id ? 'Korrieri e ka marrë porosinë' : 'Pret korrierin'} />
        ) : null}
      </ScrollView>

      {canRelease || actions.length > 0 ? (
        <View style={[styles.bottomBar, shadows.medium, { backgroundColor: theme.surface }]}>
          {actions.map(action => (
            <Button
              key={`${action.type}-${action.status}`}
              title={action.label}
              variant={action.type === 'cancel' ? 'outlineDanger' : 'primary'}
              loading={saving}
              disabled={!isConnected}
              onPress={() => onAction(action.status, action.type === 'cancel')}
            />
          ))}
          {canRelease ? (
            <Button title="Liro nga korrieri" variant="secondary" loading={saving} disabled={!isConnected} onPress={onRelease} />
          ) : null}
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  centered: { justifyContent: 'center' },
  flex: { flex: 1 },
  content: { padding: spacing.md, gap: spacing.md },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  meta: { flex: 1, fontSize: typography.size.small },
  sectionCard: { gap: spacing.sm },
  section: { fontWeight: typography.weight.extraBold, fontSize: typography.size.body },
  line: { fontSize: typography.size.small },
  client: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: radius.round,
    alignItems: 'center',
    justifyContent: 'center',
  },
  callBtn: {
    width: 52,
    height: 52,
    borderRadius: radius.round,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemRow: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm },
  itemName: { fontSize: typography.size.body },
  itemNote: { fontSize: typography.size.small, fontWeight: typography.weight.bold, marginTop: spacing.xxs },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between' },
  totalStrong: { borderTopWidth: 1, paddingTop: spacing.sm },
  total: { fontSize: typography.size.subtitle, fontWeight: typography.weight.extraBold },
  bottomBar: {
    padding: spacing.md,
    gap: spacing.sm,
    borderTopLeftRadius: radius.large,
    borderTopRightRadius: radius.large,
  },
});
