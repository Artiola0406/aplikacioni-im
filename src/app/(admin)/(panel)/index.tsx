import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { shpjegoGabiminSupabase } from '@/auth/hyrja';
import KartaPorosisePritje from '@/components/KartaPorosisePritje';
import { Card, OfflineBanner, Skeleton, StateView } from '@/components/ui';
import { useNetworkState } from '@/hooks/use-network-state';
import { useRestorantin } from '@/hooks/use-restorantin';
import { useFilloPergatitjen } from '@/hooks/useFilloPergatitjen';
import { meMbrojtje } from '@/lib/me-mbrojtje';
import { getPendingOrders } from '@/lib/orders';
import { getRestaurantSettings, setRestaurantOpen } from '@/lib/restaurant';
import { supabase } from '@/lib/supabase';
import { radius, spacing, typography, useTheme } from '@/theme';
import type { OrderRow } from '@/types';

const PENDING_PREVIEW_COUNT = 3;

export default function AdminDashboardScreen() {
  const theme = useTheme();
  const { isConnected } = useNetworkState();
  const { patchSettings } = useRestorantin();
  const [counts, setCounts] = useState<{ products: number; pendingOrders: number } | null>(null);
  const [pending, setPending] = useState<OrderRow[]>([]);
  const [isOpen, setIsOpen] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toggling, setToggling] = useState(false);

  const load = useCallback(async (showLoading: boolean) => {
    if (showLoading) setLoading(true);
    setError(null);

    const [productsRes, pendingRes, settingsRes] = await Promise.all([
      supabase.from('products').select('*', { count: 'exact', head: true }),
      getPendingOrders(PENDING_PREVIEW_COUNT),
      getRestaurantSettings(),
    ]);

    if (productsRes.error || !pendingRes.ok) {
      setError(
        !pendingRes.ok ? pendingRes.error : shpjegoGabiminSupabase(productsRes.error?.message ?? '')
      );
      setCounts(null);
      setIsOpen(null);
      setLoading(false);
      return;
    }

    if (!settingsRes.ok) {
      setError(settingsRes.message);
      setCounts(null);
      setIsOpen(null);
      setLoading(false);
      return;
    }

    setCounts({
      products: productsRes.count ?? 0,
      pendingOrders: pendingRes.total,
    });
    setPending(pendingRes.orders);
    setIsOpen(settingsRes.settings.is_open);
    setLoading(false);
  }, []);

  const loadSafely = useCallback(
    (showLoading: boolean) =>
      meMbrojtje(() => load(showLoading), { onGabim: setError, onFund: () => setLoading(false) }),
    [load]
  );

  useFocusEffect(
    useCallback(() => {
      void loadSafely(true);
    }, [loadSafely])
  );

  const reloadSilently = useCallback(() => void loadSafely(false), [loadSafely]);
  const { startingId, startPreparing } = useFilloPergatitjen(reloadSilently);

  const applyOpenState = useCallback(
    async (open: boolean) => {
      setToggling(true);
      await meMbrojtje(
        async () => {
          const result = await setRestaurantOpen(open);
          if (!result.ok) {
            Alert.alert('Gabim', result.message);
            return;
          }
          setIsOpen(open);
          patchSettings({ is_open: open });
        },
        { onGabim: message => Alert.alert('Gabim', message), onFund: () => setToggling(false) }
      );
    },
    [patchSettings]
  );

  const onToggleRestaurant = useCallback(() => {
    if (isOpen === null || toggling) return;

    if (isOpen) {
      Alert.alert(
        'Mbyll restorantin',
        'Klientët nuk do të mund të bëjnë porosi të reja derisa ta hapësh përsëri. Vazhdo?',
        [
          { text: 'Jo', style: 'cancel' },
          {
            text: 'Po, mbylle',
            style: 'destructive',
            onPress: () => void applyOpenState(false),
          },
        ]
      );
      return;
    }

    void applyOpenState(true);
  }, [applyOpenState, isOpen, toggling]);

  const stats = [
    {
      icon: 'time-outline',
      value: counts?.pendingOrders ?? 0,
      label: 'Porosi në pritje',
      onPress: () => router.navigate('/(admin)/(panel)/orders'),
    },
    {
      icon: 'fast-food-outline',
      value: counts?.products ?? 0,
      label: 'Produkte',
      onPress: () => router.navigate('/(admin)/(panel)/products'),
    },
  ] as const;

  return (
    <View style={[styles.safe, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>Paneli</Text>
        <OfflineBanner />

        {loading ? (
          <View style={styles.skeletons} accessibilityLabel="Po ngarkohet paneli…">
            <Skeleton style={styles.skeletonStatus} />
            <Skeleton style={styles.skeletonStats} />
          </View>
        ) : error ? (
          <StateView
            illustration={isConnected ? 'gabim' : 'offline'}
            title={isConnected ? 'Paneli nuk u ngarkua' : 'Nuk ka internet'}
            description={error}
            action={{ label: 'Provo përsëri', onPress: () => void loadSafely(true) }}
          />
        ) : (
          <>
            <Card style={styles.status}>
              <Ionicons name="storefront" size={28} color={isOpen ? theme.success : theme.textSecondary} />
              <View style={styles.statusText}>
                <Text style={[styles.statusTitle, { color: theme.text }]}>
                  {isOpen ? 'Restoranti është i hapur' : 'Restoranti është i mbyllur'}
                </Text>
                <Text style={[styles.cardLabel, { color: theme.textSecondary }]}>
                  {isOpen ? 'Klientët mund të porosisin' : 'Klientët nuk mund të porosisin'}
                </Text>
              </View>
              <Switch
                value={Boolean(isOpen)}
                onValueChange={onToggleRestaurant}
                disabled={toggling || !isConnected}
                trackColor={{ false: theme.border, true: theme.success }}
                thumbColor={theme.onPrimary}
                accessibilityLabel={isOpen ? 'Mbyll restorantin' : 'Hap restorantin'}
              />
            </Card>

            <View style={styles.grid}>
              {stats.map(stat => (
                <Pressable
                  key={stat.label}
                  accessibilityRole="button"
                  onPress={stat.onPress}
                  style={styles.statPress}
                >
                  <Card style={styles.statCard}>
                    <Ionicons name={stat.icon} size={26} color={theme.primaryStrong} />
                    <Text style={[styles.cardValue, { color: theme.text }]}>{stat.value}</Text>
                    <Text style={[styles.cardLabel, { color: theme.textSecondary }]}>{stat.label}</Text>
                  </Card>
                </Pressable>
              ))}
            </View>

            {pending.length > 0 ? (
              <>
                <View style={styles.sectionHeader}>
                  <Text
                    accessibilityRole="header"
                    style={[styles.sectionTitle, { color: theme.text }]}
                  >
                    Kërkojnë veprim
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => router.navigate('/(admin)/(panel)/orders')}
                    style={styles.allButton}
                  >
                    <Text style={[styles.allLabel, { color: theme.primaryStrong }]}>Të gjitha</Text>
                  </Pressable>
                </View>
                {pending.map(order => (
                  <KartaPorosisePritje
                    key={order.id}
                    order={order}
                    startingId={startingId}
                    offline={!isConnected}
                    onStart={orderId => void startPreparing(orderId)}
                  />
                ))}
              </>
            ) : null}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: spacing.md, gap: spacing.md, flexGrow: 1 },
  title: { fontSize: typography.size.title, fontWeight: typography.weight.extraBold },
  skeletons: { gap: spacing.md },
  skeletonStatus: { height: 76, borderRadius: radius.large },
  skeletonStats: { height: 132, borderRadius: radius.large },
  status: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  statusText: { flex: 1, gap: spacing.xxs },
  statusTitle: { fontSize: typography.size.body, fontWeight: typography.weight.extraBold },
  grid: { flexDirection: 'row', gap: spacing.sm },
  statPress: { flex: 1 },
  statCard: { flexGrow: 1, gap: spacing.xs },
  cardValue: { fontSize: typography.size.title, fontWeight: typography.weight.extraBold },
  cardLabel: { fontSize: typography.size.small },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  sectionTitle: { flex: 1, fontSize: typography.size.subtitle, fontWeight: typography.weight.extraBold },
  allButton: { minHeight: 44, justifyContent: 'center' },
  allLabel: { fontSize: typography.size.body, fontWeight: typography.weight.bold },
});
