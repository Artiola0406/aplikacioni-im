import { router, useFocusEffect, useLocalSearchParams, type Href } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, AppState, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { RealtimeChannel } from '@supabase/supabase-js';

import OrderStatusStepper from '@/components/OrderStatusStepper';
import { Banner, Button, Card, DialogKonfirmimi, LoadingState, OfflineBanner, StateView } from '@/components/ui';
import { useNetworkState } from '@/hooks/use-network-state';
import { formatDeliveryFee, formatEuro } from '@/lib';
import {
  formatOrderCode,
  formatOrderDate,
  getFulfillmentLabel,
  getStatusLabel,
} from '@/lib/order-status';
import { mundTeGjurmojePorosine } from '@/lib/lokacioni/porosi-lokacioni';
import { cancelMyOrder, getOrder } from '@/lib/orders';
import { useRestorantin } from '@/hooks/use-restorantin';
import { supabase } from '@/lib/supabase';
import { spacing, typography, useTheme } from '@/theme';
import type { OrderItemRow, OrderRow } from '@/types';

function normalizeId(raw: string | string[] | undefined): string | undefined {
  if (raw === undefined) return undefined;
  return Array.isArray(raw) ? raw[0] : raw;
}

export default function CustomerOrderDetailScreen() {
  const theme = useTheme();
  const { id: idParam } = useLocalSearchParams<{ id: string | string[] }>();
  const id = normalizeId(idParam);
  const [order, setOrder] = useState<OrderRow | null>(null);
  const [items, setItems] = useState<OrderItemRow[]>([]);
  const { settings: restaurant } = useRestorantin();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [pyetAnulimin, setPyetAnulimin] = useState(false);
  const mountedRef = useRef(true);
  const requestGenRef = useRef(0);
  const ishteOfflineRef = useRef(false);
  const { isConnected } = useNetworkState();

  const loadOrder = useCallback(async () => {
    if (!id) return;

    const gen = ++requestGenRef.current;
    const result = await getOrder(id);
    if (!mountedRef.current || gen !== requestGenRef.current) return;

    if (!result.ok) {
      setError(result.error);
      if (result.notFound) {
        setOrder(null);
        setItems([]);
      }
      return;
    }

    if (result.order.id !== id) {
      setError('Porosia nuk u gjet.');
      setOrder(null);
      setItems([]);
      return;
    }

    setError(null);
    setOrder(result.order);
    setItems(result.items);
  }, [id]);

  useEffect(() => {
    if (!isConnected) {
      ishteOfflineRef.current = true;
      return;
    }
    if (!ishteOfflineRef.current) return;
    ishteOfflineRef.current = false;
    void loadOrder();
  }, [isConnected, loadOrder]);

  useFocusEffect(
    useCallback(() => {
      mountedRef.current = true;
      setLoading(true);
      void (async () => {
        await loadOrder();
        if (mountedRef.current) setLoading(false);
      })();
      return () => {
        mountedRef.current = false;
        requestGenRef.current += 1;
      };
    }, [loadOrder])
  );

  useEffect(() => {
    if (!id) return;

    let cancelled = false;
    let channel: RealtimeChannel | null = null;

    channel = supabase
      .channel(`customer-order-detail-${id}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'orders', filter: `id=eq.${id}` },
        payload => {
          if (cancelled || !payload.new || typeof payload.new !== 'object') return;
          const row = payload.new as OrderRow;
          if (row.status) {
            setOrder(prev => (prev ? { ...prev, ...row } : row));
          }
        }
      )
      .subscribe();

    const appSub = AppState.addEventListener('change', state => {
      if (state === 'active') void loadOrder();
    });

    return () => {
      cancelled = true;
      if (channel) void supabase.removeChannel(channel);
      appSub.remove();
    };
  }, [id, loadOrder]);

  const anulo = useCallback(async () => {
    if (!id) return;
    setPyetAnulimin(false);
    setCancelling(true);
    const result = await cancelMyOrder(id);
    if (!mountedRef.current) return;
    setCancelling(false);
    if (result.ok) {
      await loadOrder();
      return;
    }
    Alert.alert('Nuk u anulua', result.error);
    await loadOrder();
  }, [id, loadOrder]);

  const backToOrders = () => router.navigate('/(tabs)/orders');

  if (!id) {
    return (
      <SafeAreaView style={[styles.safeArea, styles.centered, { backgroundColor: theme.background }]}>
        <StateView
          illustration="nuk-u-gjet"
          title="Porosia nuk u gjet"
          action={{ label: 'Te porositë e mia', onPress: backToOrders }}
        />
      </SafeAreaView>
    );
  }

  if (loading && !order) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
        <LoadingState label="Po ngarkohet porosia..." />
      </SafeAreaView>
    );
  }

  if (!order) {
    return (
      <SafeAreaView style={[styles.safeArea, styles.centered, { backgroundColor: theme.background }]}>
        <StateView
          illustration={isConnected ? 'nuk-u-gjet' : 'offline'}
          title={isConnected ? 'Porosia nuk u ngarkua' : 'Nuk ka internet'}
          description={error ?? 'Porosia nuk u gjet.'}
          action={{ label: 'Provo përsëri', onPress: () => void loadOrder() }}
          secondaryAction={{ label: 'Te porositë e mia', onPress: backToOrders }}
        />
      </SafeAreaView>
    );
  }

  const fulfillmentType = order.fulfillment_type ?? 'delivery';
  const isDelivery = fulfillmentType === 'delivery';
  const locationTitle = isDelivery ? 'Adresa e dërgesës' : 'Marrja në lokal';
  const locationLines = isDelivery
    ? [order.delivery_address, order.delivery_instructions].filter(Boolean)
    : [restaurant?.address, restaurant?.phone ? `Tel: ${restaurant.phone}` : null].filter(
        Boolean
      ) as string[];

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        <OfflineBanner />
        {error && isConnected ? (
          <Banner variant="error" message={error} actionLabel="Provo përsëri" onAction={() => void loadOrder()} />
        ) : null}
        <Text style={[styles.code, { color: theme.text }]}>{formatOrderCode(order.id)}</Text>
        <Text style={[styles.statusTitle, { color: theme.text }]}>
          {getStatusLabel(order.status, fulfillmentType)}
        </Text>
        <Text style={[styles.meta, { color: theme.textSecondary }]}>
          {formatOrderDate(order.created_at)}
        </Text>
        <Text style={[styles.meta, { color: theme.textSecondary, marginBottom: spacing.md }]}>
          {getFulfillmentLabel(fulfillmentType)}
        </Text>

        <OrderStatusStepper status={order.status} fulfillmentType={fulfillmentType} />

        {mundTeGjurmojePorosine(order) ? (
          <Button
            title="Gjurmo porosinë"
            onPress={() => router.push(`/(tabs)/orders/gjurmo/${order.id}` as Href)}
            style={styles.trackBtn}
          />
        ) : null}

        <Card style={styles.sectionCard}>
          <Text style={[styles.section, { color: theme.text }]}>Produktet</Text>
          {items.map(item => (
            <View key={item.id} style={styles.itemRow}>
              <View style={styles.itemMain}>
                <Text style={[styles.itemName, { color: theme.text }]}>
                  {item.product_name} × {item.quantity}
                </Text>
                {item.note ? (
                  <Text style={[styles.itemNote, { color: theme.textSecondary }]}>
                    {item.note}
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

        <Card style={styles.sectionCard}>
          <Text style={[styles.section, { color: theme.text }]}>{locationTitle}</Text>
          <Text style={[styles.line, { color: theme.text }]}>{order.customer_name}</Text>
          <Text style={[styles.line, { color: theme.text }]}>{order.customer_phone}</Text>
          {locationLines.length > 0 ? (
            locationLines.map(line => (
              <Text key={line} style={[styles.line, { color: theme.textSecondary }]}>
                {line}
              </Text>
            ))
          ) : (
            <Text style={[styles.line, { color: theme.textSecondary }]}>
              {isDelivery ? 'Adresa nuk është e regjistruar.' : 'Kontakti i restorantit nuk është i disponueshëm.'}
            </Text>
          )}
        </Card>

        {order.status === 'pending' ? (
          <Button
            title="Anulo porosinë"
            variant="outlineDanger"
            onPress={() => setPyetAnulimin(true)}
            loading={cancelling}
            disabled={cancelling || !isConnected}
            style={styles.cancelBtn}
          />
        ) : null}
      </ScrollView>
      <DialogKonfirmimi
        visible={pyetAnulimin && order.status === 'pending'}
        icon="close-circle-outline"
        title="Anulo porosinë?"
        message="Porosia nuk do të përgatitet. Ky veprim nuk mund të zhbëhet."
        confirmLabel="Po, anuloje"
        cancelLabel="Jo, mbaje porosinë"
        onConfirm={() => void anulo()}
        onCancel={() => setPyetAnulimin(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  centered: { justifyContent: 'center' },
  content: { padding: spacing.md, paddingBottom: spacing.xl },
  code: { fontSize: typography.size.small, fontWeight: typography.weight.extraBold, marginBottom: spacing.xxs },
  statusTitle: { fontSize: typography.size.subtitle, fontWeight: typography.weight.extraBold },
  meta: { fontSize: typography.size.small, marginTop: spacing.xxs },
  sectionCard: { marginBottom: spacing.md, gap: spacing.sm },
  section: { fontWeight: typography.weight.extraBold, fontSize: typography.size.body },
  itemRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  itemMain: { flex: 1, paddingRight: spacing.sm },
  itemName: { fontSize: typography.size.body },
  itemNote: { fontSize: typography.size.small, marginTop: spacing.xxs, fontStyle: 'italic' },
  itemPrice: { fontWeight: typography.weight.bold },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
  },
  totalStrong: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: spacing.sm,
    marginTop: spacing.sm,
  },
  totalLabel: { fontWeight: typography.weight.extraBold, fontSize: typography.size.body },
  line: { fontSize: typography.size.small, marginTop: spacing.xxs },
  cancelBtn: { marginTop: spacing.sm },
  trackBtn: { marginBottom: spacing.md },
});