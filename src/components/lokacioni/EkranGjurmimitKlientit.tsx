import { router, type Href } from 'expo-router';
import { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import KosovaMap from '@/components/harta/KosovaMap';
import { Badge, Banner, Button, ListRow, ProgressSteps } from '@/components/ui';
import { useConnectivity } from '@/hooks/useConnectivity';
import { useKlientiGjurmimKorrieri } from '@/hooks/useKlientiGjurmimKorrieri';
import { formatEuro } from '@/lib';
import { llogaritEtaTekstin } from '@/lib/lokacioni/eta-korrieri';
import { getDeliveryCoords } from '@/lib/lokacioni/porosi-lokacioni';
import {
  formatOrderCode,
  getStatusBadgeTone,
  getStatusLabel,
  getStatusSteps,
} from '@/lib/order-status';
import { radius, shadows, spacing, typography, useTheme } from '@/theme';
import type { OrderRow } from '@/types';

type Props = {
  order: OrderRow;
};

function GjurmimPerPorosi({ order }: Props) {
  const theme = useTheme();
  const { isOnline } = useConnectivity();

  const clientPin = useMemo(
    () => getDeliveryCoords(order.delivery_lat, order.delivery_lng),
    [order.delivery_lat, order.delivery_lng]
  );

  const tracking = useKlientiGjurmimKorrieri({
    orderId: order.id,
    orderStatus: order.status,
    fulfillmentType: order.fulfillment_type,
    deliveryLat: order.delivery_lat,
    deliveryLng: order.delivery_lng,
  });

  const etaText = useMemo(() => {
    if (tracking.trackingEnded || !tracking.courierPin || !clientPin) {
      return null;
    }
    return llogaritEtaTekstin(
      tracking.courierPin.lat,
      tracking.courierPin.lng,
      clientPin.lat,
      clientPin.lng
    );
  }, [tracking.courierPin, tracking.trackingEnded, clientPin]);

  const showCourierOnMap =
    tracking.orderStatus === 'on_the_way' && !tracking.trackingEnded && tracking.courierPin;
  const steps = getStatusSteps(order.fulfillment_type);
  const openDetails = () => router.push(`/(tabs)/orders/${order.id}` as Href);

  return (
    <View style={styles.wrap}>
      {clientPin ? (
        <View style={styles.mapWrap}>
          <KosovaMap
            readOnly
            clientPin={clientPin}
            courierPin={showCourierOnMap ? tracking.courierPin : null}
            flyToTarget={clientPin}
            flyToZoom={14}
            style={styles.map}
          />
        </View>
      ) : null}

      <View style={[styles.sheet, shadows.medium, { backgroundColor: theme.surface }]}>
        <ScrollView contentContainerStyle={styles.sheetContent}>
          {!isOnline ? (
            <Banner variant="offline" title="Nuk ka internet" message="Pozicioni përditësohet kur kthehet lidhja." />
          ) : null}

          <View style={styles.head}>
            <View style={styles.headText}>
              {tracking.trackingEnded ? (
                <Text style={[styles.big, { color: theme.text }]}>
                  {tracking.endMessage ?? 'Gjurmimi u mbyll'}
                </Text>
              ) : tracking.waitingCourier ? (
                <Text style={[styles.big, { color: theme.text }]}>Korrieri po niset…</Text>
              ) : etaText ? (
                <>
                  <Text style={[styles.caption, { color: theme.textSecondary }]}>Koha e parashikuar</Text>
                  <Text style={[styles.big, { color: theme.text }]}>{etaText}</Text>
                </>
              ) : null}
            </View>
            <Badge
              label={getStatusLabel(tracking.orderStatus, order.fulfillment_type)}
              tone={getStatusBadgeTone(tracking.orderStatus)}
            />
          </View>

          {tracking.orderStatus === 'cancelled' ? null : (
            <ProgressSteps
              steps={steps.map(step => getStatusLabel(step, order.fulfillment_type))}
              currentIndex={Math.max(0, steps.indexOf(tracking.orderStatus))}
              showLabels
            />
          )}

          <View>
            {order.delivery_address?.trim() ? (
              <ListRow icon="location-outline" title="Adresa e dërgesës" subtitle={order.delivery_address.trim()} />
            ) : null}
            <ListRow
              divider
              icon="cash-outline"
              title={`${formatEuro(order.total_cents)} me para në dorë`}
              subtitle={`Porosia ${formatOrderCode(order.id)} · shiko detajet`}
              onPress={openDetails}
            />
          </View>

          {tracking.trackingEnded ? <Button title="Shiko porosinë" onPress={openDetails} /> : null}
        </ScrollView>
      </View>
    </View>
  );
}

export default function EkranGjurmimitKlientit({ order }: Props) {
  return <GjurmimPerPorosi key={order.id} order={order} />;
}

const styles = StyleSheet.create({
  wrap: { flex: 1, justifyContent: 'flex-end' },
  mapWrap: { flex: 1, minHeight: 200 },
  map: { flex: 1 },
  sheet: {
    maxHeight: '60%',
    borderTopLeftRadius: radius.extraLarge,
    borderTopRightRadius: radius.extraLarge,
  },
  sheetContent: { padding: spacing.md, gap: spacing.md },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  headText: { flex: 1 },
  caption: { fontSize: typography.size.small },
  big: { fontSize: typography.size.title, fontWeight: typography.weight.extraBold },
});
