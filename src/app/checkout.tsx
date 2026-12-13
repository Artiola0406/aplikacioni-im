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
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '@/context/auth-context';
import { useCart } from '@/context/cart-context';
import { Banner, Button, Card, Input } from '@/components/ui';
import { formatMoney, RESTAURANT } from '@/config/restaurant';
import { createOrderFromCart } from '@/lib/orders';
import { radius, spacing, type ThemeColors, typography, useTheme } from '@/theme';

export default function CheckoutScreen() {
  const theme = useTheme();
  const styles = createStyles(theme);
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
          <Button title="Hyr" onPress={() => router.push('/login')} />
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
            <Card style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>Shporta është bosh</Text>
              <Text style={styles.authText}>Shto produkte për të vazhduar me porosinë.</Text>
              <Button title="Kthehu te menyja" onPress={() => router.replace('/(tabs)/home')} />
            </Card>
          ) : (
            <>
              <Card style={styles.sectionCard}>
                <Text style={styles.sectionTitle}>Mënyra e pagesës</Text>
                <View style={[styles.paymentOption, styles.paymentOptionActive]}>
                  <View style={[styles.radio, styles.radioActive]} />
                  <Text style={styles.paymentText}>Para në dorë gjatë dorëzimit</Text>
                </View>
              </Card>

              <Card style={styles.sectionCard}>
                <Text style={styles.sectionTitle}>Dorëzimi</Text>
                <View style={styles.addressBox}>
                  <Input
                    label="Emri i plotë"
                    value={name}
                    onChangeText={value => {
                      setName(value);
                      setFormError(null);
                    }}
                    placeholder="Shkruani emrin"
                  />
                  <Input
                    label="Telefoni"
                    value={phone}
                    onChangeText={value => {
                      setPhone(value);
                      setFormError(null);
                    }}
                    placeholder="Shkruani numrin e telefonit"
                    keyboardType="phone-pad"
                  />
                  <Input
                    label="Adresa e dorëzimit"
                    value={address}
                    onChangeText={value => {
                      setAddress(value);
                      setFormError(null);
                    }}
                    placeholder="Shkruani adresën"
                  />
                  <Input
                    label="Udhëzime shtesë (opsionale)"
                    value={notes}
                    onChangeText={setNotes}
                    placeholder="Shkruani udhëzimet"
                  />
                </View>
              </Card>

              <Card style={styles.sectionCard}>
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
              </Card>
            </>
          )}
          {formError ? <Banner message={formError} variant="error" /> : null}
        </ScrollView>

        {items.length > 0 ? (
          <View style={styles.bottomBar}>
            <Text style={styles.bottomTotal}>{formatMoney(totalCents)}</Text>
            <Button
              title={submitting ? 'Duke dërguar...' : 'Konfirmo porosinë'}
              onPress={handleSubmit}
              disabled={!canSubmit}
              loading={submitting}
              style={styles.confirmButton}
            />
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function createStyles(theme: ThemeColors) {
  return StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: theme.background },
  container: { flex: 1 },
  authGate: { flex: 1, padding: spacing.lg, justifyContent: 'center', gap: spacing.sm },
  authText: { color: theme.textSecondary, fontSize: typography.size.body },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: radius.round,
    backgroundColor: theme.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backText: { fontSize: 24, color: theme.text },
  title: { fontSize: 22, fontWeight: '800', color: theme.text },
  dotButton: { width: 36 },
  content: { padding: spacing.md, paddingBottom: 120 },
  sectionCard: { marginBottom: spacing.md, gap: spacing.sm },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: theme.text, marginBottom: spacing.sm },
  paymentOption: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.surfaceMuted,
    borderRadius: radius.medium,
    padding: spacing.sm,
    gap: spacing.sm,
  },
  paymentOptionActive: { backgroundColor: theme.primarySurface, borderColor: theme.primary, borderWidth: 1 },
  radio: { width: 18, height: 18, borderRadius: radius.round, borderWidth: 1.5, borderColor: theme.border },
  radioActive: { borderColor: theme.primary, backgroundColor: theme.primary },
  paymentText: { flex: 1, fontWeight: '700', color: theme.text },
  addressBox: { marginTop: spacing.xs, gap: spacing.sm },
  orderRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.sm },
  orderLabel: { color: theme.textSecondary, flex: 1, paddingRight: spacing.sm },
  orderValue: { color: theme.text, fontWeight: '700' },
  totalLine: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.sm },
  totalLineStrong: { borderTopWidth: 1, borderTopColor: theme.border, paddingTop: spacing.sm },
  label: { color: theme.textSecondary },
  labelStrong: { color: theme.text, fontWeight: '800' },
  totalStrong: { color: theme.text, fontWeight: '800' },
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: theme.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: theme.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  bottomTotal: { color: theme.text, fontSize: 18, fontWeight: '800' },
  confirmButton: { paddingHorizontal: spacing.sm },
  });
}