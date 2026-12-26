import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import EkraniMeTastiere from '@/components/EkraniMeTastiere';
import {
  Banner,
  Button,
  Card,
  Input,
  LoadingState,
  OFFLINE_ACTION_HINT,
  QuantityStepper,
  StateView,
} from '@/components/ui';
import FotoProdukti from '@/components/FotoProdukti';
import { MINIMUM_ORDER_CENTS } from '@/config/restaurant';
import { useAuth } from '@/context/auth-context';
import { MAX_ITEM_QUANTITY, useCart } from '@/context/cart-context';
import { useNetworkState } from '@/hooks/use-network-state';
import { effectivePriceCents, formatEuro } from '@/lib';
import { radius, spacing, typography, useTheme } from '@/theme';
import { useReduceMotion } from '@/hooks/useReduceMotion';

const MAX_NOTE_LENGTH = 200;

export default function CartScreen() {
  const theme = useTheme();
  const reduceMotion = useReduceMotion();
  const { isConnected, refresh: refreshNetwork } = useNetworkState();
  const { isAuthenticated, loading: sessionLoading } = useAuth();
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
  const productCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const meetsMinimum = subtotalCents >= MINIMUM_ORDER_CENTS;
  const remainingCents = Math.max(0, MINIMUM_ORDER_CENTS - subtotalCents);

  if (!isHydrated || sessionLoading) {
    return (
      <View style={[styles.safe, { backgroundColor: theme.background }]}>
        <LoadingState label="Po ngarkohet shporta..." />
      </View>
    );
  }

  // Artikujt që vizitori i ka nga më parë nuk fshihen; shfaqen pasi të kyçet.
  if (!isAuthenticated) {
    const redirect = '/(tabs)/cart';
    return (
      <View style={[styles.safe, { backgroundColor: theme.background }]}>
        <Text style={[styles.title, { color: theme.text }]}>Shporta</Text>
        <ScrollView contentContainerStyle={styles.content}>
          <Card>
            <StateView
              icon="cart-outline"
              title="Hyr për të porositur"
              description="Shporta hapet pasi të kyçesh ose të krijosh llogari."
              action={{ label: 'Hyr', onPress: () => router.push({ pathname: '/login', params: { redirect } }) }}
              secondaryAction={{
                label: 'Krijo llogari',
                onPress: () => router.push({ pathname: '/register', params: { redirect } }),
              }}
            />
          </Card>
        </ScrollView>
      </View>
    );
  }

  const continueToCheckout = () => {
    if (!meetsMinimum) return;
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

  const progress = Math.min(1, subtotalCents / MINIMUM_ORDER_CENTS);
  const progressColor = meetsMinimum ? theme.success : theme.warning;

  return (
    <View style={[styles.safe, { backgroundColor: theme.background }]}>
      <View style={styles.header}>
        <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>Shporta</Text>
        {items.length > 0 ? (
          <Text style={[styles.count, { color: theme.textSecondary }]}>
            {productCount === 1 ? '1 produkt' : `${productCount} produkte`}
          </Text>
        ) : null}
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {!isConnected ? (
          <Banner
            variant="warning"
            title="Nuk ka internet"
            message="Artikujt mbeten në shportë."
            actionLabel="Provo përsëri"
            onAction={() => void refreshNetwork()}
          />
        ) : null}
        {persistenceError ? (
          <Banner
            variant="error"
            message={persistenceError}
            actionLabel="Provo përsëri"
            onAction={() => void retryPersistence()}
          />
        ) : null}

        {items.length === 0 ? (
          <View style={styles.empty}>
            <StateView
              illustration="pa-oferta"
              title="Shporta është bosh"
              description="Zgjidh diçka nga menyja dhe do ta gjesh këtu."
              action={{ label: 'Shko te menyja', onPress: () => router.navigate('/(tabs)/home') }}
            />
          </View>
        ) : (
          <>
            <View
              style={[
                styles.minimum,
                { backgroundColor: meetsMinimum ? theme.successSurface : theme.warningSurface },
              ]}
            >
              <View style={styles.minimumRow}>
                <Ionicons
                  name={meetsMinimum ? 'checkmark-circle' : 'information-circle'}
                  size={22}
                  color={progressColor}
                />
                <Text style={[styles.minimumText, { color: progressColor }]}>
                  {meetsMinimum
                    ? 'E ke arritur porosinë minimale'
                    : `Shto edhe ${formatEuro(remainingCents)} për porosinë minimale`}
                </Text>
              </View>
              <View style={[styles.track, { backgroundColor: theme.surface }]}>
                <View style={[styles.fill, { backgroundColor: progressColor, width: `${progress * 100}%` }]} />
              </View>
            </View>

            <Card style={styles.items}>
              {items.map((item, index) => (
                <View
                  key={item.id}
                  style={[
                    styles.itemRow,
                    index > 0 ? [styles.itemDivider, { borderTopColor: theme.border }] : null,
                  ]}
                >
                  <FotoProdukti
                    variant="miniature"
                    madhesiaFoto="thumb"
                    recyclingKey={item.id}
                    emriProduktit={item.name}
                    imageUrl={item.imageUrl ?? item.image}
                    iconSize={28}
                  />
                  <View style={styles.itemBody}>
                    <View style={styles.itemTop}>
                      <View style={styles.itemText}>
                        <Text style={[styles.itemName, { color: theme.text }]}>{item.name}</Text>
                        <Pressable
                          onPress={() => setNoteEditor({ id: item.id, text: item.note ?? '' })}
                          style={styles.noteTap}
                          accessibilityRole="button"
                          accessibilityLabel={`Shënimi për ${item.name}: ${item.note?.trim() || 'asnjë'}`}
                        >
                          <Ionicons name="create-outline" size={16} color={theme.textSecondary} />
                          <Text style={[styles.noteText, { color: theme.textSecondary }]} numberOfLines={2}>
                            {item.note?.trim() ? item.note : 'Shto shënim'}
                          </Text>
                        </Pressable>
                      </View>
                      <Pressable
                        onPress={() => confirmRemove(item.id, item.name)}
                        style={styles.deleteBtn}
                        accessibilityRole="button"
                        accessibilityLabel={`Hiq ${item.name} nga shporta`}
                      >
                        <Ionicons name="trash-outline" size={22} color={theme.textSecondary} />
                      </Pressable>
                    </View>
                    <View style={styles.itemBottom}>
                      <Text style={[styles.linePrice, { color: theme.text }]}>
                        {formatEuro(effectivePriceCents(item) * item.quantity)}
                      </Text>
                      <QuantityStepper
                        value={item.quantity}
                        onDecrease={() => updateQuantity(item.id, -1)}
                        onIncrease={() => updateQuantity(item.id, 1)}
                        increaseDisabled={item.quantity >= MAX_ITEM_QUANTITY}
                      />
                    </View>
                  </View>
                </View>
              ))}
            </Card>

            <Card style={styles.summary}>
              <View style={styles.summaryRow}>
                <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>Nëntotali</Text>
                <Text style={[styles.summaryValue, { color: theme.text }]}>{formatEuro(subtotalCents)}</Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>Dërgesa</Text>
                <Text style={[styles.summaryValue, { color: theme.success }]}>Falas</Text>
              </View>
              <View style={[styles.summaryRow, styles.totalRow, { borderTopColor: theme.border }]}>
                <Text style={[styles.totalLabel, { color: theme.text }]}>Totali</Text>
                <Text style={[styles.totalValue, { color: theme.text }]}>{formatEuro(totalCents)}</Text>
              </View>
            </Card>
          </>
        )}
      </ScrollView>

      {items.length > 0 ? (
        <View style={styles.bottomBar}>
          <Button
            title={!isConnected ? 'Pa internet' : `Vazhdo te porosia · ${formatEuro(totalCents)}`}
            onPress={continueToCheckout}
            disabled={!meetsMinimum || !isConnected}
            accessibilityHint={!isConnected ? OFFLINE_ACTION_HINT : undefined}
          />
        </View>
      ) : null}

      <Modal visible={noteEditor !== null} transparent animationType={reduceMotion ? 'none' : 'slide'} onRequestClose={() => setNoteEditor(null)}>
        <View style={styles.modalKeyboard}>
          <Pressable
            accessibilityRole="button"
            style={[StyleSheet.absoluteFill, styles.modalScrim, { backgroundColor: theme.text }]}
            onPress={() => setNoteEditor(null)}
            accessibilityLabel="Mbyll"
          />
          <EkraniMeTastiere mode="modal" style={styles.modalBackdrop} contentContainerStyle={styles.modalScroll}>
            <View style={[styles.modalCard, { backgroundColor: theme.surface }]}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>Shënim për porosinë</Text>
              <Input
                label="Shënim"
                value={noteEditor?.text ?? ''}
                onChangeText={text =>
                  setNoteEditor(prev => (prev ? { ...prev, text: text.slice(0, MAX_NOTE_LENGTH) } : prev))
                }
                placeholder="p.sh. pa qepë"
                multiline
                maxLength={MAX_NOTE_LENGTH}
              />
              <View style={styles.modalActions}>
                <Button title="Anulo" variant="secondary" onPress={() => setNoteEditor(null)} style={styles.modalBtn} />
                <Button title="Ruaj" onPress={saveNote} style={styles.modalBtn} />
              </View>
            </View>
          </EkraniMeTastiere>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    gap: spacing.sm,
  },
  title: { fontSize: typography.size.title, fontWeight: typography.weight.extraBold },
  count: { fontSize: typography.size.small },
  content: { flexGrow: 1, padding: spacing.md, gap: spacing.md },
  empty: { flex: 1, justifyContent: 'center' },
  minimum: { borderRadius: radius.large, padding: spacing.md, gap: spacing.sm },
  minimumRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  minimumText: { flex: 1, fontSize: typography.size.small, fontWeight: typography.weight.bold },
  track: { height: 8, borderRadius: radius.round, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: radius.round },
  items: { paddingVertical: 0 },
  itemRow: { flexDirection: 'row', gap: spacing.sm, paddingVertical: spacing.md },
  itemDivider: { borderTopWidth: 1 },
  itemBody: { flex: 1, gap: spacing.xs },
  itemTop: { flexDirection: 'row', gap: spacing.xs },
  itemText: { flex: 1 },
  itemName: { fontSize: typography.size.body, fontWeight: typography.weight.bold },
  noteTap: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, minHeight: 44 },
  noteText: { flexShrink: 1, fontSize: typography.size.small },
  linePrice: { fontSize: typography.size.body, fontWeight: typography.weight.extraBold },
  itemBottom: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  deleteBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summary: { gap: spacing.sm },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  summaryLabel: { fontSize: typography.size.body },
  summaryValue: { fontSize: typography.size.body, fontWeight: typography.weight.medium },
  totalRow: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: spacing.sm, marginTop: spacing.xs },
  totalLabel: { fontSize: typography.size.subtitle, fontWeight: typography.weight.bold },
  totalValue: { fontSize: typography.size.subtitle, fontWeight: typography.weight.bold },
  bottomBar: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  modalScroll: { flexGrow: 1, justifyContent: 'flex-end', paddingBottom: spacing.xl },
  modalKeyboard: { flex: 1, justifyContent: 'flex-end' },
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
  modalTitle: {
    fontSize: typography.size.subtitle,
    fontWeight: typography.weight.bold,
    marginBottom: spacing.xs,
  },
  modalActions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  modalBtn: { flex: 1 },
});