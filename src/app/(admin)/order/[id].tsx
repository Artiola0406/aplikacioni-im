import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import {
  Alert,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { RealtimeChannel } from '@supabase/supabase-js';

import GjendjaGabim from '@/components/GjendjaGabim';
import KartaLokacionitKlientit from '@/components/lokacioni/KartaLokacionitKlientit';
import OrderStatusStepper from '@/components/OrderStatusStepper';
import { Badge, Banner, Button, Card, LoadingState, OfflineBanner } from '@/components/ui';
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
import { spacing, typography, useTheme } from '@/theme';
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

  if (!id) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
        <GjendjaGabim message="Porosia nuk u gjet." />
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
      <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
        <GjendjaGabim
          message={error ?? 'Porosia nuk u gjet.'}
          onRetry={() => void loadOrder(true)}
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
      <ScrollView contentContainerStyle={styles.content}>
        <OfflineBanner />
        {error ? <Banner variant="error" message={error} /> : null}
        <Text style={[styles.code, { color: theme.text }]}>{formatOrderCode(order.id)}</Text>
        <Badge
          label={getStatusLabel(order.status, fulfillmentType)}
          tone={getStatusBadgeTone(order.status)}
          style={styles.statusBadge}
        />
        <OrderStatusStepper status={order.status} fulfillmentType={fulfillmentType} />
        <Text style={[styles.meta, { color: theme.textSecondary, marginTop: spacing.sm }]}>
          {formatOrderDate(order.created_at)} · {getFulfillmentLabel(fulfillmentType)}
        </Text>

        <Card style={styles.sectionCard}>
          <Text style={[styles.section, { color: theme.text }]}>Klienti</Text>
          <Text style={[styles.line, { color: theme.text }]}>{order.customer_name}</Text>
          <View style={styles.phoneRow}>
            <Text style={[styles.line, styles.phoneText, { color: theme.text }]}>
              {order.customer_phone}
            </Text>
            <Button
              title="Telefono"
              variant="secondary"
              onPress={() => void onCall(order.customer_phone)}
              style={styles.phoneBtn}
            />
          </View>
          {isDelivery && order.delivery_instructions ? (
            <Text style={[styles.line, { color: theme.textSecondary }]}>
              {order.delivery_instructions}
            </Text>
          ) : null}
        </Card>

        <KartaLokacionitKlientit
          deliveryAddress={isDelivery ? order.delivery_address : null}
          deliveryLat={isDelivery ? order.delivery_lat : null}
          deliveryLng={isDelivery ? order.delivery_lng : null}
        />

        <Card style={styles.sectionCard}>
          <Text style={[styles.section, { color: theme.text }]}>Produktet</Text>
          {items.map(item => (
            <View key={item.id} style={styles.itemRow}>
              <View style={styles.itemMain}>
                <Text style={[styles.itemName, { color: theme.text }]}>
                  {item.product_name} × {item.quantity}
                </Text>
                {item.note ? (
                  <Text style={[styles.itemNote, { color: theme.primary }]}>
                    Shënim: {item.note}
                  </Text>
                ) : null}
              </View>
              <Text style={[styles.itemPrice, { color: theme.text }]}>
                {formatEuro(item.line_total_cents)}
              </Text>
            </View>
          ))}
          <View style={styles.totalRow}>
            <Text style={{ color: theme.textSecondary }}>Nëntotali</Text>
            <Text style={{ color: theme.text }}>{formatEuro(order.subtotal_cents)}</Text>
          </View>
          <View style={styles.totalRow}>
            <Text style={{ color: theme.textSecondary }}>Dërgesa</Text>
            <Text style={{ color: theme.text }}>{formatDeliveryFee(order.delivery_fee_cents)}</Text>
          </View>
          <View style={[styles.totalRow, styles.totalStrong, { borderTopColor: theme.border }]}>
            <Text style={[styles.totalLabel, { color: theme.text }]}>Totali</Text>
            <Text style={[styles.totalLabel, { color: theme.text }]}>
              {formatEuro(order.total_cents)}
            </Text>
          </View>
        </Card>

        {showCourierHint ? (
          <Text style={[styles.hint, { color: theme.textSecondary }]}>
            {order.courier_id ? 'Korrieri e ka marrë porosinë' : 'Pret korrierin'}
          </Text>
        ) : null}

        {canRelease ? (
          <Button
            title="Liro nga korrieri"
            variant="secondary"
            loading={saving}
            onPress={onRelease}
          />
        ) : null}

        {actions.length > 0 ? (
          <View style={styles.actions}>
            {actions.map(action => (
              <Button
                key={`${action.type}-${action.status}`}
                title={action.label}
                variant={action.type === 'cancel' ? 'danger' : 'primary'}
                loading={saving}
                onPress={() => onAction(action.status, action.type === 'cancel')}
              />
            ))}
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: spacing.md, paddingBottom: spacing.xl },
  code: { fontSize: typography.size.small, fontWeight: typography.weight.bold, marginBottom: spacing.xxs },
  statusBadge: { alignSelf: 'flex-start', marginBottom: spacing.sm },
  meta: { fontSize: typography.size.small, marginTop: spacing.xxs, marginBottom: spacing.md },
  sectionCard: { marginBottom: spacing.md, gap: spacing.sm },
  section: { fontWeight: typography.weight.bold, fontSize: typography.size.body },
  line: { fontSize: typography.size.small, marginTop: spacing.xxs },
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginTop: spacing.xxs,
  },
  phoneText: { flex: 1 },
  phoneBtn: { minHeight: 40, paddingVertical: spacing.xs },
  itemRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  itemMain: { flex: 1, paddingRight: spacing.sm },
  itemName: { fontSize: typography.size.body },
  itemNote: {
    fontSize: typography.size.small,
    marginTop: spacing.xxs,
    fontStyle: 'italic',
    fontWeight: typography.weight.medium,
  },
  itemPrice: { fontWeight: typography.weight.bold },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.xs },
  totalStrong: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: spacing.sm,
    marginTop: spacing.sm,
  },
  totalLabel: { fontWeight: typography.weight.bold, fontSize: typography.size.body },
  hint: {
    fontSize: typography.size.body,
    fontWeight: typography.weight.bold,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  actions: { gap: spacing.sm, marginTop: spacing.sm },
});