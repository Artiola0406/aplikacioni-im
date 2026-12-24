import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import GjendjaGabim from '@/components/GjendjaGabim';
import EkranGjurmimitKlientit from '@/components/lokacioni/EkranGjurmimitKlientit';
import { LoadingState } from '@/components/ui';
import { mundTeGjurmojePorosine } from '@/lib/lokacioni/porosi-lokacioni';
import { meMbrojtje } from '@/lib/me-mbrojtje';
import { getOrder } from '@/lib/orders';
import { spacing, useTheme } from '@/theme';
import type { OrderRow } from '@/types';

function normalizeId(raw: string | string[] | undefined): string | undefined {
  if (raw === undefined) return undefined;
  return Array.isArray(raw) ? raw[0] : raw;
}

export default function GjurmoPorosineScreen() {
  const theme = useTheme();
  const { id: idParam } = useLocalSearchParams<{ id: string | string[] }>();
  const id = normalizeId(idParam);

  const [order, setOrder] = useState<OrderRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const mountedRef = useRef(true);
  const requestGenRef = useRef(0);

  const loadOrder = useCallback(async () => {
    if (!id) return;

    const gen = ++requestGenRef.current;
    const result = await getOrder(id);
    if (!mountedRef.current || gen !== requestGenRef.current) return;

    if (!result.ok) {
      setError(result.error);
      setOrder(null);
      return;
    }

    setError(null);
    setOrder(result.order);
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      mountedRef.current = true;
      setLoading(true);
      void meMbrojtje(loadOrder, {
        onGabim: message => {
          if (mountedRef.current) setError(message);
        },
        onFund: () => {
          if (mountedRef.current) setLoading(false);
        },
      });
      return () => {
        mountedRef.current = false;
        requestGenRef.current += 1;
      };
    }, [loadOrder])
  );

  if (!id) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
        <GjendjaGabim message="Porosia nuk u gjet." />
      </SafeAreaView>
    );
  }

  if (loading) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
        <LoadingState label="Po ngarkohet gjurmimi..." />
      </SafeAreaView>
    );
  }

  if (error || !order) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
        <GjendjaGabim message={error ?? 'Porosia nuk u gjet.'} onRetry={() => void loadOrder()} />
      </SafeAreaView>
    );
  }

  if (!mundTeGjurmojePorosine(order)) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
        <GjendjaGabim message="Gjurmimi është i disponueshëm vetëm për porosi dërgese në rrugë me adresë në hartë." />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]} edges={['bottom']}>
      <View style={styles.content}>
        <EkranGjurmimitKlientit order={order} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  content: {
    flex: 1,
    padding: spacing.md,
    paddingBottom: spacing.md,
  },
});