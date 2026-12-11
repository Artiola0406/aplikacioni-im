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
import { formatMoney, RESTAURANT } from '@/config/restaurant';
import { createOrderFromCart } from '@/lib/orders';

export default function CheckoutScreen() {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const { items, clearCart, subtotalCents, isHydrated } = useCart();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const submittingRef = useRef(false);
  const idempotencyRef = useRef<string | undefined>(undefined);

  const deliveryFeeCents = RESTAURANT.deliveryFeeCents;
  const totalCents = subtotalCents + deliveryFeeCents;

  const canSubmit = useMemo(
    () => isHydrated && items.length > 0 && !submitting,
    [isHydrated, items.length, submitting]
  );

  const validateForm = () => {
    if (Array.from(name.trim()).length < 2) {
      setFormError('Emri duhet të ketë të paktën 2 karaktere.');
      return false;
    }
    if (!phone.trim() || phone.replace(/\D/g, '').length < 8) {
      setFormError('Telefoni duhet të përmbajë të paktën 8 shifra.');
      return false;
    }
    if (Array.from(address.trim()).length < 5) {
      setFormError('Adresa duhet të ketë të paktën 5 karaktere.');
      return false;
    }
    setFormError(null);
    return true;
  };

  const handleSubmit = async () => {
    if (submittingRef.current) return;
    if (authLoading) return;
    if (!isAuthenticated) {
      Alert.alert('Kërkohet hyrja', 'Hyr për të vazhduar me porosinë.', [
        { text: 'Anulo', style: 'cancel' },
        { text: 'Hyr', onPress: () => router.push({ pathname: '/login', params: { redirect: '/checkout' } }) },
      ]);
      return;
    }
    if (items.length === 0) {
      setFormError('Shporta është bosh. Shto produkte para se të porositësh.');
      return;
    }
    if (!validateForm()) return;

    const idempotencyKey =
      idempotencyRef.current ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    idempotencyRef.current = idempotencyKey;

    submittingRef.current = true;
    setSubmitting(true);
    setFormError(null);
    try {
      const result = await createOrderFromCart({
        items,
        customerName: name,
        customerPhone: phone,
        deliveryAddress: address,
        deliveryInstructions: notes,
        idempotencyKey,
      });

      if (!result.ok) {
        setFormError(result.error);
        return;
      }

      const cartCleared = await clearCart();
      idempotencyRef.current = undefined;
      const openOrder = () =>
        router.replace({ pathname: '/order/[id]', params: { id: result.orderId } });

      if (cartCleared) {
        openOrder();
      } else {
        Alert.alert(
          'Porosia u regjistrua',
          'Porosia u krijua, por shporta nuk mund të pastrohej në pajisje.',
          [{ text: 'Shiko porosinë', onPress: openOrder }]
        );
      }
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : 'Porosia nuk u dërgua. Kontrollo lidhjen dhe provo përsëri.'
      );
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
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
          {items.length === 0 ? (
            <View style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>Shporta është bosh</Text>
              <Text style={styles.authText}>Shto produkte për të vazhduar me porosinë.</Text>
              <Pressable style={styles.confirmButton} onPress={() => router.replace('/(tabs)/home')}>
                <Text style={styles.confirmText}>Kthehu te menyja</Text>
              </Pressable>
            </View>
          ) : (
            <>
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
                  <TextInput
                    value={name}
                    onChangeText={value => {
                      setName(value);
                      setFormError(null);
                    }}
                    placeholder="Emri i plotë"
                    style={styles.input}
                  />
                  <TextInput
                    value={phone}
                    onChangeText={value => {
                      setPhone(value);
                      setFormError(null);
                    }}
                    placeholder="Telefoni"
                    keyboardType="phone-pad"
                    style={styles.input}
                  />
                  <TextInput
                    value={address}
                    onChangeText={value => {
                      setAddress(value);
                      setFormError(null);
                    }}
                    placeholder="Adresa e dorëzimit"
                    style={styles.input}
                  />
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
            </>
          )}
          {formError ? <Text style={styles.formError}>{formError}</Text> : null}
        </ScrollView>

        {items.length > 0 ? (
          <View style={styles.bottomBar}>
            <Text style={styles.bottomTotal}>{formatMoney(totalCents)}</Text>
            <Pressable
              onPress={handleSubmit}
              disabled={!canSubmit}
              style={[styles.confirmButton, (!canSubmit || submitting) && styles.confirmButtonDisabled]}
            >
              <Text style={styles.confirmText}>
                {submitting ? 'Duke dërguar...' : 'Konfirmo porosinë →'}
              </Text>
            </Pressable>
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F4F4F6' },
  container: { flex: 1 },
  authGate: { flex: 1, padding: 24, justifyContent: 'center', gap: 12 },
  authText: { color: '#4b5563', fontSize: 16 },
  formError: { color: '#b91c1c', marginBottom: 16, fontWeight: '600' },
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