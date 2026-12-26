import { router, useFocusEffect, useLocalSearchParams, type Href } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import EkranGjurmimitKlientit from '@/components/lokacioni/EkranGjurmimitKlientit';
import { LoadingState, StateView } from '@/components/ui';
import { mundTeGjurmojePorosine } from '@/lib/lokacioni/porosi-lokacioni';
import { meMbrojtje } from '@/lib/me-mbrojtje';
import { getOrder } from '@/lib/orders';
import { useTheme } from '@/theme';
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

  const backToOrders = () => router.navigate('/(tabs)/orders');

  if (!id) {
    return (
      <SafeAreaView style={[styles.safeArea, styles.centered, { backgroundColor: theme.background }]}>
        <StateView
          illustration="nuk-u-gjet"
          title="Porosia nuk u gjet"
          action={{ label: 'Te porositë e mia', onPress: backToOrders }}
        />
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
      <SafeAreaView style={[styles.safeArea, styles.centered, { backgroundColor: theme.background }]}>
        <StateView
          illustration="gabim"
          title="Gjurmimi nuk u ngarkua"
          description={error ?? 'Porosia nuk u gjet.'}
          action={{ label: 'Provo përsëri', onPress: () => void loadOrder() }}
          secondaryAction={{ label: 'Te porositë e mia', onPress: backToOrders }}
        />
      </SafeAreaView>
    );
  }

  if (!mundTeGjurmojePorosine(order)) {
    return (
      <SafeAreaView style={[styles.safeArea, styles.centered, { backgroundColor: theme.background }]}>
        <StateView
          icon="map-outline"
          title="Gjurmimi nuk është i disponueshëm"
          description="Gjurmohen vetëm porositë me dërgesë që janë në rrugë dhe kanë adresë në hartë."
          action={{ label: 'Shiko porosinë', onPress: () => router.replace(`/(tabs)/orders/${order.id}` as Href) }}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]} edges={['bottom']}>
      <EkranGjurmimitKlientit order={order} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  centered: { justifyContent: 'center' },
});
