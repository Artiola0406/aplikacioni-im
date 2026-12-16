import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  Banner,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  LoadingState,
  OfflineBanner,
  OFFLINE_ACTION_HINT,
} from '@/components/ui';
import FotoProdukti from '@/components/FotoProdukti';
import { MINIMUM_ORDER_CENTS } from '@/config/restaurant';
import { useAuth } from '@/context/auth-context';
import { useCart } from '@/context/cart-context';
import { useNetworkState } from '@/hooks/use-network-state';
import { effectivePriceCents, formatEuro } from '@/lib';
import { radius, spacing, typography, useTheme } from '@/theme';

const MAX_QTY = 20;
const MAX_NOTE_LENGTH = 200;

export default function CartScreen() {
  const theme = useTheme();
  const { isConnected } = useNetworkState();
  const { isAuthenticated } = useAuth();
  const {
    items,
    updateQuantity,
    removeItem,
    setItemNote,
    subtotalCents,
    isHydrated,
    persistenceError,
    retryPersistence,
  } = useCart();

  const [noteEditor, setNoteEditor] = useState<{ id: string; text: string } | null>(null);

  const totalCents = subtotalCents;
  const meetsMinimum = subtotalCents >= MINIMUM_ORDER_CENTS;
  const remainingCents = Math.max(0, MINIMUM_ORDER_CENTS - subtotalCents);

  if (!isHydrated) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
        <LoadingState label="Po ngarkohet shporta..." />
      </SafeAreaView>
    );
  }

  const continueToCheckout = () => {
    if (!meetsMinimum) return;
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

  const confirmRemove = (itemId: string, name: string) => {
    Alert.alert('Hiq artikullin', `Dëshiron ta heqësh «${name}» nga shporta?`, [
      { text: 'Anulo', style: 'cancel' },
      { text: 'Hiqe', style: 'destructive', onPress: () => removeItem(itemId) },
    ]);
  };

  const saveNote = () => {
    if (!noteEditor) return;
    setItemNote(noteEditor.id, noteEditor.text.trim().slice(0, MAX_NOTE_LENGTH));
    setNoteEditor(null);
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]} edges={['top']}>
      <Text style={[styles.title, { color: theme.text }]}>Shporta</Text>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <OfflineBanner />
        {persistenceError ? (
          <ErrorState message={persistenceError} onRetry={() => void retryPersistence()} />
        ) : null}

        {items.length === 0 ? (
          <EmptyState
            icon="cart-outline"
            title="Shporta është bosh"
            description="Shto produkte nga menuja dhe kthehu këtu për të vazhduar porosinë."
            buttonText="Shiko menynë"
            onPress={() => router.push('/(tabs)/home')}
          />
        ) : (
          <>
            {items.map(item => {
              const lineCents = effectivePriceCents(item) * item.quantity;
              return (
                <Card key={item.id} style={styles.itemCard}>
                  <View style={styles.itemRow}>
                    <FotoProdukti
                      variant="miniature"
                      emriProduktit={item.name}
                      imageUrl={item.imageUrl ?? item.image}
                      iconSize={28}
                    />
                    <View style={styles.itemBody}>
                      <Text style={[styles.itemName, { color: theme.text }]}>{item.name}</Text>
                      <Pressable
                        onPress={() => setNoteEditor({ id: item.id, text: item.note ?? '' })}
                        style={[styles.noteTap, { backgroundColor: theme.surfaceMuted }]}
                      >
                        <Text style={[styles.noteLabel, { color: theme.textSecondary }]}>Shënim</Text>
                        <Text style={[styles.noteText, { color: theme.text }]} numberOfLines={2}>
                          {item.note?.trim() ? item.note : 'Prek për të shtuar shënim'}
                        </Text>
                      </Pressable>
                      <Text style={[styles.linePrice, { color: theme.primary }]}>{formatEuro(lineCents)}</Text>
                    </View>
                    <Pressable
                      onPress={() => confirmRemove(item.id, item.name)}
                      style={styles.deleteBtn}
                      accessibilityLabel="Hiq nga shporta"
                    >
                      <Ionicons name="trash-outline" size={22} color={theme.error} />
                    </Pressable>
                  </View>

                  <View style={styles.qtyRow}>
                    <Text style={[styles.qtyCaption, { color: theme.textSecondary }]}>Sasia</Text>
                    <View style={[styles.stepper, { backgroundColor: theme.surfaceMuted }]}>
                      <Pressable
                        onPress={() => updateQuantity(item.id, -1)}
                        style={styles.stepBtn}
                        accessibilityLabel="Zvogëlo"
                      >
                        <Text style={[styles.stepBtnText, { color: theme.text }]}>−</Text>
                      </Pressable>
                      <Text style={[styles.stepValue, { color: theme.text }]}>{item.quantity}</Text>
                      <Pressable
                        onPress={() => {
                          if (item.quantity < MAX_QTY) updateQuantity(item.id, 1);
                        }}
                        disabled={item.quantity >= MAX_QTY}
                        style={[styles.stepBtn, item.quantity >= MAX_QTY ? styles.stepBtnDisabled : null]}
                        accessibilityLabel="Rrit"
                      >
                        <Text style={[styles.stepBtnText, { color: theme.text }]}>+</Text>
                      </Pressable>
                    </View>
                  </View>
                </Card>
              );
            })}

            <Card style={styles.summary}>
              <View style={styles.summaryRow}>
                <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>Nëntotali</Text>
                <Text style={[styles.summaryValue, { color: theme.text }]}>{formatEuro(subtotalCents)}</Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>Dërgesa</Text>
                <Text style={[styles.summaryValue, { color: theme.text }]}>Falas</Text>
              </View>
              <View style={[styles.summaryRow, styles.totalRow, { borderTopColor: theme.border }]}>
                <Text style={[styles.totalLabel, { color: theme.text }]}>Totali</Text>
                <Text style={[styles.totalValue, { color: theme.text }]}>{formatEuro(totalCents)}</Text>
              </View>
            </Card>

            {!meetsMinimum ? (
              <Banner
                variant="warning"
                message={`Shto edhe ${formatEuro(remainingCents)} për të arritur porosinë minimale`}
              />
            ) : null}
          </>
        )}
      </ScrollView>

      {items.length > 0 ? (
        <View
          style={[
            styles.bottomBar,
            { backgroundColor: theme.surface, borderTopColor: theme.border },
          ]}
        >
          <View style={styles.bottomInfo}>
            <Text style={[styles.bottomTotal, { color: theme.text }]}>{formatEuro(totalCents)}</Text>
            {!meetsMinimum ? (
              <Text style={[styles.minimumHint, { color: theme.warning }]}>
                Shto edhe {formatEuro(remainingCents)} për minimumin 5 €
              </Text>
            ) : null}
          </View>
          <Button
            title={!isConnected ? 'Pa internet' : 'Vazhdo'}
            onPress={continueToCheckout}
            disabled={!meetsMinimum || !isConnected}
            accessibilityHint={!isConnected ? OFFLINE_ACTION_HINT : undefined}
            style={styles.checkoutBtn}
          />
        </View>
      ) : null}

      <Modal visible={noteEditor !== null} transparent animationType="slide" onRequestClose={() => setNoteEditor(null)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalKeyboard}
        >
          <View style={styles.modalBackdrop}>
            <Pressable
              style={[StyleSheet.absoluteFill, styles.modalScrim, { backgroundColor: theme.text }]}
              onPress={() => setNoteEditor(null)}
              accessibilityLabel="Mbyll"
            />
            <ScrollView
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
              contentContainerStyle={styles.modalScroll}
            >
            <View style={[styles.modalCard, { backgroundColor: theme.surface }]}>
              <View style={styles.modalTitleRow}>
                <Text style={[styles.modalTitle, { color: theme.text }]}>Shënim për porosinë</Text>
                <Pressable
                  onPress={() => Keyboard.dismiss()}
                  accessibilityRole="button"
                  accessibilityLabel="Mbyll tastierën"
                  hitSlop={8}
                  style={styles.modalDoneBtn}
                >
                  <Text style={[styles.modalDoneText, { color: theme.primary }]}>Gati</Text>
                </Pressable>
              </View>
              <Input
                label="Shënim"
                value={noteEditor?.text ?? ''}
                onChangeText={text =>
                  setNoteEditor(prev => (prev ? { ...prev, text: text.slice(0, MAX_NOTE_LENGTH) } : prev))
                }
                placeholder="p.sh. pa qepë"
                multiline
                maxLength={MAX_NOTE_LENGTH}
                returnKeyType="done"
                submitBehavior="blurAndSubmit"
                onSubmitEditing={() => Keyboard.dismiss()}
                inputStyle={[
                  styles.modalNoteInput,
                  { color: theme.text },
                ]}
              />
              <View style={styles.modalActions}>
                <Button title="Anulo" variant="secondary" onPress={() => setNoteEditor(null)} style={styles.modalBtn} />
                <Button title="Ruaj" onPress={saveNote} style={styles.modalBtn} />
              </View>
            </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  title: {
    fontSize: typography.size.title,
    fontWeight: typography.weight.bold,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
  },
  content: { padding: spacing.md, paddingBottom: 140, gap: spacing.md },
  itemCard: { gap: spacing.sm },
  itemRow: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
  itemBody: { flex: 1, gap: spacing.xs },
  itemName: { fontSize: typography.size.body, fontWeight: typography.weight.bold },
  noteTap: { borderRadius: radius.small, padding: spacing.sm },
  noteLabel: { fontSize: typography.size.caption, fontWeight: typography.weight.medium },
  noteText: { fontSize: typography.size.small, marginTop: 2 },
  linePrice: { fontSize: typography.size.subtitle, fontWeight: typography.weight.bold, marginTop: spacing.xs },
  deleteBtn: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  qtyCaption: { fontSize: typography.size.small, fontWeight: typography.weight.medium },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.round,
    paddingHorizontal: spacing.xs,
  },
  stepBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnDisabled: { opacity: 0.35 },
  stepBtnText: { fontSize: 20, fontWeight: typography.weight.bold },
  stepValue: {
    minWidth: 32,
    textAlign: 'center',
    fontSize: typography.size.body,
    fontWeight: typography.weight.bold,
  },
  summary: { gap: spacing.sm },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  summaryLabel: { fontSize: typography.size.body },
  summaryValue: { fontSize: typography.size.body, fontWeight: typography.weight.medium },
  totalRow: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: spacing.sm, marginTop: spacing.xs },
  totalLabel: { fontSize: typography.size.subtitle, fontWeight: typography.weight.bold },
  totalValue: { fontSize: typography.size.subtitle, fontWeight: typography.weight.bold },
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    paddingBottom: spacing.md,
    gap: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  bottomInfo: { flex: 1, gap: 2 },
  bottomTotal: { fontSize: typography.size.body, fontWeight: typography.weight.bold },
  minimumHint: { fontSize: typography.size.caption, fontWeight: typography.weight.medium },
  checkoutBtn: { flexShrink: 0, minWidth: 120 },
  modalScroll: { flexGrow: 1, justifyContent: 'flex-end', paddingBottom: spacing.xl },
  modalKeyboard: { flex: 1 },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    padding: spacing.md,
  },
  modalScrim: { opacity: 0.45 },
  modalCard: {
    borderRadius: radius.large,
    padding: spacing.md,
    gap: spacing.sm,
  },
  modalTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  modalTitle: {
    flex: 1,
    fontSize: typography.size.subtitle,
    fontWeight: typography.weight.bold,
  },
  modalDoneBtn: {
    minHeight: 44,
    minWidth: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
  modalDoneText: { fontSize: typography.size.body, fontWeight: typography.weight.semibold },
  modalNoteInput: {
    minHeight: 96,
    textAlignVertical: 'top',
    alignSelf: 'stretch',
  },
  modalActions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  modalBtn: { flex: 1 },
});