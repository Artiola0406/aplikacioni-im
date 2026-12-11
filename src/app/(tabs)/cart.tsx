import { router } from 'expo-router';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';

import QuantityStepper from '@/components/QuantityStepper';
import GjendjaBosh from '@/components/GjendjaBosh';
import GjendjaGabim from '@/components/GjendjaGabim';
import { RESTAURANT_CONFIG } from '@/config/restaurant';
import { formatMoney } from '@/lib/money';
import { useAuth } from '@/context/auth-context';
import { useCart } from '@/context/cart-context';

export default function CartScreen() {
  const { isAuthenticated } = useAuth();
  const {
    items,
    updateQuantity,
    removeItem,
    subtotalCents,
    isHydrated,
    persistenceError,
    retryPersistence,
  } = useCart();
  const deliveryFeeCents = RESTAURANT_CONFIG.deliveryFeeCents;
  const totalCents = subtotalCents + deliveryFeeCents;
  const restaurantName =
    items.length > 0 && items[0].restaurantId ? RESTAURANT_CONFIG.name : undefined;

  if (!isHydrated) {
    return (
      <SafeAreaView style={[styles.safeArea, styles.loading]}>
        <ActivityIndicator size="large" color="#EE6C3A" />
        <Text style={styles.loadingText}>Po ngarkohet shporta...</Text>
      </SafeAreaView>
    );
  }

  const continueToCheckout = () => {
    if (!isAuthenticated) {
      Alert.alert('Kërkohet hyrja', 'Hyr ose regjistrohu për të përfunduar porosinë.', [
        { text: 'Anulo', style: 'cancel' },
        { text: 'Hyr', onPress: () => router.push('/login') },
        { text: 'Regjistrohu', onPress: () => router.push('/register') },
      ]);
      return;
    }
    router.push('/checkout');
  };

  const confirmRemove = (itemId: string) => {
    Alert.alert(
      'Je i sigurt?',
      'Dëshironi ta hiqni këtë artikull nga shporta?',
      [
        { text: 'Anulo', style: 'cancel' },
        { text: 'Hiqe', style: 'destructive', onPress: () => removeItem(itemId) },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}><Text style={styles.backText}>←</Text></Pressable>
        <Text style={styles.title}>Shporta</Text>
        <View style={styles.spacer} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {persistenceError ? (
          <GjendjaGabim message={persistenceError} onRetry={() => void retryPersistence()} />
        ) : null}
        {items.length === 0 ? (
          <GjendjaBosh
            icon="cart-outline"
            title="Shporta është bosh"
            description="Shtoni ushqime nga menyja."
            buttonText="Shfleto menynë"
            onPress={() => router.push('/(tabs)/home')}
          />
        ) : (
          <>
            {restaurantName ? <Text style={styles.restaurantName}>{restaurantName}</Text> : null}
            {items.map(item => (
              <View key={item.id} style={styles.itemRow}>
                {item.image ? (
                  <Image source={{ uri: item.image }} style={styles.image} contentFit="cover" />
                ) : (
                  <View style={[styles.image, styles.imageEmpty]}>
                    <Text style={styles.imageEmptyText}>Pa imazh</Text>
                  </View>
                )}
                <View style={styles.itemBody}>
                  <Text style={styles.name}>{item.name}</Text>
                  <Text style={styles.price}>{formatMoney(item.priceCents)}</Text>
                  <View style={styles.itemFooter}>
                    <QuantityStepper
                      value={item.quantity}
                      onDecrement={() => updateQuantity(item.id, -1)}
                      onIncrement={() => updateQuantity(item.id, 1)}
                    />
                    <Pressable onPress={() => confirmRemove(item.id)}>
                      <Text style={styles.remove}>Hiqe</Text>
                    </Pressable>
                  </View>
                </View>
              </View>
            ))}

            <View style={styles.summaryCard}>
              <View style={styles.summaryRow}><Text style={styles.label}>Nëntotali</Text><Text>{formatMoney(subtotalCents)}</Text></View>
              <View style={styles.summaryRow}><Text style={styles.label}>Dërgesa</Text><Text>{formatMoney(deliveryFeeCents)}</Text></View>
              <View style={[styles.summaryRow, styles.totalRow]}><Text style={styles.totalLabel}>Totali</Text><Text style={styles.totalValue}>{formatMoney(totalCents)}</Text></View>
            </View>
          </>
        )}
      </ScrollView>

      {items.length > 0 ? (
        <View style={styles.bottomBar}>
          <Text style={styles.bottomTotal}>{formatMoney(totalCents)}</Text>
          <Pressable onPress={continueToCheckout} style={styles.button}>
            <Text style={styles.buttonText}>Vazhdo me porosinë</Text>
          </Pressable>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F4F4F6' },
  loading: { justifyContent: 'center', alignItems: 'center', gap: 12 },
  loadingText: { color: '#374151', fontSize: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 10 },
  backButton: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  backText: { fontSize: 24 },
  title: { fontSize: 22, fontWeight: '800', color: '#111827' },
  spacer: { width: 36 },
  content: { padding: 18, paddingBottom: 120 },
  restaurantName: { fontSize: 20, fontWeight: '800', color: '#111827', marginBottom: 12 },
  emptyState: { backgroundColor: '#fff', borderRadius: 20, padding: 28, alignItems: 'center', marginTop: 80 },
  emptyText: { color: '#111827', fontSize: 18, marginBottom: 16 },
  emptyButton: { backgroundColor: '#111827', borderRadius: 999, paddingHorizontal: 18, paddingVertical: 12 },
  emptyButtonText: { color: '#fff', fontWeight: '700' },
  itemRow: { backgroundColor: '#fff', borderRadius: 18, padding: 12, flexDirection: 'row', gap: 12, marginBottom: 12 },
  image: { width: 76, height: 76, borderRadius: 16 },
  imageEmpty: { backgroundColor: '#E5E7EB', alignItems: 'center', justifyContent: 'center' },
  imageEmptyText: { color: '#6B7280', fontSize: 10, textAlign: 'center' },
  itemBody: { flex: 1 },
  name: { fontSize: 17, fontWeight: '700', color: '#111827' },
  price: { color: '#6B7280', marginTop: 4 },
  itemFooter: { marginTop: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  remove: { color: '#dc2626', fontWeight: '700' },
  summaryCard: { backgroundColor: '#fff', borderRadius: 18, padding: 18, marginTop: 12 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  label: { color: '#4b5563' },
  totalRow: { borderTopWidth: 1, borderTopColor: '#E5E7EB', paddingTop: 12, marginTop: 6 },
  totalLabel: { fontWeight: '800', color: '#111827' },
  totalValue: { fontWeight: '800', color: '#111827' },
  bottomBar: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: '#0f172a', paddingHorizontal: 20, paddingVertical: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  bottomTotal: { color: '#fff', fontSize: 18, fontWeight: '800' },
  button: { backgroundColor: '#fff', borderRadius: 999, paddingHorizontal: 18, paddingVertical: 10 },
  buttonText: { color: '#111827', fontWeight: '800' },
});
