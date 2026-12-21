import { Redirect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import KosovaMap from '@/components/harta/KosovaMap';
import { reverseGeocode } from '@/lib/lokacioni/geoapify';
import { KOSOVA_CENTER, type LatLng } from '@/lib/lokacioni/kosova';
import { spacing, typography, useTheme } from '@/theme';

export default function DevHartaScreen() {
  const theme = useTheme();
  const [selectedPin, setSelectedPin] = useState<LatLng>({
    lat: KOSOVA_CENTER.lat,
    lng: KOSOVA_CENTER.lng,
  });
  const [address, setAddress] = useState<string | null>(null);
  const [addressError, setAddressError] = useState<string | null>(null);
  const [geocoding, setGeocoding] = useState(false);

  const onPinMove = useCallback((lat: number, lng: number) => {
    setSelectedPin({ lat, lng });
    setGeocoding(true);
    setAddressError(null);
    void reverseGeocode(lat, lng)
      .then(result => {
        setAddress(result.formatted);
      })
      .catch(err => {
        setAddress(null);
        setAddressError(err instanceof Error ? err.message : 'Gabim gjatë kërkimit të adresës.');
      })
      .finally(() => {
        setGeocoding(false);
      });
  }, []);

  if (!__DEV__) {
    return <Redirect href="/" />;
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]} edges={['top', 'bottom']}>
      <Text style={[styles.title, { color: theme.text }]}>Provë harte</Text>
      <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
        Zvarrit pin-in portokalli për të testuar hartën dhe kthimin e adresës.
      </Text>

      <View style={styles.mapWrap}>
        <KosovaMap selectedPin={selectedPin} onPinMove={onPinMove} style={styles.map} />
      </View>

      <View style={styles.coords}>
        <Text style={[styles.coordsLabel, { color: theme.textSecondary }]}>Koordinatat</Text>
        <Text style={[styles.coordsValue, { color: theme.text }]}>
          {selectedPin.lat.toFixed(5)}, {selectedPin.lng.toFixed(5)}
        </Text>
      </View>

      {geocoding ? (
        <View style={styles.addressRow}>
          <ActivityIndicator size="small" color={theme.primary} />
          <Text style={[styles.addressText, { color: theme.textSecondary }]}>Po kërkohet adresa…</Text>
        </View>
      ) : addressError ? (
        <Text style={[styles.addressError, { color: theme.error }]}>{addressError}</Text>
      ) : address ? (
        <Text style={[styles.addressText, { color: theme.text }]}>{address}</Text>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, paddingHorizontal: spacing.md },
  title: {
    fontSize: typography.size.title,
    fontWeight: typography.weight.bold,
    marginBottom: spacing.xs,
  },
  subtitle: {
    fontSize: typography.size.small,
    marginBottom: spacing.sm,
  },
  mapWrap: {
    flex: 1,
    borderRadius: 12,
    overflow: 'hidden',
    minHeight: 280,
  },
  map: { flex: 1 },
  coords: { marginTop: spacing.sm, gap: spacing.xs },
  coordsLabel: { fontSize: typography.size.small },
  coordsValue: { fontSize: typography.size.body, fontWeight: typography.weight.medium },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  addressText: { fontSize: typography.size.body, marginTop: spacing.sm },
  addressError: { fontSize: typography.size.body, marginTop: spacing.sm },
});