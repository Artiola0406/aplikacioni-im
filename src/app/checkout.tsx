import { router } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '@/context/auth-context';
import { useCart } from '@/context/cart-context';
import { formatMoney, RESTAURANT } from '@/data/restaurant-config';
import { createOrderFromCart } from '@/lib/orders';

export default function CheckoutScreen() {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const { items, clearCart, subtotalCents } = useCart();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const idempotencyRef = useRef<string | undefined>(undefined);

  const deliveryFeeCents = RESTAURANT.deliveryFeeCents;
  const totalCents = subtotalCents + deliveryFeeCents;

  const canSubmit = useMemo(() => items.length > 0 && !submitting, [items.length, submitting]);

  const validateForm = () => {
    if (!name.trim()) {
      Alert.alert('Gabim', 'Emri është i detyrueshëm.');
      return false;
    }
    if (!phone.trim() || phone.replace(/\D/g, '').length < 8) {
      Alert.alert('Gabim', 'Telefoni duhet të jetë i saktë.');
      return false;
    }
    if (!address.trim()) {
      Alert.alert('Gabim', 'Adresa është e detyrueshme.');
      return false;
    }
    return true;
  };

  const handleSubmit = async () => {
    if (authLoading) return;
    if (!isAuthenticated) {
      Alert.alert('Kërkohet hyrja', 'Hyr për të vazhduar me porosinë.', [
        { text: 'Anulo', style: 'cancel' },
        { text: 'Hyr', onPress: () => router.push({ pathname: '/login', params: { redirect: '/checkout' } }) },
      ]);
      return;
    }
    if (items.length === 0) {
      Alert.alert('Shporta bosh', 'Shto produkte para se të porositësh.');
      return;
    }
    if (!validateForm()) return;

    const idempotencyKey =
      idempotencyRef.current ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    idempotencyRef.current = idempotencyKey;

    setSubmitting(true);
    const result = await createOrderFromCart({
      items,
      customerName: name,
      customerPhone: phone,
      deliveryAddress: address,
      deliveryInstructions: notes,
      idempotencyKey,
    });
    setSubmitting(false);

    if (!result.ok) {
      Alert.alert('Porosia dështoi', result.error);
      return;
    }

    clearCart();
    idempotencyRef.current = undefined;
    Alert.alert('Porosia u dërgua', 'Porosia juaj është regjistruar me sukses.', [
      {
        text: 'Shiko porositë',
        onPress: () => router.replace({ pathname: '/order/[id]', params: { id: result.orderId } }),
      },
      { text: 'OK', onPress: () => router.replace('/(tabs)/home') },
    ]);
  };

  if (!authLoading && !isAuthenticated) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.authGate}>
          <Text style={styles.title}>Pagesa</Text>
          <Text style={styles.authText}>Duhet të hysh për të përfunduar porosinë.</Text>
          <Pressable style={styles.confirmButton} onPress={() => router.push('/login')}>
            <Text style={styles.confirmText}>Hyr</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.container}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backButton}>
            <Text style={styles.backText}>←</Text>
          </Pressable>
          <Text style={styles.title}>Pagesa</Text>
          <View style={styles.dotButton} />
        </View>

        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Mënyra e pagesës</Text>
            <View style={[styles.paymentOption, styles.paymentOptionActive]}>
              <View style={[styles.radio, styles.radioActive]} />
              <Text style={styles.paymentText}>Para në dorë gjatë dorëzimit</Text>
            </View>
          </View>

          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Dorëzimi</Text>
            <View style={styles.addressBox}>
              <TextInput value={name} onChangeText={setName} placeholder="Emri i plotë" style={styles.input} />
              <TextInput
                value={phone}
                onChangeText={setPhone}
                placeholder="Telefoni"
                keyboardType="phone-pad"
                style={styles.input}
              />
              <TextInput value={address} onChangeText={setAddress} placeholder="Adresa e dorëzimit" style={styles.input} />
              <TextInput
                value={notes}
                onChangeText={setNotes}
                placeholder="Udhëzime shtesë (opsionale)"
                style={styles.input}
              />
            </View>
          </View>

          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Përmbledhja e porosisë</Text>
            {items.map(item => (
              <View key={item.id} style={styles.orderRow}>
                <Text style={styles.orderLabel}>
                  {item.name} × {item.quantity}
                </Text>
                <Text style={styles.orderValue}>{formatMoney(item.priceCents * item.quantity)}</Text>
              </View>
            ))}
            <View style={styles.totalLine}>
              <Text style={styles.label}>Nëntotali</Text>
              <Text>{formatMoney(subtotalCents)}</Text>
            </View>
            <View style={styles.totalLine}>
              <Text style={styles.label}>Dërgesa</Text>
              <Text>{formatMoney(deliveryFeeCents)}</Text>
            </View>
            <View style={[styles.totalLine, styles.totalLineStrong]}>
              <Text style={styles.labelStrong}>Totali</Text>
              <Text style={styles.totalStrong}>{formatMoney(totalCents)}</Text>
            </View>
          </View>
        </ScrollView>

        <View style={styles.bottomBar}>
          <Text style={styles.bottomTotal}>{formatMoney(totalCents)}</Text>
          <Pressable
            onPress={handleSubmit}
            disabled={!canSubmit}
            style={[styles.confirmButton, (!canSubmit || submitting) && styles.confirmButtonDisabled]}
          >
            <Text style={styles.confirmText}>{submitting ? 'Duke dërguar...' : 'Konfirmo porosinë →'}</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F4F4F6' },
  container: { flex: 1 },
  authGate: { flex: 1, padding: 24, justifyContent: 'center', gap: 12 },
  authText: { color: '#4b5563', fontSize: 16 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 14,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backText: { fontSize: 24, color: '#111827' },
  title: { fontSize: 22, fontWeight: '800', color: '#111827' },
  dotButton: { width: 36 },
  content: { padding: 20, paddingBottom: 120 },
  sectionCard: { backgroundColor: '#fff', borderRadius: 22, padding: 18, marginBottom: 18 },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: '#111827', marginBottom: 12 },
  paymentOption: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8F8F8',
    borderRadius: 14,
    padding: 12,
    gap: 12,
  },
  paymentOptionActive: { backgroundColor: '#fff5ef', borderColor: '#EE6C3A', borderWidth: 1 },
  radio: { width: 18, height: 18, borderRadius: 9, borderWidth: 1.5, borderColor: '#9ca3af' },
  radioActive: { borderColor: '#111827', backgroundColor: '#111827' },
  paymentText: { flex: 1, fontWeight: '700', color: '#111827' },
  addressBox: { marginTop: 4, gap: 12 },
  input: { backgroundColor: '#F5F5F5', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 12, color: '#111827' },
  orderRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  orderLabel: { color: '#374151', flex: 1, paddingRight: 8 },
  orderValue: { color: '#111827', fontWeight: '700' },
  totalLine: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 },
  totalLineStrong: { borderTopWidth: 1, borderTopColor: '#E5E7EB', paddingTop: 12 },
  label: { color: '#4b5563' },
  labelStrong: { color: '#111827', fontWeight: '800' },
  totalStrong: { color: '#111827', fontWeight: '800' },
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#0f172a',
    paddingHorizontal: 20,
    paddingVertical: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  bottomTotal: { color: '#fff', fontSize: 18, fontWeight: '800' },
  confirmButton: { backgroundColor: '#fff', borderRadius: 999, paddingHorizontal: 18, paddingVertical: 12 },
  confirmButtonDisabled: { opacity: 0.7 },
  confirmText: { color: '#0f172a', fontWeight: '800' },
});