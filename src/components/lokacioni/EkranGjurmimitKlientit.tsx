import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import KosovaMap from '@/components/harta/KosovaMap';
import { Card } from '@/components/ui';
import { useConnectivity } from '@/hooks/useConnectivity';
import { useKlientiGjurmimKorrieri } from '@/hooks/useKlientiGjurmimKorrieri';
import { llogaritEtaTekstin } from '@/lib/lokacioni/eta-korrieri';
import { getDeliveryCoords } from '@/lib/lokacioni/porosi-lokacioni';
import { getStatusLabel } from '@/lib/order-status';
import { spacing, typography, useTheme } from '@/theme';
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

  const statusLabel = getStatusLabel(tracking.orderStatus, order.fulfillment_type);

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

  const subtitle = tracking.trackingEnded
    ? tracking.endMessage
    : tracking.waitingCourier
      ? 'Korrieri po niset…'
      : etaText;

  const showCourierOnMap =
    tracking.orderStatus === 'on_the_way' && !tracking.trackingEnded && tracking.courierPin;

  return (
    <View style={styles.wrap}>
      <Card style={styles.headerCard}>
        <Text style={[styles.statusTitle, { color: theme.text }]}>{statusLabel}</Text>
        {subtitle ? (
          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>{subtitle}</Text>
        ) : null}
        {!isOnline ? (
          <Text style={[styles.offline, { color: theme.accent }]}>
            Pa lidhje interneti. Pozicioni përditësohet kur kthehet lidhja.
          </Text>
        ) : null}
      </Card>

      {tracking.trackingEnded ? (
        <Card style={styles.endCard}>
          <Text style={[styles.endTitle, { color: theme.text }]}>
            {tracking.endMessage ?? 'Gjurmimi u mbyll'}
          </Text>
        </Card>
      ) : null}

      {clientPin ? (
        <View style={[styles.mapWrap, { borderColor: theme.border }]}>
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

      {order.delivery_address?.trim() ? (
        <Text style={[styles.address, { color: theme.textSecondary }]}>
          {order.delivery_address.trim()}
        </Text>
      ) : null}
    </View>
  );
}

export default function EkranGjurmimitKlientit({ order }: Props) {
  return <GjurmimPerPorosi key={order.id} order={order} />;
}

const styles = StyleSheet.create({
  wrap: { flex: 1, gap: spacing.sm },
  headerCard: { gap: spacing.xs },
  statusTitle: {
    fontSize: typography.size.subtitle,
    fontWeight: typography.weight.bold,
  },
  subtitle: {
    fontSize: typography.size.body,
    fontWeight: typography.weight.semibold,
  },
  offline: {
    fontSize: typography.size.small,
    marginTop: spacing.xxs,
  },
  endCard: { paddingVertical: spacing.md },
  endTitle: {
    fontSize: typography.size.body,
    fontWeight: typography.weight.bold,
    textAlign: 'center',
  },
  mapWrap: {
    flex: 1,
    minHeight: 280,
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
  },
  map: { flex: 1, minHeight: 280 },
  address: {
    fontSize: typography.size.small,
    paddingHorizontal: spacing.xxs,
    paddingBottom: spacing.sm,
  },
});