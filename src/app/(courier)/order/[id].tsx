import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useFocusEffect, useLocalSearchParams, type Href } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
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
  Banner,
  Button,
  Card,
  ListRow,
  LoadingState,
  OfflineBanner,
  StateView,
} from '@/components/ui';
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
import { formatOrderCode } from '@/lib/order-status';
import { supabase } from '@/lib/supabase';
import { radius, shadows, spacing, typography, useTheme } from '@/theme';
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
    if (pollTimerRef.current) return;
    if (!focusedRef.current || !id) return;
    pollTimerRef.current = setInterval(() => {
      if (!focusedRef.current) return;
      void loadOrder(false);
    }, POLL_MS);
  }, [id, loadOrder]);

  useFocusEffect(
    useCallback(() => {
      if (!id) return;
      focusedRef.current = true;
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
          if (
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

  const backToList = () => router.navigate('/(courier)/(panel)' as Href);

  if (!id) {
    return (
      <SafeAreaView style={[styles.safe, styles.centered, { backgroundColor: theme.background }]}>
        <StateView
          illustration="nuk-u-gjet"
          title="Porosia nuk u gjet"
          action={{ label: 'Te porositë', onPress: backToList }}
        />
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
      <SafeAreaView style={[styles.safe, styles.centered, { backgroundColor: theme.background }]}>
        <StateView
          illustration={isConnected ? 'nuk-u-gjet' : 'offline'}
          title={isConnected ? 'Porosia nuk u ngarkua' : 'Nuk ka internet'}
          description={error ?? 'Porosia nuk u gjet.'}
          action={{ label: 'Provo përsëri', onPress: () => void loadOrder(true) }}
          secondaryAction={{ label: 'Te porositë', onPress: backToList }}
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
      <Stack.Screen options={{ title: `Porosia ${formatOrderCode(order.id)}` }} />
      <ScrollView contentContainerStyle={styles.content}>
        <OfflineBanner />
        {error && isConnected ? (
          <Banner
            variant="error"
            message={error}
            actionLabel="Provo përsëri"
            onAction={() => void loadOrder(false)}
          />
        ) : null}

        {isMine && status === 'on_the_way' && courierTracking.trackingActive ? (
          <View style={[styles.sharing, { backgroundColor: theme.successSurface }]}>
            <Ionicons name="navigate-circle" size={28} color={theme.success} />
            <View style={styles.flex}>
              <Text style={[styles.sharingTitle, { color: theme.success }]}>
                Po ndan lokacionin me klientin
              </Text>
              <Text style={[styles.line, { color: theme.textSecondary }]}>
                Mbaje aplikacionin të hapur gjatë dërgesës.
              </Text>
            </View>
          </View>
        ) : null}
        {isMine && status === 'on_the_way' && courierTracking.permissionBlocked ? (
          <Banner
            variant="warning"
            title="Klienti nuk po të sheh në hartë"
            message={courierTracking.permissionMessage ?? 'Dorëzimi vazhdon normalisht.'}
            actionLabel={courierTracking.canOpenSettings ? 'Hap Cilësimet' : undefined}
            onAction={courierTracking.canOpenSettings ? () => openLocationSettings() : undefined}
          />
        ) : null}
        {isMine && status === 'ready_for_delivery' ? (
          <Banner message="Gjurmimi nis kur porosia kalon në rrugë." />
        ) : null}
        {__DEV__ && isMine && status === 'on_the_way' ? (
          <Button
            title="Simulo lëvizjen"
            variant="ghost"
            size="sm"
            onPress={() => courierTracking.filloSimulimin?.()}
          />
        ) : null}

        <OrderStatusStepper status={status} fulfillmentType="delivery" />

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
          {!showLocationCard && order.delivery_address ? (
            <ListRow divider icon="location-outline" title={order.delivery_address} />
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
          <View style={[styles.totalRow, { borderTopColor: theme.border }]}>
            <View>
              <Text style={[styles.section, { color: theme.text }]}>Arkëto</Text>
              <Text style={[styles.line, { color: theme.textSecondary }]}>Para në dorë</Text>
            </View>
            <Text style={[styles.total, { color: theme.text }]}>{formatEuro(order.total_cents)}</Text>
          </View>
        </Card>

        {status === 'delivered' ? (
          <Text style={[styles.done, { color: theme.success }]}>Kjo porosi është përfunduar.</Text>
        ) : null}
      </ScrollView>

      {canStart || canDeliver ? (
        <View style={[styles.bottomBar, shadows.medium, { backgroundColor: theme.surface }]}>
          {canStart ? (
            <Button
              title="Nis dërgesën"
              icon="bicycle"
              loading={busy}
              disabled={!isConnected}
              onPress={() => void handleStartDelivery()}
            />
          ) : (
            <Button
              title="Shëno si të dorëzuar"
              icon="checkmark-circle"
              loading={busy}
              disabled={!isConnected}
              onPress={() => void handleMarkDelivered()}
            />
          )}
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
  sharing: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderRadius: radius.large, padding: spacing.md },
  sharingTitle: { fontSize: typography.size.body, fontWeight: typography.weight.extraBold },
  sectionCard: { gap: spacing.sm },
  section: { fontSize: typography.size.body, fontWeight: typography.weight.extraBold },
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
  instructions: { fontSize: typography.size.small, fontStyle: 'italic' },
  itemRow: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm },
  itemName: { fontSize: typography.size.body },
  itemNote: { fontSize: typography.size.small, fontWeight: typography.weight.bold, marginTop: spacing.xxs },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: spacing.sm,
    borderTopWidth: 1,
  },
  total: { fontSize: typography.size.title, fontWeight: typography.weight.extraBold },
  done: { textAlign: 'center', fontWeight: typography.weight.bold },
  bottomBar: {
    padding: spacing.md,
    borderTopLeftRadius: radius.large,
    borderTopRightRadius: radius.large,
  },
});
