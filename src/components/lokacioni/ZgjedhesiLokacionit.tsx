import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import KosovaMap from '@/components/harta/KosovaMap';
import Banner from '@/components/ui/Banner';
import Button from '@/components/ui/Button';
import OfflineBanner from '@/components/ui/OfflineBanner';
import { gjejVendndodhjenTime, openLocationSettings } from '@/lib/lokacioni/gps';
import { searchAddress, type GeocodingResult, reverseGeocode } from '@/lib/lokacioni/geoapify';
import { KOSOVA_CENTER, type LatLng } from '@/lib/lokacioni/kosova';
import { vendosZgjedhjenCheckout } from '@/lib/lokacioni/zgjedhja-e-dorezimit';
import { radius, spacing, typography, useTheme } from '@/theme';

type Props = {
  initialPin?: LatLng | null;
};

export default function ZgjedhesiLokacionit({ initialPin }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  const startPin = useMemo<LatLng>(
    () => initialPin ?? { lat: KOSOVA_CENTER.lat, lng: KOSOVA_CENTER.lng },
    [initialPin]
  );

  const [selectedPin, setSelectedPin] = useState<LatLng>(startPin);
  const [flyToTarget, setFlyToTarget] = useState<LatLng | null>(null);
  const [searchText, setSearchText] = useState('');
  const [searchResults, setSearchResults] = useState<GeocodingResult[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const [geocoding, setGeocoding] = useState(false);
  const [previewAddress, setPreviewAddress] = useState<string | null>(null);
  const [previewVisible, setPreviewVisible] = useState(false);
  const [geocodeError, setGeocodeError] = useState<string | null>(null);

  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [gpsCanOpenSettings, setGpsCanOpenSettings] = useState(false);

  const mountedRef = useRef(true);
  const geocodeRequestRef = useRef(0);
  const searchRequestRef = useRef(0);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const geocodePin = useCallback((lat: number, lng: number) => {
    if (!mountedRef.current) return;
    const requestId = ++geocodeRequestRef.current;
    setPreviewAddress(null);
    setGeocoding(true);
    setGeocodeError(null);
    setPreviewVisible(false);
    void reverseGeocode(lat, lng)
      .then(result => {
        if (!mountedRef.current || requestId !== geocodeRequestRef.current) return;
        setPreviewAddress(result.formatted);
        setPreviewVisible(true);
      })
      .catch(err => {
        if (!mountedRef.current || requestId !== geocodeRequestRef.current) return;
        setPreviewAddress(null);
        setGeocodeError(err instanceof Error ? err.message : 'Adresa nuk u gjet.');
      })
      .finally(() => {
        if (!mountedRef.current || requestId !== geocodeRequestRef.current) return;
        setGeocoding(false);
      });
  }, []);

  const onPinMove = useCallback(
    (lat: number, lng: number) => {
      setSelectedPin({ lat, lng });
      setFlyToTarget(null);
      setGpsError(null);
      geocodePin(lat, lng);
    },
    [geocodePin]
  );

  const onSearchChange = useCallback((text: string) => {
    const requestId = ++searchRequestRef.current;
    setSearchText(text);
    setSearchError(null);
    if (text.trim().length < 3) {
      setSearchResults([]);
      setSearchLoading(false);
      return;
    }
    setSearchLoading(true);
    void searchAddress(text)
      .then(results => {
        if (!mountedRef.current || requestId !== searchRequestRef.current) return;
        setSearchResults(results);
      })
      .catch(() => {
        if (!mountedRef.current || requestId !== searchRequestRef.current) return;
        setSearchResults([]);
        setSearchError('Kërkimi i adresës dështoi. Kontrollo internetin dhe provo përsëri.');
      })
      .finally(() => {
        if (!mountedRef.current || requestId !== searchRequestRef.current) return;
        setSearchLoading(false);
      });
  }, []);

  const onSelectSearchResult = useCallback(
    (result: GeocodingResult) => {
      geocodeRequestRef.current += 1;
      searchRequestRef.current += 1;
      setGeocoding(false);
      setSearchLoading(false);
      Keyboard.dismiss();
      setSearchText(result.formatted);
      setSearchResults([]);
      const pin = { lat: result.lat, lng: result.lng };
      setSelectedPin(pin);
      setFlyToTarget(pin);
      setPreviewAddress(result.formatted);
      setPreviewVisible(true);
      setGeocodeError(null);
    },
    []
  );

  const onGpsPress = useCallback(() => {
    setGpsLoading(true);
    setGpsError(null);
    setGpsCanOpenSettings(false);
    void gjejVendndodhjenTime()
      .then(result => {
        if (!mountedRef.current) return;
        if (!result.ok) {
          setGpsError(result.message);
          setGpsCanOpenSettings(result.canOpenSettings === true);
          return;
        }
        const pin = { lat: result.lat, lng: result.lng };
        setSelectedPin(pin);
        setFlyToTarget(pin);
        geocodePin(result.lat, result.lng);
      })
      .finally(() => {
        if (mountedRef.current) setGpsLoading(false);
      });
  }, [geocodePin]);

  const onConfirm = useCallback(() => {
    if (!previewAddress?.trim()) return;
    vendosZgjedhjenCheckout({
      lat: selectedPin.lat,
      lng: selectedPin.lng,
      address: previewAddress,
    });
    router.back();
  }, [previewAddress, selectedPin.lat, selectedPin.lng]);

  const onNdrysho = useCallback(() => {
    setPreviewVisible(false);
  }, []);

  return (
    <View style={[styles.root, { backgroundColor: theme.background, paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Mbyll"
          onPress={() => router.back()}
          style={[styles.iconBtn, { backgroundColor: theme.surface }]}
        >
          <Ionicons name="close" size={22} color={theme.text} />
        </Pressable>
        <Text style={[styles.title, { color: theme.text }]}>Adresa e dërgesës</Text>
        <View style={styles.headerSpacer} />
      </View>

      <OfflineBanner />

      <View style={[styles.searchWrap, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Ionicons name="search" size={20} color={theme.textSecondary} />
        <TextInput
          accessibilityLabel="Kërko adresën"
          value={searchText}
          onChangeText={onSearchChange}
          placeholder="Kërko qytetin ose adresën në Kosovë"
          placeholderTextColor={theme.textSecondary}
          style={[styles.searchInput, { color: theme.text }]}
          returnKeyType="search"
        />
        {searchLoading ? <ActivityIndicator size="small" color={theme.primaryStrong} /> : null}
      </View>

      {searchError ? (
        <Banner
          variant="error"
          message={searchError}
          actionLabel="Provo përsëri"
          onAction={() => onSearchChange(searchText)}
        />
      ) : null}

      {searchResults.length > 0 ? (
        <View style={[styles.resultsList, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <FlatList
            keyboardShouldPersistTaps="handled"
            data={searchResults}
            keyExtractor={(item, index) => `${item.lat},${item.lng}-${index}`}
            renderItem={({ item }) => (
              <Pressable
                accessibilityRole="button"
                onPress={() => onSelectSearchResult(item)}
                style={[styles.resultRow, { borderBottomColor: theme.border }]}
              >
                <Text style={[styles.resultText, { color: theme.text }]} numberOfLines={2}>
                  {item.formatted}
                </Text>
              </Pressable>
            )}
          />
        </View>
      ) : null}

      <View style={styles.mapWrap}>
        <KosovaMap
          selectedPin={selectedPin}
          flyToTarget={flyToTarget}
          onPinMove={onPinMove}
          style={styles.map}
        />
      </View>

      <View style={[styles.gpsRow, { paddingBottom: Math.max(insets.bottom, spacing.sm) }]}>
        <Button
          title="Gjej vendndodhjen time"
          icon="locate-outline"
          variant="secondary"
          loading={gpsLoading}
          disabled={gpsLoading || geocoding}
          onPress={onGpsPress}
          style={styles.gpsBtn}
        />
        {gpsError ? (
          <View style={styles.gpsErrorBlock}>
            <Text style={[styles.gpsErrorText, { color: theme.error }]}>{gpsError}</Text>
            {gpsCanOpenSettings ? (
              <Pressable accessibilityRole="button" onPress={openLocationSettings} style={styles.settingsBtn}>
                <Text style={[styles.settingsLink, { color: theme.primaryStrong }]}>Hap Cilësimet</Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}

        {geocoding ? (
          <View style={styles.previewRow}>
            <ActivityIndicator size="small" color={theme.primaryStrong} />
            <Text style={[styles.previewHint, { color: theme.textSecondary }]}>
              Po kërkohet adresa…
            </Text>
          </View>
        ) : null}

        {geocodeError ? <Text style={[styles.geocodeError, { color: theme.error }]}>{geocodeError}</Text> : null}

        {previewVisible && previewAddress ? (
          <View style={[styles.previewCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[styles.previewLabel, { color: theme.textSecondary }]}>Adresa e zgjedhur</Text>
            <Text style={[styles.previewAddress, { color: theme.text }]}>{previewAddress}</Text>
            <View style={styles.previewActions}>
              <Button title="Konfirmo" onPress={onConfirm} style={styles.previewBtn} />
              <Button title="Ndrysho" variant="secondary" onPress={onNdrysho} style={styles.previewBtn} />
            </View>
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
  },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: radius.round,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    flex: 1,
    textAlign: 'center',
    fontSize: typography.size.subtitle,
    fontWeight: typography.weight.extraBold,
  },
  headerSpacer: { width: 44 },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginHorizontal: spacing.md,
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.md,
    minHeight: 56,
    borderRadius: radius.medium,
    borderWidth: 1,
  },
  searchInput: { flex: 1, fontSize: typography.size.body, paddingVertical: spacing.sm },
  resultsList: {
    marginHorizontal: spacing.md,
    marginBottom: spacing.sm,
    maxHeight: 160,
    borderRadius: radius.medium,
    borderWidth: 1,
    overflow: 'hidden',
  },
  resultRow: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  resultText: { fontSize: typography.size.body },
  mapWrap: {
    flex: 1,
    marginHorizontal: spacing.md,
    borderRadius: radius.large,
    overflow: 'hidden',
    minHeight: 200,
  },
  map: { flex: 1 },
  gpsRow: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    gap: spacing.sm,
  },
  gpsBtn: { width: '100%' },
  gpsErrorBlock: { gap: spacing.xs },
  gpsErrorText: { fontSize: typography.size.small },
  settingsBtn: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  settingsLink: { fontSize: typography.size.small, fontWeight: typography.weight.bold },
  previewRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  previewHint: { fontSize: typography.size.small },
  geocodeError: { fontSize: typography.size.small },
  previewCard: {
    borderWidth: 1,
    borderRadius: radius.large,
    padding: spacing.md,
    gap: spacing.sm,
  },
  previewLabel: { fontSize: typography.size.small, fontWeight: typography.weight.medium },
  previewAddress: { fontSize: typography.size.body, lineHeight: 22 },
  previewActions: { flexDirection: 'row', gap: spacing.sm },
  previewBtn: { flex: 1 },
});