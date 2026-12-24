import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { shpjegoGabiminSupabase } from '@/auth/hyrja';
import { Button, Card, ErrorState, LoadingState } from '@/components/ui';
import { useRestorantin } from '@/hooks/use-restorantin';
import { meMbrojtje } from '@/lib/me-mbrojtje';
import { getRestaurantSettings, setRestaurantOpen } from '@/lib/restaurant';
import { supabase } from '@/lib/supabase';
import { spacing, typography, useTheme } from '@/theme';

export default function AdminDashboardScreen() {
  const theme = useTheme();
  const { patchSettings } = useRestorantin();
  const [counts, setCounts] = useState<{ products: number; pendingOrders: number } | null>(null);
  const [isOpen, setIsOpen] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toggling, setToggling] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);

    const [productsRes, pendingRes, settingsRes] = await Promise.all([
      supabase.from('products').select('*', { count: 'exact', head: true }),
      supabase
        .from('orders')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'pending'),
      getRestaurantSettings(),
    ]);

    if (productsRes.error || pendingRes.error) {
      const msg = shpjegoGabiminSupabase(
        productsRes.error?.message ?? pendingRes.error?.message ?? ''
      );
      setError(msg);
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
      pendingOrders: pendingRes.count ?? 0,
    });
    setIsOpen(settingsRes.settings.is_open);
    setLoading(false);
  }, []);

  const loadSafely = useCallback(
    () => meMbrojtje(load, { onGabim: setError, onFund: () => setLoading(false) }),
    [load]
  );

  useFocusEffect(
    useCallback(() => {
      void loadSafely();
    }, [loadSafely])
  );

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

  return (
    <View style={[styles.safe, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.title, { color: theme.text }]}>Paneli</Text>

        {loading ? (
          <LoadingState label="Po ngarkohet paneli..." />
        ) : error ? (
          <ErrorState message={error} onRetry={() => void loadSafely()} />
        ) : (
          <>
            <View style={styles.grid}>
              <Card style={styles.statCard}>
                <Text style={[styles.cardValue, { color: theme.text }]}>
                  {counts?.pendingOrders ?? 0}
                </Text>
                <Text style={[styles.cardLabel, { color: theme.textSecondary }]}>
                  Porosi në pritje
                </Text>
              </Card>
              <Card style={styles.statCard}>
                <Text style={[styles.cardValue, { color: theme.text }]}>
                  {counts?.products ?? 0}
                </Text>
                <Text style={[styles.cardLabel, { color: theme.textSecondary }]}>Produkte</Text>
              </Card>
            </View>

            <Button
              title={isOpen ? 'Restoranti është i hapur' : 'Restoranti është i mbyllur'}
              variant={isOpen ? 'primary' : 'secondary'}
              onPress={onToggleRestaurant}
              loading={toggling}
              style={styles.toggleBtn}
            />
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: spacing.md, gap: spacing.md, flexGrow: 1 },
  title: { fontSize: typography.size.title, fontWeight: typography.weight.bold },
  grid: { flexDirection: 'row', gap: spacing.sm },
  statCard: { flex: 1, alignItems: 'center', gap: spacing.xxs },
  cardValue: { fontSize: typography.size.title, fontWeight: typography.weight.bold },
  cardLabel: { fontSize: typography.size.small, textAlign: 'center' },
  toggleBtn: { marginTop: spacing.sm },
});