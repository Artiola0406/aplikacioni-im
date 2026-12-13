import { router, useFocusEffect } from 'expo-router';
import { useBottomTabBarHeight } from 'expo-router/build/layouts/Tabs';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { RealtimeChannel } from '@supabase/supabase-js';

import { shpjegoGabiminSupabase } from '@/auth/hyrja';
import GjendjaBosh from '@/components/GjendjaBosh';
import GjendjaGabim from '@/components/GjendjaGabim';
import { Badge, Banner, Button, Card } from '@/components/ui';
import { formatMoney } from '@/config/restaurant';
import { useAuth } from '@/context/auth-context';
import { supabase } from '@/lib/supabase';
import { radius, spacing, typography, useTheme } from '@/theme';
import { ORDER_STATUS_LABELS, type OrderRow } from '@/types';

export default function MyOrdersScreen() {
  const theme = useTheme();
  const tabBarHeight = useBottomTabBarHeight();
  const { isAuthenticated, user, loading: authLoading } = useAuth();
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [realtimeHint, setRealtimeHint] = useState<string | null>(null);
  const focusedRef = useRef(false);
  const requestIdRef = useRef(0);
  const userId = user?.id ?? null;

  const loadOrders = useCallback(async (showLoading: boolean) => {
    if (!focusedRef.current) return;
    if (!userId) {
      setOrders([]);
      setLoading(false);
      return;
    }

    const requestId = ++requestIdRef.current;
    if (showLoading) setLoading(true);
    else setRefreshing(true);

    try {
      const { data, error: dbError } = await supabase
        .from('orders')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (!focusedRef.current || requestId !== requestIdRef.current) return;
      if (dbError) {
        setError(shpjegoGabiminSupabase(dbError.message));
      } else {
        setError(null);
        setOrders((data ?? []) as OrderRow[]);
      }
    } catch (loadError) {
      if (!focusedRef.current || requestId !== requestIdRef.current) return;
      setError(
        shpjegoGabiminSupabase(
          loadError instanceof Error ? loadError.message : 'Gabim i papritur në rrjet.'
        )
      );
    } finally {
      if (focusedRef.current && requestId === requestIdRef.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      focusedRef.current = true;
      if (!isAuthenticated || !userId) {
        setOrders([]);
        setLoading(false);
        return () => {
          focusedRef.current = false;
        };
      }

      setRealtimeHint(null);
      void loadOrders(true);
      const channel: RealtimeChannel = supabase
        .channel(`customer-orders-list-${userId}-${Date.now()}`)
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'orders', filter: `user_id=eq.${userId}` },
          () => {
            void loadOrders(false);
          }
        )
        .subscribe(status => {
          if (!focusedRef.current) return;
          if (status === 'SUBSCRIBED') {
            setRealtimeHint(null);
            void loadOrders(false);
          }
          if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
            setRealtimeHint('Përditësimi automatik nuk është i disponueshëm. Rifresko listën manualisht.');
          }
        });

      return () => {
        focusedRef.current = false;
        requestIdRef.current += 1;
        void supabase.removeChannel(channel);
      };
    }, [isAuthenticated, loadOrders, userId])
  );

  if (authLoading) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={theme.primary} />
        </View>
      </SafeAreaView>
    );
  }

  if (!isAuthenticated) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
        <View style={[styles.container, { paddingBottom: tabBarHeight + spacing.md }]}>
          <Text style={[styles.title, { color: theme.text }]}>Porositë e mia</Text>
          <Card style={styles.card}>
            <Text style={{ color: theme.textSecondary }}>Hyr për të parë porositë e tua.</Text>
            <Button title="Hyr" onPress={() => router.push('/login')} />
          </Card>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <View style={[styles.container, { paddingBottom: tabBarHeight + spacing.md }]}>
        <Text style={[styles.title, { color: theme.text }]}>Porositë e mia</Text>
        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={theme.primary} />
            <Text style={{ color: theme.textSecondary }}>Po ngarkohen porositë...</Text>
          </View>
        ) : error ? (
          <GjendjaGabim message={error} onRetry={() => void loadOrders(true)} />
        ) : (
          <FlatList
            data={orders}
            keyExtractor={item => item.id}
            refreshing={refreshing}
            onRefresh={() => void loadOrders(false)}
            ListHeaderComponent={
              <View style={styles.listHeader}>
                <Pressable onPress={() => void loadOrders(false)} disabled={refreshing}>
                  <Text style={[styles.refresh, { color: theme.primary }]}>Rifresko porositë</Text>
                </Pressable>
                {realtimeHint ? <Banner message={realtimeHint} variant="warning" /> : null}
              </View>
            }
            ListEmptyComponent={
              <GjendjaBosh
                title="Nuk ke porosi ende."
                description="Porositë e tua do të shfaqen këtu."
              />
            }
            renderItem={({ item }) => (
              <Pressable
                style={[styles.orderCard, { backgroundColor: theme.surface, borderColor: theme.border }]}
                onPress={() => router.push({ pathname: '/order/[id]', params: { id: item.id } })}
              >
                <View style={styles.row}>
                  <Text style={[styles.orderId, { color: theme.text }]}>#{item.id.slice(0, 8).toUpperCase()}</Text>
                  <Badge label={ORDER_STATUS_LABELS[item.status]} tone="primary" />
                </View>
                <Text style={{ color: theme.textSecondary }}>{new Date(item.created_at).toLocaleString('sq-AL')}</Text>
                <Text style={[styles.total, { color: theme.text }]}>{formatMoney(item.total_cents)}</Text>
              </Pressable>
            )}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  container: { flex: 1, padding: spacing.md },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  listHeader: { marginBottom: spacing.sm, gap: spacing.sm },
  refresh: { fontWeight: '700', paddingVertical: spacing.sm },
  title: { fontSize: typography.size.title, fontWeight: '800', marginBottom: spacing.md },
  card: { gap: spacing.md },
  orderCard: { borderWidth: StyleSheet.hairlineWidth, borderRadius: radius.large, padding: spacing.md, marginBottom: spacing.sm },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.xs },
  orderId: { fontWeight: '800' },
  total: { marginTop: spacing.sm, fontSize: 18, fontWeight: '800' },
});