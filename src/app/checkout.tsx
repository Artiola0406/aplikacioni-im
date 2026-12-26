import { Ionicons } from '@expo/vector-icons';
import { Redirect, router, useFocusEffect, type Href } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import EkraniMeTastiere from '@/components/EkraniMeTastiere';
import { useAuth } from '@/context/auth-context';
import { useProfile } from '@/hooks/use-profile';
import { useCart } from '@/context/cart-context';
import GjendjaBosh from '@/components/GjendjaBosh';
import Banner from '@/components/ui/Banner';
import { MINIMUM_ORDER_CENTS, RESTAURANT } from '@/config/restaurant';
import { useNetworkState } from '@/hooks/use-network-state';
import { useRestorantin } from '@/hooks/use-restorantin';
import { formatDeliveryFee, formatEuro } from '@/lib';
import { krahasoShporten } from '@/lib/krahasimi-shportes';
import { isInKosovo } from '@/lib/lokacioni/kosova';
import {
  lexoZgjedhjenCheckout,
  pastroZgjedhjenCheckout,
  zgjedhjaNgaProfili,
  type ZgjedhjaEDorezimit,
} from '@/lib/lokacioni/zgjedhja-e-dorezimit';
import {
  createOrderFromCart,
  findMyOrderByKey,
  MAX_CUSTOMER_NAME_LENGTH,
  MAX_INSTRUCTIONS_LENGTH,
} from '@/lib/orders';
import { listProductsByIds } from '@/lib/products';
import { supabase } from '@/lib/supabase';
import {
  MESAZH_TELEFON_I_PAVLEFSHEM,
  pastroNumrinTelefonit,
  validoNumrinEKosoves,
} from '@/lib/telefoni-kosoves';
import {
  fshiTentativen,
  krijoTentativen,
  lexoTentativen,
  ruajTentativen,
} from '@/lib/tentativa-porosise';
import { radius, spacing, useTheme } from '@/theme';
import { effectivePriceCents, type FulfillmentType } from '@/types';

type CheckoutField = 'name' | 'phone';

type CheckoutFieldOverrides = Partial<Record<CheckoutField, string>>;

function resolveCheckoutField(
  override: string | undefined,
  fromProfile: string | null | undefined
): string {
  if (override !== undefined) return override;
  return fromProfile?.trim() ?? '';
}

function mesazhCmimiRi(emrat: string[]): string {
  return `Çmimi ka ndryshuar për: ${emrat.join(', ')}. Shiko totalin e ri para se të konfirmosh.`;
}

/** Pyet çka të bëhet kur tentativa pa përgjigje e ka regjistruar porosinë. */
function pyetPerPorosineEkzistuese(): Promise<'shiko' | 'tjeter'> {
  return new Promise(resolve => {
    Alert.alert(
      'Porosia jote u regjistrua',
      'Porosia e mëparshme arriti te restoranti, edhe pse u ndërpre lidhja. Dëshiron ta shohësh, apo të bësh një porosi tjetër?',
      [
        { text: 'Porosi tjetër', onPress: () => resolve('tjeter') },
        { text: 'Shiko porosinë', onPress: () => resolve('shiko') },
      ]
    );
  });
}

function friendlyOrderError(message: string): string {
  const normalized = message.toLocaleLowerCase('sq');

  if (normalized.includes('restoranti') && normalized.includes('mbyll')) {
    return 'Restoranti është mbyllur. Porosia nuk u dërgua.';
  }
  if (normalized.includes('minimum') || normalized.includes('porosia minimale')) {
    return `Porosia minimale është ${formatEuro(MINIMUM_ORDER_CENTS)}.`;
  }
  if (
    normalized.includes('disponueshëm') ||
    normalized.includes('disponueshme') ||
    normalized.includes('unavailable')
  ) {
    return 'Një produkt në shportë nuk është më i disponueshëm. Hiqe nga shporta dhe provo përsëri.';
  }
  if (normalized.includes('internet') || normalized.includes('network') || normalized.includes('fetch')) {
    return 'Porosia nuk u dërgua. Kontrollo lidhjen me internetin dhe provo përsëri.';
  }
  if (normalized.includes('emri')) return 'Emri duhet të ketë të paktën 2 karaktere.';
  if (normalized.includes('telefon')) return MESAZH_TELEFON_I_PAVLEFSHEM;
  if (normalized.includes('adres')) return 'Adresa duhet të ketë të paktën 5 karaktere.';
  if (normalized.includes('lokacioni') || normalized.includes('në hartë')) {
    return 'Zgjidh adresën e dërgesës në hartë para se të konfirmosh porosinë.';
  }
  if (normalized.includes('jashtë kosovës')) {
    return 'Lokacioni i dërgesës duhet të jetë brenda Kosovës.';
  }
  if (normalized.includes('kyçur') || normalized.includes('hyr')) {
    return 'Hyr në llogari për të përfunduar porosinë.';
  }

  return 'Porosia nuk u dërgua për shkak të një gabimi të panjohur. Provo përsëri.';
}

export default function CheckoutScreen() {
  const { isAuthenticated, loading: authLoading, user } = useAuth();
  const { profile, loading: profileLoading, refresh: refreshProfile, patchProfile } = useProfile();
  const { items, clearCart, syncProducts, subtotalCents, isHydrated } = useCart();
  const { isConnected } = useNetworkState();
  const restaurant = useRestorantin();
  const { refreshSilently: refreshRestaurant } = restaurant;
  const theme = useTheme();
  const [fieldOverrides, setFieldOverrides] = useState<CheckoutFieldOverrides>({});
  const profileUserId = user?.id ?? null;
  const prevProfileUserId = useRef(profileUserId);
  const [deliveryTouched, setDeliveryTouched] = useState(false);
  const [confirmedDelivery, setConfirmedDelivery] = useState<ZgjedhjaEDorezimit | null>(null);

  useEffect(() => {
    if (prevProfileUserId.current === profileUserId) return;
    prevProfileUserId.current = profileUserId;
    setFieldOverrides({});
    setConfirmedDelivery(null);
    pastroZgjedhjenCheckout();
  }, [profileUserId]);

  useFocusEffect(
    useCallback(() => {
      const fromStore = lexoZgjedhjenCheckout();
      if (fromStore) {
        setConfirmedDelivery(fromStore);
      }
    }, [])
  );

  const name = resolveCheckoutField(fieldOverrides.name, profile?.full_name);
  const phone = resolveCheckoutField(fieldOverrides.phone, profile?.phone);
  const [instructions, setInstructions] = useState('');
  const [fulfillmentType, setFulfillmentType] = useState<FulfillmentType>('delivery');
  const [saveAddress, setSaveAddress] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [touched, setTouched] = useState<Record<CheckoutField, boolean>>({
    name: false,
    phone: false,
  });
  const submittingRef = useRef(false);
  const [priceNotice, setPriceNotice] = useState<string | null>(null);
  const itemsRef = useRef(items);

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  const deliveryFeeCents = RESTAURANT.deliveryFeeCents;
  const totalCents = subtotalCents + deliveryFeeCents;
  const isClosed = restaurant.settings?.is_open === false;
  const unavailableItems = items.filter(item => !item.isAvailable);

  const nameError =
    touched.name && Array.from(name.trim()).length < 2
      ? 'Emri duhet të ketë të paktën 2 karaktere.'
      : null;
  const phoneDigits = pastroNumrinTelefonit(phone);
  const phoneError =
    touched.phone && !validoNumrinEKosoves(phoneDigits) ? MESAZH_TELEFON_I_PAVLEFSHEM : null;
  const savedDeliveryFromProfile = useMemo(
    () =>
      zgjedhjaNgaProfili(profile?.saved_lat, profile?.saved_lng, profile?.saved_address),
    [profile?.saved_lat, profile?.saved_lng, profile?.saved_address]
  );
  const deliverySelection: ZgjedhjaEDorezimit | null =
    confirmedDelivery ?? savedDeliveryFromProfile;

  const deliveryLocationValid =
    deliverySelection != null &&
    Array.from(deliverySelection.address.trim()).length >= 5 &&
    isInKosovo(deliverySelection.lat, deliverySelection.lng);
  const deliveryError =
    fulfillmentType === 'delivery' && deliveryTouched && !deliveryLocationValid
      ? 'Zgjidh dhe konfirmo adresën e dërgesës në hartë.'
      : null;
  const formIsValid =
    Array.from(name.trim()).length >= 2 &&
    validoNumrinEKosoves(phoneDigits) &&
    (fulfillmentType === 'pickup' || deliveryLocationValid);

  const profileNotice = useMemo(() => {
    if (!user || profileLoading) return null;
    if (!profile) return 'Të dhënat e profilit nuk u ngarkuan. Mund t’i plotësosh vetë.';
    return null;
  }, [user, profile, profileLoading]);

  const markTouched = (field: CheckoutField) => {
    setTouched(current => ({ ...current, [field]: true }));
  };

  const canSubmit =
    isHydrated &&
    items.length > 0 &&
    subtotalCents >= MINIMUM_ORDER_CENTS &&
    formIsValid &&
    !submitting &&
    isConnected &&
    !restaurant.loading &&
    !restaurant.error &&
    restaurant.settings !== null &&
    !isClosed &&
    unavailableItems.length === 0;

  /** Merr çmimet aktuale para konfirmimit; serveri faturon gjithmonë çmimin e vet. */
  const refreshCartProducts = useCallback(async () => {
    const current = itemsRef.current;
    if (current.length === 0) return { ok: true as const, changed: false };

    const result = await listProductsByIds(current.map(item => item.id));
    if (!result.ok) return { ok: false as const, error: result.message };

    const { meCmimTeRi, kaNdryshime } = krahasoShporten(current, result.items);
    if (kaNdryshime) {
      syncProducts(result.items);
      if (meCmimTeRi.length > 0) setPriceNotice(mesazhCmimiRi(meCmimTeRi));
    }
    return { ok: true as const, changed: kaNdryshime };
  }, [setPriceNotice, syncProducts]);

  useFocusEffect(
    useCallback(() => {
      refreshRestaurant();
      void refreshCartProducts();
    }, [refreshCartProducts, refreshRestaurant])
  );

  /** Kthen true kur mund të vazhdohet me porosi të re. */
  const resolvePendingAttempt = useCallback(
    async (userId: string): Promise<{ ok: true; canContinue: boolean } | { ok: false }> => {
      const attempt = await lexoTentativen(userId);
      if (!attempt?.pezull) return { ok: true, canContinue: true };

      const existing = await findMyOrderByKey(userId, attempt.key);
      if (!existing.ok) return { ok: false };
      if (existing.orderId === null) return { ok: true, canContinue: true };

      const choice = await pyetPerPorosineEkzistuese();
      await fshiTentativen(userId);
      if (choice === 'tjeter') return { ok: true, canContinue: true };

      await clearCart();
      router.replace(`/(tabs)/orders/${existing.orderId}` as Href);
      return { ok: true, canContinue: false };
    },
    [clearCart]
  );

  useEffect(() => {
    if (!profileUserId) return;
    const userId = profileUserId;

    void (async () => {
      const attempt = await lexoTentativen(userId);
      if (!attempt?.pezull || submittingRef.current) return;
      submittingRef.current = true;
      setSubmitting(true);
      try {
        await resolvePendingAttempt(userId);
      } finally {
        submittingRef.current = false;
        setSubmitting(false);
      }
    })();
  }, [profileUserId, resolvePendingAttempt]);

  const openLocationPicker = useCallback(() => {
    setDeliveryTouched(true);
    if (deliverySelection) {
      router.push({
        pathname: '/zgjedh-lokacionin',
        params: { lat: String(deliverySelection.lat), lng: String(deliverySelection.lng) },
      });
      return;
    }
    router.push('/zgjedh-lokacionin');
  }, [deliverySelection]);

  const handleSubmit = async () => {
    if (fulfillmentType === 'delivery') {
      setDeliveryTouched(true);
    }
    if (submittingRef.current || !canSubmit || !user) return;

    submittingRef.current = true;
    setSubmitting(true);
    setFormError(null);
    setPriceNotice(null);

    try {
      const pending = await resolvePendingAttempt(user.id);
      if (!pending.ok) {
        setFormError('Nuk mund të kontrollohet porosia e mëparshme. Kontrollo internetin dhe provo përsëri.');
        return;
      }
      if (!pending.canContinue) return;

      const refreshed = await refreshCartProducts();
      if (!refreshed.ok) {
        setFormError(refreshed.error);
        return;
      }
      if (refreshed.changed) {
        Alert.alert('Shporta u përditësua', 'Çmimi ose disponueshmëria ka ndryshuar. Shiko porosinë dhe konfirmoje përsëri.');
        return;
      }

      const attempt = (await lexoTentativen(user.id)) ?? krijoTentativen();
      await ruajTentativen(user.id, { ...attempt, pezull: true });

      const result = await createOrderFromCart({
        items,
        customerName: name.trim(),
        customerPhone: phoneDigits,
        deliveryAddress: fulfillmentType === 'delivery' ? (deliverySelection?.address.trim() ?? '') : '',
        deliveryLat: fulfillmentType === 'delivery' ? deliverySelection?.lat : null,
        deliveryLng: fulfillmentType === 'delivery' ? deliverySelection?.lng : null,
        deliveryInstructions: instructions.trim() || undefined,
        fulfillmentType,
        idempotencyKey: attempt.key,
      });

      if (!result.ok) {
        if (result.uncertain) {
          setFormError(
            'Lidhja u ndërpre dhe nuk dihet nëse porosia arriti. Provo përsëri: porosia nuk do të dyfishohet.'
          );
          return;
        }
        await ruajTentativen(user.id, { ...attempt, pezull: false });
        setFormError(result.error);
        return;
      }

      await fshiTentativen(user.id);
      let addressSaveFailed = false;
      if (saveAddress && fulfillmentType === 'delivery' && deliverySelection) {
        try {
          const trimmedAddress = deliverySelection.address.trim();
          const { error } = await supabase
            .from('profiles')
            .update({
              saved_lat: deliverySelection.lat,
              saved_lng: deliverySelection.lng,
              saved_address: trimmedAddress,
            })
            .eq('id', user.id);
          addressSaveFailed = error !== null;
          if (!addressSaveFailed) {
            patchProfile({
              saved_lat: deliverySelection.lat,
              saved_lng: deliverySelection.lng,
              saved_address: trimmedAddress,
            });
            refreshProfile();
          }
        } catch {
          addressSaveFailed = true;
        }
      }

      const cartCleared = await clearCart();
      const openOrder = () =>
        router.replace(`/(tabs)/orders/${result.orderId}` as Href);
      const warnings: string[] = [];

      if (!cartCleared) warnings.push('Shporta nuk u pastrua në pajisje.');
      if (addressSaveFailed) warnings.push('Adresa e ruajtur nuk u përditësua në profil.');

      if (warnings.length > 0) {
        Alert.alert(
          'Porosia u regjistrua',
          warnings.join(' '),
          [{ text: 'Shiko porosinë', onPress: openOrder }]
        );
      } else {
        openOrder();
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : '';
      setFormError(friendlyOrderError(message));
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  if (authLoading) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
        <ActivityIndicator size="large" color={theme.primary} />
      </SafeAreaView>
    );
  }

  if (!isAuthenticated) {
    return <Redirect href={{ pathname: '/login', params: { redirect: '/checkout' } }} />;
  }

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <EkraniMeTastiere
        style={styles.container}
        extraBottomInset={items.length > 0 ? 88 : 0}
        contentContainerStyle={styles.content}
        header={
          <View style={styles.header}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Kthehu"
              onPress={() => router.back()}
              style={[styles.backButton, { backgroundColor: theme.surface }]}
            >
              <Ionicons name="arrow-back" size={22} color={theme.text} />
            </Pressable>
            <Text style={[styles.title, { color: theme.text }]}>Përfundo porosinë</Text>
            <View style={styles.headerSpacer} />
          </View>
        }
        footer={
          items.length > 0 ? (
            <View
              style={[
                styles.bottomBar,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}
            >
              <Pressable
                accessibilityRole="button"
                onPress={handleSubmit}
                disabled={!canSubmit}
                style={[
                  styles.confirmButton,
                  { backgroundColor: theme.primary },
                  !canSubmit && styles.confirmButtonDisabled,
                ]}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color={theme.onPrimary} />
                ) : null}
                <Text style={[styles.confirmText, { color: theme.onPrimary }]}>
                  {submitting ? 'Duke dërguar…' : `Konfirmo porosinë · ${formatEuro(totalCents)}`}
                </Text>
              </Pressable>
            </View>
          ) : null
        }
      >
          {!isConnected ? (
            <Banner
              message="Nuk ka lidhje me internetin. Lidhu me internetin për të bërë porosinë."
            />
          ) : null}
          {isClosed ? <Banner message="Restoranti është mbyllur." /> : null}
          {restaurant.error && !restaurant.settings ? (
            <View>
              <Banner message="Nuk mund të kontrollohet gjendja e restorantit. Provo përsëri." />
              <Pressable onPress={restaurant.refetch} style={styles.retryButton}>
                <Text style={[styles.retryText, { color: theme.primary }]}>Provo përsëri</Text>
              </Pressable>
            </View>
          ) : null}
          {profileNotice ? <Banner message={profileNotice} variant="info" /> : null}
          {items.length > 0 && subtotalCents < MINIMUM_ORDER_CENTS ? (
            <Banner
              message={`Porosia minimale është ${formatEuro(MINIMUM_ORDER_CENTS)}.`}
            />
          ) : null}
          {unavailableItems.length > 0 ? (
            <Banner
              message="Një produkt në shportë nuk është më i disponueshëm. Hiqe nga shporta dhe provo përsëri."
            />
          ) : null}

          {items.length === 0 ? (
            <GjendjaBosh
              title="Shporta është bosh"
              description="Shto produkte për të vazhduar me porosinë."
              buttonText="Shiko menynë"
              onPress={() => router.replace('/(tabs)/home')}
            />
          ) : (
            <>
              <View style={[styles.sectionCard, { backgroundColor: theme.surface }]}>
                <Text style={[styles.sectionTitle, { color: theme.text }]}>Marrja e porosisë</Text>
                <View style={styles.fulfillmentOptions}>
                  {([
                    ['delivery', 'Dërgesë'],
                    ['pickup', 'Marrje në lokal'],
                  ] as const).map(([type, label]) => {
                    const selected = fulfillmentType === type;
                    return (
                      <Pressable
                        key={type}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: selected }}
                        onPress={() => {
                          setFulfillmentType(type);
                          setFormError(null);
                        }}
                        style={[
                          styles.fulfillmentOption,
                          {
                            backgroundColor: selected ? theme.primarySurface : theme.surfaceMuted,
                            borderColor: selected ? theme.primary : theme.border,
                          },
                        ]}
                      >
                        <Ionicons
                          name={selected ? 'radio-button-on' : 'radio-button-off'}
                          size={20}
                          color={selected ? theme.primary : theme.textSecondary}
                        />
                        <Text style={[styles.fulfillmentText, { color: theme.text }]}>
                          {label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {fulfillmentType === 'pickup' && restaurant.settings ? (
                <View style={[styles.sectionCard, { backgroundColor: theme.surface }]}>
                  <Text style={[styles.sectionTitle, { color: theme.text }]}>
                    Marrja në lokal
                  </Text>
                  <Text style={[styles.pickupLine, { color: theme.text }]}>
                    {restaurant.settings.name}
                  </Text>
                  {restaurant.settings.address?.trim() ? (
                    <Text style={[styles.pickupLine, { color: theme.textSecondary }]}>
                      {restaurant.settings.address.trim()}
                    </Text>
                  ) : null}
                  {restaurant.settings.phone?.trim() ? (
                    <Text style={[styles.pickupLine, { color: theme.textSecondary }]}>
                      Tel: {restaurant.settings.phone.trim()}
                    </Text>
                  ) : null}
                  {restaurant.settings.hours_text?.trim() ? (
                    <Text style={[styles.pickupLine, { color: theme.textSecondary }]}>
                      Orari: {restaurant.settings.hours_text.trim()}
                    </Text>
                  ) : null}
                </View>
              ) : null}

              <View style={[styles.sectionCard, { backgroundColor: theme.surface }]}>
                <Text style={[styles.sectionTitle, { color: theme.text }]}>Pagesa</Text>
                <View
                  style={[
                    styles.paymentOption,
                    { backgroundColor: theme.surfaceMuted, borderColor: theme.border },
                  ]}
                >
                  <Ionicons name="cash-outline" size={22} color={theme.primary} />
                  <Text style={[styles.paymentText, { color: theme.text }]}>
                    Para në dorë
                  </Text>
                </View>
              </View>

              <View style={[styles.sectionCard, { backgroundColor: theme.surface }]}>
                <Text style={[styles.sectionTitle, { color: theme.text }]}>
                  Të dhënat e klientit
                </Text>
                <View style={styles.inputGroup}>
                  <TextInput
                    accessibilityLabel="Emri i plotë"
                    value={name}
                    onChangeText={value => {
                      setFieldOverrides(current => ({ ...current, name: value }));
                      setFormError(null);
                    }}
                    onBlur={() => markTouched('name')}
                    placeholder="Emri i plotë"
                    maxLength={MAX_CUSTOMER_NAME_LENGTH}
                    placeholderTextColor={theme.textSecondary}
                    style={[
                      styles.input,
                      { backgroundColor: theme.surfaceMuted, color: theme.text, borderColor: theme.border },
                    ]}
                    returnKeyType="next"
                  />
                  {nameError ? <Text style={[styles.fieldError, { color: theme.error }]}>{nameError}</Text> : null}

                  <TextInput
                    accessibilityLabel="Telefoni"
                    value={phone}
                    onChangeText={value => {
                      setFieldOverrides(current => ({
                        ...current,
                        phone: pastroNumrinTelefonit(value),
                      }));
                      setFormError(null);
                    }}
                    onBlur={() => markTouched('phone')}
                    placeholder="Telefoni"
                    placeholderTextColor={theme.textSecondary}
                    keyboardType="phone-pad"
                    maxLength={9}
                    style={[
                      styles.input,
                      { backgroundColor: theme.surfaceMuted, color: theme.text, borderColor: theme.border },
                    ]}
                    returnKeyType={fulfillmentType === 'delivery' ? 'next' : 'done'}
                  />
                  {phoneError ? <Text style={[styles.fieldError, { color: theme.error }]}>{phoneError}</Text> : null}

                  {fulfillmentType === 'delivery' ? (
                    <>
                      <View
                        style={[
                          styles.deliveryCard,
                          { backgroundColor: theme.surfaceMuted, borderColor: theme.border },
                        ]}
                      >
                        <Text style={[styles.deliveryLabel, { color: theme.textSecondary }]}>
                          Adresa e dërgesës
                        </Text>
                        {deliverySelection ? (
                          <Text style={[styles.deliveryAddress, { color: theme.text }]}>
                            {deliverySelection.address}
                          </Text>
                        ) : (
                          <Text style={[styles.deliveryPlaceholder, { color: theme.textSecondary }]}>
                            Nuk është zgjedhur ende lokacioni.
                          </Text>
                        )}
                        <Pressable
                          accessibilityRole="button"
                          onPress={openLocationPicker}
                          style={[styles.deliveryPickerBtn, { borderColor: theme.primary }]}
                        >
                          <Ionicons name="map-outline" size={18} color={theme.primary} />
                          <Text style={[styles.deliveryPickerText, { color: theme.primary }]}>
                            {deliverySelection ? 'Ndrysho lokacionin' : 'Zgjidh adresën në hartë'}
                          </Text>
                        </Pressable>
                      </View>
                      {deliveryError ? (
                        <Text style={[styles.fieldError, { color: theme.error }]}>{deliveryError}</Text>
                      ) : null}

                      <Pressable
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: saveAddress }}
                        onPress={() => setSaveAddress(current => !current)}
                        style={styles.saveAddressOption}
                        disabled={!deliverySelection}
                      >
                        <Ionicons
                          name={saveAddress ? 'checkbox' : 'square-outline'}
                          size={20}
                          color={
                            saveAddress && deliverySelection ? theme.primary : theme.textSecondary
                          }
                        />
                        <Text style={[styles.saveAddressText, { color: theme.textSecondary }]}>
                          Ruaj si adresë të profilit
                        </Text>
                      </Pressable>
                    </>
                  ) : null}

                  <TextInput
                    accessibilityLabel="Udhëzime shtesë"
                    value={instructions}
                    onChangeText={setInstructions}
                    placeholder="Udhëzime shtesë (opsionale)"
                    maxLength={MAX_INSTRUCTIONS_LENGTH}
                    placeholderTextColor={theme.textSecondary}
                    style={[
                      styles.input,
                      { backgroundColor: theme.surfaceMuted, color: theme.text, borderColor: theme.border },
                    ]}
                  />
                </View>
              </View>

              <View style={[styles.sectionCard, { backgroundColor: theme.surface }]}>
                <Text style={[styles.sectionTitle, { color: theme.text }]}>
                  Përmbledhja e porosisë
                </Text>
                {items.map(item => (
                  <View key={item.id} style={styles.orderRow}>
                    <View style={styles.orderDetails}>
                      <Text style={[styles.orderLabel, { color: theme.text }]}>
                        {item.name} × {item.quantity}
                      </Text>
                      {item.note?.trim() ? (
                        <Text style={[styles.noteText, { color: theme.textSecondary }]}>
                          Shënim: {item.note.trim()}
                        </Text>
                      ) : null}
                    </View>
                    <Text style={[styles.orderValue, { color: theme.text }]}>
                      {formatEuro(effectivePriceCents(item) * item.quantity)}
                    </Text>
                  </View>
                ))}
                <View style={[styles.totalLine, { borderColor: theme.border }]}>
                  <Text style={[styles.label, { color: theme.textSecondary }]}>Nëntotali</Text>
                  <Text style={{ color: theme.text }}>{formatEuro(subtotalCents)}</Text>
                </View>
                <View style={styles.totalLine}>
                  <Text style={[styles.label, { color: theme.textSecondary }]}>Dërgesa</Text>
                  <Text style={{ color: theme.text }}>{formatDeliveryFee(deliveryFeeCents)}</Text>
                </View>
                <View style={[styles.totalLine, styles.totalLineStrong, { borderColor: theme.border }]}>
                  <Text style={[styles.labelStrong, { color: theme.text }]}>Totali</Text>
                  <Text style={[styles.totalStrong, { color: theme.text }]}>
                    {formatEuro(totalCents)}
                  </Text>
                </View>
              </View>
            </>
          )}

          {priceNotice ? <Banner message={priceNotice} variant="warning" /> : null}
          {formError ? <Banner message={formError} /> : null}
      </EkraniMeTastiere>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
    paddingBottom: spacing.sm,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: radius.round,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 20, fontWeight: '800', textAlign: 'center' },
  headerSpacer: { width: 40 },
  content: { padding: spacing.md, paddingBottom: 140 },
  sectionCard: { borderRadius: radius.large, padding: spacing.md, marginBottom: spacing.md },
  sectionTitle: { fontSize: 17, fontWeight: '800', marginBottom: spacing.md },
  pickupLine: { fontSize: 15, lineHeight: 22, marginBottom: spacing.xs },
  fulfillmentOptions: { flexDirection: 'row', gap: spacing.sm },
  fulfillmentOption: {
    flex: 1,
    minHeight: 48,
    borderWidth: 1,
    borderRadius: radius.medium,
    paddingHorizontal: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  fulfillmentText: { fontSize: 14, fontWeight: '700' },
  paymentOption: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: radius.medium,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  paymentText: { flex: 1, fontWeight: '700' },
  inputGroup: { gap: spacing.sm },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: radius.medium,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  fieldError: { marginTop: -spacing.xs, fontSize: 12 },
  deliveryCard: {
    borderWidth: 1,
    borderRadius: radius.medium,
    padding: spacing.md,
    gap: spacing.sm,
  },
  deliveryLabel: { fontSize: 12, fontWeight: '600' },
  deliveryAddress: { fontSize: 15, lineHeight: 22 },
  deliveryPlaceholder: { fontSize: 14 },
  deliveryPickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    minHeight: 44,
    borderRadius: radius.medium,
    borderWidth: 1,
  },
  deliveryPickerText: { fontWeight: '700', fontSize: 14 },
  saveAddressOption: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xs },
  saveAddressText: { fontSize: 14 },
  orderRow: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md, marginBottom: spacing.md },
  orderDetails: { flex: 1 },
  orderLabel: { fontWeight: '600' },
  noteText: { marginTop: spacing.xs, fontSize: 13 },
  orderValue: { fontWeight: '700' },
  totalLine: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.md },
  totalLineStrong: { borderTopWidth: 1, paddingTop: spacing.md },
  label: {},
  labelStrong: { fontWeight: '800' },
  totalStrong: { fontWeight: '800' },
  retryButton: { alignSelf: 'flex-start', marginTop: -spacing.md, marginBottom: spacing.lg },
  retryText: { fontWeight: '700' },
  bottomBar: {
    borderTopWidth: 1,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
  },
  confirmButton: {
    minHeight: 52,
    borderRadius: radius.round,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.sm,
  },
  confirmButtonDisabled: { opacity: 0.5 },
  confirmText: { fontWeight: '800', textAlign: 'center', fontSize: 15 },
});
