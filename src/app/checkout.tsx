import { Ionicons } from '@expo/vector-icons';
import { Redirect, router, useFocusEffect, type Href } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import EkraniMeTastiere from '@/components/EkraniMeTastiere';
import { useAuth } from '@/context/auth-context';
import { useProfile } from '@/hooks/use-profile';
import { useCart } from '@/context/cart-context';
import { Banner, Button, Input, SegmentedControl, StateView, LoadingState } from '@/components/ui';
import { MINIMUM_ORDER_CENTS, RESTAURANT } from '@/config/restaurant';
import { useNetworkState } from '@/hooks/use-network-state';
import { useRestorantin } from '@/hooks/use-restorantin';
import { formatDeliveryFee, formatEuro } from '@/lib';
import { krahasoShporten } from '@/lib/krahasimi-shportes';
import { isInKosovo } from '@/lib/lokacioni/kosova';
import {
  lexoZgjedhjenCheckout,
  MAX_ADDRESS_DETAIL_LENGTH,
  ndertoAdresenEPlote,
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
import { radius, shadows, spacing, typography, useTheme } from '@/theme';
import { effectivePriceCents, type FulfillmentType } from '@/types';

const MESAZH_REZULTAT_I_PANJOHUR =
  'Lidhja u ndërpre dhe nuk dihet nëse porosia arriti. Provo përsëri: porosia nuk do të dyfishohet.';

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

type StepProps = {
  number: number;
  title: string;
};

function StepTitle({ number, title }: StepProps) {
  const theme = useTheme();
  return (
    <View style={styles.step}>
      <View style={[styles.stepNumber, { backgroundColor: theme.text }]}>
        <Text style={[styles.stepNumberText, { color: theme.background }]}>{number}</Text>
      </View>
      <Text accessibilityRole="header" style={[styles.stepTitle, { color: theme.text }]}>
        {title}
      </Text>
    </View>
  );
}

export default function CheckoutScreen() {
  const { isAuthenticated, loading: authLoading, user } = useAuth();
  const { profile, loading: profileLoading, refresh: refreshProfile, patchProfile } = useProfile();
  const { items, clearCart, syncProducts, subtotalCents, isHydrated } = useCart();
  const { isConnected, refresh: refreshNetwork } = useNetworkState();
  const restaurant = useRestorantin();
  const { refreshSilently: refreshRestaurant } = restaurant;
  const theme = useTheme();
  const [fieldOverrides, setFieldOverrides] = useState<CheckoutFieldOverrides>({});
  const profileUserId = user?.id ?? null;
  const prevProfileUserId = useRef(profileUserId);
  const [deliveryTouched, setDeliveryTouched] = useState(false);
  const [confirmedDelivery, setConfirmedDelivery] = useState<ZgjedhjaEDorezimit | null>(null);
  const [addressDetail, setAddressDetail] = useState('');

  useEffect(() => {
    if (prevProfileUserId.current === profileUserId) return;
    prevProfileUserId.current = profileUserId;
    setFieldOverrides({});
    setConfirmedDelivery(null);
    setAddressDetail('');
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

  // Mjafton pika në hartë ose adresa e shkruar; pika e zgjedhur duhet të jetë brenda Kosovës.
  const deliveryLocationValid = deliverySelection
    ? Array.from(deliverySelection.address.trim()).length >= 5 &&
      isInKosovo(deliverySelection.lat, deliverySelection.lng)
    : Array.from(addressDetail.trim()).length >= 5;
  const deliveryError =
    fulfillmentType === 'delivery' && deliveryTouched && !deliveryLocationValid
      ? 'Zgjidh adresën në hartë ose shkruaje (së paku 5 karaktere).'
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
        deliveryAddress:
          fulfillmentType === 'delivery'
            ? deliverySelection
              ? ndertoAdresenEPlote(addressDetail, deliverySelection.address)
              : addressDetail.trim()
            : '',
        deliveryLat: fulfillmentType === 'delivery' ? deliverySelection?.lat : null,
        deliveryLng: fulfillmentType === 'delivery' ? deliverySelection?.lng : null,
        deliveryInstructions: instructions.trim() || undefined,
        fulfillmentType,
        idempotencyKey: attempt.key,
      });

      if (!result.ok) {
        if (result.uncertain) {
          setFormError(MESAZH_REZULTAT_I_PANJOHUR);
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
        <LoadingState label="Po ngarkohet…" />
      </SafeAreaView>
    );
  }

  if (!isAuthenticated) {
    return <Redirect href={{ pathname: '/login', params: { redirect: '/checkout' } }} />;
  }

  const uncertain = formError === MESAZH_REZULTAT_I_PANJOHUR;
  const productCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const backToCart = () => router.navigate('/(tabs)/cart');
  const cardStyle = [styles.card, shadows.small, { backgroundColor: theme.surface }];

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <EkraniMeTastiere
        style={styles.container}
        contentContainerStyle={styles.content}
        header={
          <View style={styles.header}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Kthehu"
              onPress={() => router.back()}
              style={[styles.backButton, shadows.small, { backgroundColor: theme.surface }]}
            >
              <Ionicons name="chevron-back" size={24} color={theme.text} />
            </Pressable>
            <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>
              Përfundo porosinë
            </Text>
            <View style={styles.headerSpacer} />
          </View>
        }
        footer={
          items.length > 0 ? (
            <View style={[styles.bottomBar, shadows.medium, { backgroundColor: theme.surface }]}>
              {/* Gabimi qëndron te butoni, që të shihet kudo që të jetë lista. */}
              {formError ? (
                <Banner
                  variant="error"
                  title={uncertain ? 'Nuk e dimë nëse porosia arriti' : undefined}
                  message={formError}
                  actionLabel={uncertain ? 'Shiko porositë e mia' : undefined}
                  onAction={uncertain ? () => router.navigate('/(tabs)/orders') : undefined}
                />
              ) : null}
              <View style={styles.footerRow}>
                <Text style={[styles.footerInfo, { color: theme.textSecondary }]}>
                  {productCount === 1 ? '1 produkt' : `${productCount} produkte`}
                  {fulfillmentType === 'delivery' ? ' · Dërgesa falas' : ' · Marrje në lokal'}
                </Text>
                <Text style={[styles.footerTotal, { color: theme.text }]}>{formatEuro(totalCents)}</Text>
              </View>
              <Button
                title={submitting ? 'Duke dërguar…' : uncertain ? 'Provo përsëri' : 'Konfirmo porosinë'}
                onPress={handleSubmit}
                disabled={!canSubmit}
                loading={submitting}
              />
            </View>
          ) : null
        }
      >
        {!isConnected ? (
          <Banner
            variant="warning"
            title="Nuk ka internet"
            message="Lidhu me internetin për të bërë porosinë."
            actionLabel="Provo përsëri"
            onAction={() => void refreshNetwork()}
          />
        ) : null}
        {isClosed ? (
          <Banner
            variant="warning"
            message="Restoranti është mbyllur."
            actionLabel="Kthehu te shporta"
            onAction={backToCart}
          />
        ) : null}
        {restaurant.error && !restaurant.settings ? (
          <Banner
            variant="error"
            message="Nuk mund të kontrollohet gjendja e restorantit."
            actionLabel="Provo përsëri"
            onAction={restaurant.refetch}
          />
        ) : null}
        {profileNotice ? <Banner message={profileNotice} variant="info" /> : null}
        {items.length > 0 && subtotalCents < MINIMUM_ORDER_CENTS ? (
          <Banner
            variant="warning"
            message={`Porosia minimale është ${formatEuro(MINIMUM_ORDER_CENTS)}.`}
            actionLabel="Kthehu te shporta"
            onAction={backToCart}
          />
        ) : null}
        {unavailableItems.length > 0 ? (
          <Banner
            variant="error"
            message="Një produkt në shportë nuk është më i disponueshëm. Hiqe nga shporta dhe provo përsëri."
            actionLabel="Kthehu te shporta"
            onAction={backToCart}
          />
        ) : null}
        {priceNotice ? <Banner message={priceNotice} variant="warning" /> : null}

        {items.length === 0 ? (
          <StateView
            illustration="pa-oferta"
            title="Shporta është bosh"
            description="Shto produkte për të vazhduar me porosinë."
            action={{ label: 'Shko te menyja', onPress: () => router.replace('/(tabs)/home') }}
          />
        ) : (
          <>
            <SegmentedControl
              options={[
                { value: 'delivery', label: 'Dërgesë', icon: 'bicycle-outline' },
                { value: 'pickup', label: 'Marrje në lokal', icon: 'storefront-outline' },
              ]}
              value={fulfillmentType}
              onChange={type => {
                setFulfillmentType(type);
                setFormError(null);
              }}
            />

            <StepTitle number={1} title={fulfillmentType === 'delivery' ? 'Ku ta sjellim?' : 'Ku ta marrësh?'} />
            {fulfillmentType === 'delivery' ? (
              <>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={
                    deliverySelection
                      ? `Ndrysho adresën e dërgesës: ${deliverySelection.address}`
                      : 'Zgjidh adresën në hartë'
                  }
                  onPress={openLocationPicker}
                  style={[
                    cardStyle,
                    styles.row,
                    { borderColor: deliveryError ? theme.error : theme.surface },
                  ]}
                >
                  <View style={[styles.pin, { backgroundColor: theme.primarySurface }]}>
                    <Ionicons name="location" size={22} color={theme.primaryStrong} />
                  </View>
                  <View style={styles.rowText}>
                    <Text style={[styles.rowTitle, { color: theme.text }]}>Adresa e dërgesës</Text>
                    <Text style={[styles.rowSubtitle, { color: theme.textSecondary }]}>
                      {deliverySelection ? deliverySelection.address : 'Nuk është zgjedhur ende.'}
                    </Text>
                  </View>
                  <Text style={[styles.rowAction, { color: theme.primaryStrong }]}>
                    {deliverySelection ? 'Ndrysho' : 'Zgjidh'}
                  </Text>
                </Pressable>
                {deliveryError ? (
                  <Text style={[styles.fieldError, { color: theme.error }]}>{deliveryError}</Text>
                ) : null}

                <Input
                  label="Adresa me shkrim"
                  icon="home-outline"
                  value={addressDetail}
                  onChangeText={setAddressDetail}
                  placeholder="Rruga, numri, kati, pranë…"
                  maxLength={MAX_ADDRESS_DETAIL_LENGTH}
                  multiline
                />

                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: saveAddress, disabled: !deliverySelection }}
                  onPress={() => setSaveAddress(current => !current)}
                  style={styles.saveAddressOption}
                  disabled={!deliverySelection}
                >
                  <Ionicons
                    name={saveAddress ? 'checkbox' : 'square-outline'}
                    size={22}
                    color={saveAddress && deliverySelection ? theme.primaryStrong : theme.textSecondary}
                  />
                  <Text style={[styles.saveAddressText, { color: theme.textSecondary }]}>
                    Ruaj si adresë të profilit
                  </Text>
                </Pressable>
              </>
            ) : restaurant.settings ? (
              <View style={[cardStyle, styles.pickup]}>
                <Text style={[styles.rowTitle, { color: theme.text }]}>{restaurant.settings.name}</Text>
                {restaurant.settings.address?.trim() ? (
                  <Text style={[styles.rowSubtitle, { color: theme.textSecondary }]}>
                    {restaurant.settings.address.trim()}
                  </Text>
                ) : null}
                {restaurant.settings.phone?.trim() ? (
                  <Text style={[styles.rowSubtitle, { color: theme.textSecondary }]}>
                    Tel: {restaurant.settings.phone.trim()}
                  </Text>
                ) : null}
                {restaurant.settings.hours_text?.trim() ? (
                  <Text style={[styles.rowSubtitle, { color: theme.textSecondary }]}>
                    Orari: {restaurant.settings.hours_text.trim()}
                  </Text>
                ) : null}
              </View>
            ) : null}

            <StepTitle number={2} title="Kontakti" />
            <Input
              label="Emri i plotë"
              icon="person-outline"
              value={name}
              onChangeText={value => {
                setFieldOverrides(current => ({ ...current, name: value }));
                setFormError(null);
              }}
              onBlur={() => markTouched('name')}
              maxLength={MAX_CUSTOMER_NAME_LENGTH}
              returnKeyType="next"
              error={nameError ?? undefined}
            />
            <Input
              label="Telefoni"
              icon="call-outline"
              value={phone}
              onChangeText={value => {
                setFieldOverrides(current => ({
                  ...current,
                  phone: pastroNumrinTelefonit(value),
                }));
                setFormError(null);
              }}
              onBlur={() => markTouched('phone')}
              placeholder="044123456"
              keyboardType="phone-pad"
              maxLength={9}
              returnKeyType="done"
              error={phoneError ?? undefined}
            />

            <StepTitle number={3} title="Pagesa" />
            <View style={[cardStyle, styles.row, { borderColor: theme.surface }]}>
              <Ionicons name="cash-outline" size={24} color={theme.success} />
              <View style={styles.rowText}>
                <Text style={[styles.rowTitle, { color: theme.text }]}>Para në dorë</Text>
                <Text style={[styles.rowSubtitle, { color: theme.textSecondary }]}>
                  Paguan kur e merr porosinë
                </Text>
              </View>
              <Ionicons name="checkmark-circle" size={24} color={theme.success} />
            </View>

            <Input
              label="Udhëzime shtesë (opsionale)"
              icon="create-outline"
              value={instructions}
              onChangeText={setInstructions}
              maxLength={MAX_INSTRUCTIONS_LENGTH}
            />

            <View style={[cardStyle, styles.summary]}>
              <Text accessibilityRole="header" style={[styles.rowTitle, { color: theme.text }]}>
                Përmbledhja e porosisë
              </Text>
              {items.map(item => (
                <View key={item.id} style={styles.orderRow}>
                  <View style={styles.rowText}>
                    <Text style={[styles.orderLabel, { color: theme.text }]}>
                      {item.name} × {item.quantity}
                    </Text>
                    {item.note?.trim() ? (
                      <Text style={[styles.rowSubtitle, { color: theme.textSecondary }]}>
                        Shënim: {item.note.trim()}
                      </Text>
                    ) : null}
                  </View>
                  <Text style={[styles.orderValue, { color: theme.text }]}>
                    {formatEuro(effectivePriceCents(item) * item.quantity)}
                  </Text>
                </View>
              ))}
              <View style={[styles.orderRow, styles.totalLine, { borderColor: theme.border }]}>
                <Text style={{ color: theme.textSecondary }}>Nëntotali</Text>
                <Text style={{ color: theme.text }}>{formatEuro(subtotalCents)}</Text>
              </View>
              <View style={styles.orderRow}>
                <Text style={{ color: theme.textSecondary }}>Dërgesa</Text>
                <Text style={{ color: theme.success }}>{formatDeliveryFee(deliveryFeeCents)}</Text>
              </View>
              <View style={[styles.orderRow, styles.totalLine, { borderColor: theme.border }]}>
                <Text style={[styles.rowTitle, { color: theme.text }]}>Totali</Text>
                <Text style={[styles.rowTitle, { color: theme.text }]}>{formatEuro(totalCents)}</Text>
              </View>
            </View>
          </>
        )}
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
    gap: spacing.sm,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: radius.round,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { flex: 1, fontSize: typography.size.subtitle, fontWeight: typography.weight.extraBold, textAlign: 'center' },
  headerSpacer: { width: 44 },
  content: { padding: spacing.md, paddingBottom: spacing.lg, gap: spacing.md },
  step: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  stepNumber: {
    minWidth: 28,
    minHeight: 28,
    borderRadius: radius.round,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumberText: { fontSize: typography.size.small, fontWeight: typography.weight.bold },
  stepTitle: { flex: 1, fontSize: typography.size.subtitle, fontWeight: typography.weight.extraBold },
  card: { borderRadius: radius.large, padding: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderWidth: 1 },
  rowText: { flex: 1, gap: spacing.xxs },
  rowTitle: { fontSize: typography.size.body, fontWeight: typography.weight.bold },
  rowSubtitle: { fontSize: typography.size.small },
  rowAction: { fontSize: typography.size.small, fontWeight: typography.weight.bold },
  pin: {
    width: 44,
    height: 44,
    borderRadius: radius.round,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickup: { gap: spacing.xs },
  fieldError: { marginTop: -spacing.sm, fontSize: typography.size.caption },
  saveAddressOption: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 44 },
  saveAddressText: { flexShrink: 1, fontSize: typography.size.small },
  summary: { gap: spacing.sm },
  orderRow: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md },
  orderLabel: { fontWeight: typography.weight.semibold },
  orderValue: { fontWeight: typography.weight.bold },
  totalLine: { borderTopWidth: 1, paddingTop: spacing.sm },
  bottomBar: {
    padding: spacing.md,
    gap: spacing.sm,
    borderTopLeftRadius: radius.large,
    borderTopRightRadius: radius.large,
  },
  footerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  footerInfo: { flex: 1, fontSize: typography.size.small },
  footerTotal: { fontSize: typography.size.subtitle, fontWeight: typography.weight.extraBold },
});
