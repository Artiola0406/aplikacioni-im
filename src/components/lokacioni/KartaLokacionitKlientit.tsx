import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import KosovaMap from '@/components/harta/KosovaMap';
import { Button, Card } from '@/components/ui';
import { openInGoogleMaps } from '@/lib/lokacioni/google-maps';
import { getDeliveryCoords } from '@/lib/lokacioni/porosi-lokacioni';
import { radius, spacing, typography, useTheme } from '@/theme';

type Props = {
  deliveryAddress: string | null | undefined;
  deliveryLat?: number | null;
  deliveryLng?: number | null;
};

const MAP_HEIGHT = 188;

export default function KartaLokacionitKlientit({
  deliveryAddress,
  deliveryLat,
  deliveryLng,
}: Props) {
  const theme = useTheme();

  const addressLine = deliveryAddress?.trim() ? deliveryAddress.trim() : 'Pa lokacion';
  const clientPin = useMemo(
    () => getDeliveryCoords(deliveryLat, deliveryLng),
    [deliveryLat, deliveryLng]
  );

  return (
    <Card style={styles.card}>
      <Text style={[styles.title, { color: theme.text }]}>Lokacioni i klientit</Text>
      <Text style={[styles.address, { color: theme.textSecondary }]}>{addressLine}</Text>
      {clientPin ? (
        <>
          <View style={[styles.mapWrap, { borderColor: theme.border }]}>
            <KosovaMap
              readOnly
              clientPin={clientPin}
              flyToTarget={clientPin}
              flyToZoom={15}
              style={styles.map}
            />
          </View>
          <Button
            title="Hap në Google Maps"
            variant="secondary"
            onPress={() => {
              if (clientPin) void openInGoogleMaps(clientPin.lat, clientPin.lng);
            }}
          />
        </>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: spacing.md, gap: spacing.sm },
  title: { fontWeight: typography.weight.bold, fontSize: typography.size.body },
  address: { fontSize: typography.size.small, lineHeight: 20 },
  mapWrap: {
    height: MAP_HEIGHT,
    borderRadius: radius.medium,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
  },
  map: { flex: 1, minHeight: MAP_HEIGHT },
});