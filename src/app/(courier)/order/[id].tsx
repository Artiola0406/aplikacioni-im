import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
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
import { Banner, Button, Card, LoadingState, OfflineBanner } from '@/components/ui';
import { useSesioni } from '@/auth/sesioni';
import { useNetworkState } from '@/hooks/use-network-state';
import { formatEuro } from '@/lib';
import {
  getCourierOrderDetail,
  POLL_MS,
  setDeliveryStatus,
} from '@/lib/courier';
import { openLocationSettings } from '@/lib/lokacioni/gps';
import { courierShouldShowLocationCard } from '@/lib/lokacioni/porosi-lokacioni';
import { useCourierTracking } from '@/hooks/useCourierTracking';
import { formatOrderCode, getStatusLabel } from '@/lib/order-status';
import { supabase } from '@/lib/supabase';
import { spacing, typography, useTheme } from '@/theme';
import type { OrderItemRow, OrderRow, OrderStatus } from '@/types';

function normalizeId(raw: string | string[] | undefined): string | undefined {
  if (raw === undefined) return undefined;
  return Array.isArray(raw) ? raw[0] : raw;
}

export default function CourierOrderDetailScreen() {
  const theme = useTheme();
  const { id: idParam } = useLocalSearchParams<{ id: string | string[] }>();
  const id = normalizeId(idParam);
  const { user } = useSesioni();
  const [order, setOrder] = useState<OrderRow | null>(null);
  const [items, setItems] = useState<OrderItemRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const focusedRef = useRef(false);
  const requestIdRef = useRef(0);
  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const realtimeSubscribedRef = useRef(false);
  const ishteOfflineRef = useRef(false);
  const { isConnected } = useNetworkState();

  const isAssignedToMe = Boolean(order && order.courier_id === user?.id);
  const courierTracking = useCourierTracking(order?.id, order?.status ?? ('pending' as OrderStatus), {
    isAssignedToMe,
    deliveryLat: order?.delivery_lat,
    deliveryLng: order?.delivery_lng,
  });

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
      if (showLoading) setLoading(true);

      const result = await getCourierOrderDetail(id);
      if (!focusedRef.current || requestId !== requestIdRef.current) return;

      if (!result.ok) {
        setError(result.error);
        if (result.notFound) {
          setOrder(null);
          setItems([]);
        }
      } else if (result.order.id !== id) {
        setError('Porosia nuk u gjet.');
        setOrder(null);
        setItems([]);
      } else {
        setError(null);
        setOrder(result.order);
        setItems(result.items);
      }
      setLoading(false);
    },
    [id]
  );

  useEffect(() => {
    if (!isConnected) {
      ishteOfflineRef.current = true;
      return;
    }
    if (!ishteOfflineRef.current) return;
    ishteOfflineRef.current = false;
    void loadOrder(false);
  }, [isConnected, loadOrder]);

  const startPolling = useCallback(() => {
    stopPolling();
    if (!focusedRef.current || !id) return;
    pollTimerRef.current = setInterval(() => {
      if (!focusedRef.current) return;
      void loadOrder(false);
    }, POLL_MS);
  }, [id, loadOrder, stopPolling]);

  useFocusEffect(
    useCallback(() => {
      if (!id) return;
      focusedRef.current = true;
      realtimeSubscribedRef.current = false;
      void loadOrder(true);

      const channel: RealtimeChannel = supabase
        .channel(`courier-order-${id}-${Date.now()}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'orders',
            filter: `id=eq.${id}`,
          },
          () => {
            void loadOrder(false);
          }
        )
        .subscribe(status => {
          if (!focusedRef.current) return;
          realtimeSubscribedRef.current = status === 'SUBSCRIBED';
          if (status === 'SUBSCRIBED') {
            stopPolling();
          } else if (
            status === 'CHANNEL_ERROR' ||
            status === 'TIMED_OUT' ||
            status === 'CLOSED'
          ) {
            startPolling();
          }
        });

      startPolling();

      return () => {
        focusedRef.current = false;
        requestIdRef.current += 1;
        realtimeSubscribedRef.current = false;
        stopPolling();
        void supabase.removeChannel(channel);
        setLoading(true);
      };
    }, [id, loadOrder, startPolling, stopPolling])
  );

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

  const handleStartDelivery = async () => {
    if (!order) return;
    setBusy(true);
    const result = await setDeliveryStatus(order.id, 'on_the_way');
    setBusy(false);
    if (!result.ok) {
      Alert.alert('Gabim', result.error);
      return;
    }
    await loadOrder(false);
  };

  const handleMarkDelivered = async () => {
    if (!order) return;
    setBusy(true);
    const result = await setDeliveryStatus(order.id, 'delivered');
    setBusy(false);
    if (!result.ok) {
      Alert.alert('Gabim', result.error);
      return;
    }
    await loadOrder(false);
    Alert.alert('Sukses', 'Porosia u shënua si e dorëzuar.');
  };

  if (!id) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
        <GjendjaGabim message="Porosia nuk u gjet." />
      </SafeAreaView>
    );
  }

  if (loading && !order) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
        <LoadingState label="Po ngarkohet porosia…" />
      </SafeAreaView>
    );
  }

  if (!order) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
        <GjendjaGabim
          message={error ?? 'Porosia nuk u gjet.'}
          onRetry={() => void loadOrder(true)}
        />
      </SafeAreaView>
    );
  }

  const status = order.status;
  const isMine = order.courier_id === user?.id;
  const canStart = status === 'ready_for_delivery' && isMine;
  const canDeliver = status === 'on_the_way' && isMine;
  const showLocationCard = courierShouldShowLocationCard(order, user?.id);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        <OfflineBanner />
        {error && isConnected ? <Banner variant="error" message={error} /> : null}
        <Text style={[styles.code, { color: theme.text }]}>{formatOrderCode(order.id)}</Text>
        <Text style={[styles.statusTitle, { color: theme.text }]}>
          {getStatusLabel(status, 'delivery')}
        </Text>

        <OrderStatusStepper status={status} fulfillmentType="delivery" />

        {isMine && (status === 'ready_for_delivery' || status === 'on_the_way') ? (
          <Card style={styles.sectionCard}>
            <Text style={[styles.section, { color: theme.text }]}>Gjurmimi për klientin</Text>
            {status === 'ready_for_delivery' ? (
              <Text style={[styles.line, { color: theme.textSecondary }]}>
                Gjurmimi nis kur porosia kalon në rrugë
              </Text>
            ) : null}
            {status === 'on_the_way' && courierTracking.trackingActive ? (
              <>
                <View style={styles.trackingRow}>
                  <Ionicons name="navigate-circle" size={22} color={theme.primary} />
                  <Text style={[styles.trackingActive, { color: theme.primary }]}>
                    Po ndan lokacionin me klientin
                  </Text>
                </View>
                <Text style={[styles.line, { color: theme.textSecondary }]}>
                  Mbaje aplikacionin të hapur gjatë dërgesës
                </Text>
              </>
            ) : null}
            {status === 'on_the_way' && courierTracking.permissionBlocked ? (
              <>
                <Text style={[styles.line, { color: theme.textSecondary }]}>
                  {courierTracking.permissionMessage}
                </Text>
                {courierTracking.canOpenSettings ? (
                  <Button
                    title="Hap Cilësimet"
                    variant="secondary"
                    onPress={() => openLocationSettings()}
                    style={styles.settingsBtn}
                  />
                ) : null}
              </>
            ) : null}
            {__DEV__ && status === 'on_the_way' ? (
              <Button
                title="Simulo lëvizjen"
                variant="secondary"
                onPress={() => courierTracking.filloSimulimin?.()}
                style={styles.settingsBtn}
              />
            ) : null}
          </Card>
        ) : null}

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
          {!showLocationCard && order.delivery_address ? (
            <Text style={[styles.line, { color: theme.textSecondary }]}>
              {order.delivery_address}
            </Text>
          ) : null}
          {order.delivery_instructions ? (
            <Text style={[styles.instructions, { color: theme.textSecondary }]}>
              {order.delivery_instructions}
            </Text>
          ) : null}
        </Card>

        {showLocationCard ? (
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
          <View style={[styles.totalRow, { borderTopColor: theme.border }]}>
            <Text style={[styles.totalLabel, { color: theme.text }]}>Totali i arkëtuar</Text>
            <Text style={[styles.totalLabel, { color: theme.text }]}>
              {formatEuro(order.total_cents)}
            </Text>
          </View>
          <Text style={[styles.cashHint, { color: theme.textSecondary }]}>Para në dorë</Text>
        </Card>

        {canStart ? (
          <Button
            title="Nis dërgesën"
            loading={busy}
            onPress={() => void handleStartDelivery()}
            style={styles.actionBtn}
          />
        ) : null}

        {canDeliver ? (
          <Button
            title="Shëno si të dorëzuar"
            loading={busy}
            onPress={() => void handleMarkDelivered()}
            style={styles.actionBtn}
          />
        ) : null}

        {status === 'delivered' ? (
          <Text style={[styles.done, { color: theme.success }]}>Kjo porosi është përfunduar.</Text>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: spacing.md, paddingBottom: spacing.xl },
  code: { fontWeight: typography.weight.bold, fontSize: typography.size.body, marginBottom: spacing.xxs },
  statusTitle: { fontSize: typography.size.subtitle, fontWeight: typography.weight.bold, marginBottom: spacing.sm },
  sectionCard: { marginBottom: spacing.md, gap: spacing.xs },
  section: { fontWeight: typography.weight.bold, fontSize: typography.size.body, marginBottom: spacing.xxs },
  line: { fontSize: typography.size.small, lineHeight: 20 },
  instructions: { fontSize: typography.size.small, lineHeight: 20, fontStyle: 'italic', marginTop: spacing.xs },
  phoneRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexWrap: 'wrap' },
  phoneText: { flex: 1 },
  phoneBtn: { paddingHorizontal: spacing.md },
  itemRow: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm, marginBottom: spacing.sm },
  itemMain: { flex: 1 },
  itemName: { fontSize: typography.size.small },
  itemNote: { fontSize: typography.size.small, fontWeight: typography.weight.bold, marginTop: spacing.xxs },
  itemPrice: { fontSize: typography.size.small, fontWeight: typography.weight.semibold },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  totalLabel: { fontSize: typography.size.body, fontWeight: typography.weight.bold },
  cashHint: { fontSize: typography.size.caption, marginTop: spacing.xxs },
  actionBtn: { marginBottom: spacing.sm },
  trackingRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  trackingActive: { fontSize: typography.size.small, fontWeight: typography.weight.semibold },
  settingsBtn: { marginTop: spacing.sm },
  done: { textAlign: 'center', fontWeight: typography.weight.bold, marginTop: spacing.md },
});