import { router, useFocusEffect, type Href } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { formatMoney } from '@/config/restaurant';
import { claimOrder, listAvailableDeliveryOrders, type AvailableDeliveryOrder } from '@/lib/courier';

export default function CourierAvailableOrdersScreen() {
  const [orders, setOrders] = useState<AvailableDeliveryOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [claimingId, setClaimingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const result = await listAvailableDeliveryOrders();
    if (!result.ok) {
      setError(result.error);
      setOrders([]);
    } else {
      setError(null);
      setOrders(result.data);
    }
    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  const handleClaim = async (orderId: string) => {
    setClaimingId(orderId);
    const result = await claimOrder(orderId);
    setClaimingId(null);
    if (!result.ok) {
      Alert.alert('Nuk u mor', result.error);
      void load();
      return;
    }
    router.push(`/(courier)/order/${orderId}` as Href);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <Text style={styles.hint}>
        Shfaqen vetëm porosi gati për dërgesë (pa adresë ose telefon derisa t’i marrësh).
      </Text>
      {loading ? (
        <ActivityIndicator style={{ marginTop: 24 }} color="#EE6C3A" />
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.error}>{error}</Text>
          <Pressable style={styles.retry} onPress={() => void load()}>
            <Text style={styles.retryText}>Riprovo</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={orders}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.list}
          ListEmptyComponent={<Text style={styles.muted}>Nuk ka porosi të lira për korrier.</Text>}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <Text style={styles.meta}>Porosi #{item.id.slice(0, 8)}</Text>
              <Text style={styles.total}>{formatMoney(item.total_cents)}</Text>
              <Text style={styles.date}>{new Date(item.created_at).toLocaleString('sq-AL')}</Text>
              <Pressable
                style={[styles.claimBtn, claimingId === item.id && styles.disabled]}
                disabled={claimingId !== null}
                onPress={() => void handleClaim(item.id)}
              >
                <Text style={styles.claimText}>
                  {claimingId === item.id ? 'Duke marrë…' : 'Merr porosinë'}
                </Text>
              </Pressable>
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F4F4F6' },
  hint: { color: '#6B7280', paddingHorizontal: 16, paddingTop: 8, fontSize: 13 },
  list: { padding: 16, paddingBottom: 32 },
  center: { padding: 16, alignItems: 'center' },
  error: { color: '#b91c1c', textAlign: 'center', marginBottom: 12 },
  retry: { backgroundColor: '#EE6C3A', borderRadius: 10, paddingHorizontal: 16, paddingVertical: 10 },
  retryText: { color: '#fff', fontWeight: '700' },
  muted: { textAlign: 'center', color: '#6B7280', marginTop: 24 },
  card: { backgroundColor: '#fff', borderRadius: 14, padding: 14, marginBottom: 10 },
  meta: { fontWeight: '800', color: '#111827' },
  total: { color: '#EE6C3A', fontWeight: '800', fontSize: 18, marginTop: 6 },
  date: { color: '#6B7280', marginTop: 4, fontSize: 12 },
  claimBtn: {
    marginTop: 12,
    backgroundColor: '#111827',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  claimText: { color: '#fff', fontWeight: '800' },
  disabled: { opacity: 0.6 },
});