import { Link, router, type Href } from 'expo-router';
import { useBottomTabBarHeight } from 'expo-router/build/layouts/Tabs';
import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { dil, fshiLlogarine } from '@/auth/hyrja';
import { PRIVACY_POLICY_URL } from '@/config/legal';
import EkraniMeTastiere from '@/components/EkraniMeTastiere';
import GjendjaBosh from '@/components/GjendjaBosh';
import Banner from '@/components/ui/Banner';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import ErrorState from '@/components/ui/ErrorState';
import Input from '@/components/ui/Input';
import PhoneInput from '@/components/ui/PhoneInput';
import { useAuth } from '@/context/auth-context';
import {
  type ProfileSaveInput,
  type UserProfile,
  useProfile,
  validateProfileSave,
} from '@/hooks/use-profile';
import { useRestorantin } from '@/hooks/use-restorantin';
import {
  validateRestaurantSettingsSave,
  type RestaurantSettings,
  type RestaurantSettingsSaveInput,
} from '@/lib/restaurant';
import { usePushGjendja } from '@/lib/njoftimet/regjistrimi';
import { radius, spacing, typography, useTheme } from '@/theme';

type DraftFields = {
  fullName: string;
  phone: string;
  defaultAddress: string;
};

type FieldKey = keyof DraftFields;

function draftFromProfile(
  full_name: string | null | undefined,
  phone: string | null | undefined,
  default_address: string | null | undefined
): DraftFields {
  return {
    fullName: full_name?.trim() ?? '',
    phone: phone?.trim() ?? '',
    defaultAddress: default_address?.trim() ?? '',
  };
}

function draftsEqual(a: DraftFields, b: DraftFields): boolean {
  return (
    a.fullName.trim() === b.fullName.trim() &&
    a.phone.trim() === b.phone.trim() &&
    a.defaultAddress.trim() === b.defaultAddress.trim()
  );
}

function profileFormKey(profile: UserProfile): string {
  return `${profile.id}:${profile.full_name ?? ''}:${profile.phone ?? ''}:${profile.default_address ?? ''}`;
}

function avatarLetter(fullName: string, email: string | null): string {
  const fromName = fullName.trim();
  if (fromName.length > 0) {
    return fromName.charAt(0).toLocaleUpperCase('sq');
  }
  const fromEmail = email?.trim() ?? '';
  if (fromEmail.length > 0) {
    return fromEmail.charAt(0).toLocaleUpperCase('sq');
  }
  return 'P';
}

export default function ProfileScreen() {
  const theme = useTheme();
  const tabBarHeight = useBottomTabBarHeight();
  const { userEmail, isAuthenticated, loading: authLoading } = useAuth();
  const {
    profile,
    isAdmin,
    isCourier,
    loading: profileLoading,
    saving,
    error: profileError,
    refresh,
    saveProfile,
  } = useProfile();
  const restaurant = useRestorantin();
  const pushGjendja = usePushGjendja();

  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [restaurantSuccessMessage, setRestaurantSuccessMessage] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);

  const handleSignOut = useCallback(async () => {
    setSigningOut(true);
    try {
      const result = await dil();
      if (!result.ok) {
        Alert.alert('Nuk u çkyçe', result.error);
      }
    } finally {
      setSigningOut(false);
    }
  }, []);

  const handleSignOutPress = () => {
    Alert.alert('Dil nga llogaria', 'A dëshiron të dilësh nga llogaria?', [
      { text: 'Anulo', style: 'cancel' },
      { text: 'Dil', style: 'destructive', onPress: () => void handleSignOut() },
    ]);
  };

  const handleDeleteAccount = useCallback(async () => {
    setDeletingAccount(true);
    try {
      const result = await fshiLlogarine();
      if (!result.ok) {
        Alert.alert('Nuk u fshi llogaria', result.error);
      }
    } finally {
      setDeletingAccount(false);
    }
  }, []);

  const handleDeleteAccountPress = () => {
    Alert.alert(
      'Fshi llogarinë',
      'Kjo do të fshijë përgjithmonë llogarinë tënde, profilin dhe të gjitha porositë e tua. Ky veprim nuk kthehet mbrapsht.',
      [
        { text: 'Anulo', style: 'cancel' },
        {
          text: 'Fshi llogarinë',
          style: 'destructive',
          onPress: () => void handleDeleteAccount(),
        },
      ]
    );
  };

  const handlePrivacyPress = useCallback(async () => {
    try {
      await Linking.openURL(PRIVACY_POLICY_URL);
    } catch {
      Alert.alert('Nuk u hap lidhja', 'Politika e privatësisë nuk mund të hapet nga ky pajisje.');
    }
  }, []);

  if (authLoading) {
    return (
      <View style={[styles.safeArea, { backgroundColor: theme.background }]}>
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color={theme.primary} />
        </View>
      </View>
    );
  }

  if (!isAuthenticated) {
    return (
      <View style={[styles.safeArea, { backgroundColor: theme.background }]}>
        <View style={[styles.container, { paddingBottom: tabBarHeight + spacing.md }]}>
          <Text style={[styles.title, { color: theme.text }]}>Profili</Text>
          <GjendjaBosh
            icon="person-outline"
            title="Nuk je i kyçur"
            description="Hyr për të parë llogarinë dhe porositë e tua."
            buttonText="Hyr"
            onPress={() => router.push('/login')}
          />
          <Link href="/register" style={[styles.registerLink, { color: theme.primary }]}>
            Nuk ke llogari? Regjistrohu
          </Link>
        </View>
      </View>
    );
  }

  const restaurantPlaceholder = 'Nuk është shtuar';

  return (
    <View style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <EkraniMeTastiere
        style={styles.flex}
        extraBottomInset={tabBarHeight + spacing.lg}
        contentContainerStyle={styles.scrollContent}
      >
          <Text style={[styles.title, { color: theme.text }]}>Profili</Text>

          {profileLoading ? (
            <View style={styles.sectionLoading}>
              <ActivityIndicator size="small" color={theme.primary} />
              <Text style={[styles.loadingText, { color: theme.textSecondary }]}>
                Duke ngarkuar profilin…
              </Text>
            </View>
          ) : profileError ? (
            <ErrorState message={profileError} onRetry={refresh} />
          ) : profile ? (
            <>
              {successMessage ? <Banner message={successMessage} /> : null}
              <ProfileEditCard
                key={profileFormKey(profile)}
                profile={profile}
                userEmail={userEmail}
                isAdmin={isAdmin}
                isCourier={isCourier}
                saving={saving}
                saveProfile={saveProfile}
                onClearSuccess={() => setSuccessMessage(null)}
                onSaveSuccess={() => setSuccessMessage('Ndryshimet u ruajtën.')}
              />
            </>
          ) : null}

          {!profileLoading && isAdmin ? (
            <>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>
                Të dhënat e restorantit
              </Text>
              {restaurantSuccessMessage ? <Banner message={restaurantSuccessMessage} /> : null}
              {restaurant.loading ? (
                <View style={styles.sectionLoading}>
                  <ActivityIndicator size="small" color={theme.primary} />
                  <Text style={[styles.loadingText, { color: theme.textSecondary }]}>
                    Duke ngarkuar…
                  </Text>
                </View>
              ) : restaurant.error ? (
                <ErrorState message={restaurant.error} onRetry={restaurant.refetch} />
              ) : restaurant.settings ? (
                <RestaurantSettingsEditCard
                  key={restaurantSettingsFormKey(restaurant.settings)}
                  settings={restaurant.settings}
                  saving={restaurant.saving}
                  saveSettings={restaurant.saveSettings}
                  onClearSuccess={() => setRestaurantSuccessMessage(null)}
                  onSaveSuccess={() => setRestaurantSuccessMessage('Të dhënat e restorantit u ruajtën.')}
                />
              ) : null}
            </>
          ) : (
            <>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>Restoranti</Text>
              {restaurant.loading ? (
                <View style={styles.sectionLoading}>
                  <ActivityIndicator size="small" color={theme.primary} />
                  <Text style={[styles.loadingText, { color: theme.textSecondary }]}>
                    Duke ngarkuar…
                  </Text>
                </View>
              ) : restaurant.error ? (
                <ErrorState message={restaurant.error} onRetry={restaurant.refetch} />
              ) : (
                <Card style={styles.card}>
                  <ProfileInfoRow
                    label="Emri"
                    value={restaurant.settings?.name ?? restaurantPlaceholder}
                  />
                  <ProfileInfoRow
                    label="Telefoni"
                    value={restaurant.settings?.phone?.trim() || restaurantPlaceholder}
                  />
                  <ProfileInfoRow
                    label="Adresa"
                    value={restaurant.settings?.address?.trim() || restaurantPlaceholder}
                  />
                  <ProfileInfoRow
                    label="Orari"
                    value={restaurant.settings?.hours_text?.trim() || restaurantPlaceholder}
                  />
                </Card>
              )}
            </>
          )}

          {!profileLoading && isAdmin ? (
            <Pressable
              style={[styles.action, { backgroundColor: theme.surface }]}
              onPress={() => router.push('/(admin)/(panel)')}
            >
              <Text style={[styles.actionText, { color: theme.text }]}>Paneli i administratorit</Text>
            </Pressable>
          ) : null}

          {!profileLoading && isCourier ? (
            <Pressable
              style={[styles.action, { backgroundColor: theme.surface }]}
              onPress={() => router.push('/(courier)/(panel)' as Href)}
            >
              <Text style={[styles.actionText, { color: theme.text }]}>Paneli i korrierit</Text>
            </Pressable>
          ) : null}

          <Link href="/(tabs)/orders" style={[styles.link, { color: theme.primary }]}>
            Porositë e mia
          </Link>

          {pushGjendja.mesazhProfili ? (
            <Text style={[styles.pushInfo, { color: theme.textSecondary }]}>
              {pushGjendja.mesazhProfili}
            </Text>
          ) : null}

          <Pressable onPress={() => void handlePrivacyPress()} accessibilityRole="link">
            <Text style={[styles.link, { color: theme.primary }]}>Politika e privatësisë</Text>
          </Pressable>

          <View style={styles.accountActions}>
            <Button
              title={signingOut ? 'Duke dalë…' : 'Dil nga llogaria'}
              variant="secondary"
              onPress={handleSignOutPress}
              loading={signingOut}
              disabled={signingOut || deletingAccount}
              accessibilityLabel="Dil nga llogaria"
              style={[
                styles.signOutButton,
                { backgroundColor: theme.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: theme.border },
              ]}
              textStyle={{ color: theme.text, fontWeight: typography.weight.semibold }}
            />

            <View
              style={[styles.dangerZone, { borderTopColor: theme.border }]}
              accessibilityRole="summary"
            >
              <Text style={[styles.dangerTitle, { color: theme.textSecondary }]}>Zona e rrezikut</Text>
              <Button
                title={deletingAccount ? 'Duke fshirë…' : 'Fshi llogarinë'}
                variant="outlineDanger"
                onPress={handleDeleteAccountPress}
                loading={deletingAccount}
                disabled={signingOut || deletingAccount}
                accessibilityLabel="Fshi llogarinë"
                style={[
                  styles.deleteAccountButton,
                  { backgroundColor: theme.errorSurface, borderColor: theme.error },
                ]}
                textStyle={{ color: theme.error }}
              />
              <Text style={[styles.dangerHint, { color: theme.textSecondary }]}>
                Llogaria, profili dhe porositë fshihen përgjithmonë. Ky veprim nuk kthehet mbrapsht.
              </Text>
            </View>
          </View>
      </EkraniMeTastiere>
    </View>
  );
}

type ProfileEditCardProps = {
  profile: UserProfile;
  userEmail: string | null;
  isAdmin: boolean;
  isCourier: boolean;
  saving: boolean;
  saveProfile: (input: ProfileSaveInput) => Promise<{ ok: true } | { ok: false; error: string }>;
  onSaveSuccess: () => void;
  onClearSuccess: () => void;
};

function ProfileEditCard({
  profile,
  userEmail,
  isAdmin,
  isCourier,
  saving,
  saveProfile,
  onSaveSuccess,
  onClearSuccess,
}: ProfileEditCardProps) {
  const theme = useTheme();
  const initialDraft = draftFromProfile(profile.full_name, profile.phone, profile.default_address);
  const [draft, setDraft] = useState<DraftFields>(initialDraft);
  const [baseline, setBaseline] = useState<DraftFields>(initialDraft);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [touched, setTouched] = useState<Record<FieldKey, boolean>>({
    fullName: false,
    phone: false,
    defaultAddress: false,
  });

  const validation = useMemo(
    () =>
      validateProfileSave({
        full_name: draft.fullName,
        phone: draft.phone,
        default_address: draft.defaultAddress,
      }),
    [draft]
  );

  const fieldErrors = useMemo(() => {
    const errors: Record<FieldKey, string | undefined> = {
      fullName: undefined,
      phone: undefined,
      defaultAddress: undefined,
    };
    if (validation.ok) {
      return errors;
    }
    const message = validation.error;
    if (message.includes('Emri')) errors.fullName = message;
    else if (message.includes('Telefon') || message.includes('Numri')) errors.phone = message;
    else if (message.includes('Adres')) errors.defaultAddress = message;
    return errors;
  }, [validation]);

  const showFieldError = (field: FieldKey) =>
    touched[field] || saveError !== null ? fieldErrors[field] : undefined;

  const isDirty = !draftsEqual(draft, baseline);
  const canSave = isDirty && validation.ok && !saving;

  const markTouched = (field: FieldKey) => {
    setTouched(current => ({ ...current, [field]: true }));
  };

  const updateField = (field: FieldKey, value: string) => {
    onClearSuccess();
    setSaveError(null);
    setDraft(current => ({ ...current, [field]: value }));
  };

  const handleSave = async () => {
    setTouched({ fullName: true, phone: true, defaultAddress: true });
    setSaveError(null);
    onClearSuccess();

    const result = await saveProfile({
      full_name: draft.fullName,
      phone: draft.phone,
      default_address: draft.defaultAddress,
    });

    if (!result.ok) {
      setSaveError(result.error);
      return;
    }

    const next = draftFromProfile(
      draft.fullName,
      draft.phone.trim() || null,
      draft.defaultAddress.trim() || null
    );
    setBaseline(next);
    onSaveSuccess();
  };

  return (
    <Card style={styles.card}>
      <View style={styles.avatarRow}>
        <View style={[styles.avatar, { backgroundColor: theme.primarySurface }]}>
          <Text style={[styles.avatarLetter, { color: theme.primary }]}>
            {avatarLetter(draft.fullName, userEmail)}
          </Text>
        </View>
        <View style={styles.avatarMeta}>
          <Text style={[styles.avatarTitle, { color: theme.text }]}>
            {draft.fullName.trim() || 'Llogaria ime'}
          </Text>
          {isAdmin ? (
            <Text style={[styles.roleBadge, { color: theme.primary }]}>Administrator restoranti</Text>
          ) : null}
          {isCourier ? (
            <Text style={[styles.roleBadge, { color: theme.primary }]}>Korrier</Text>
          ) : null}
        </View>
      </View>

      {saveError ? <Banner message={saveError} variant="error" /> : null}

      <Input
        label="Email"
        value={userEmail ?? ''}
        editable={false}
        onChangeText={() => undefined}
      />

      <Input
        label="Emri"
        value={draft.fullName}
        onChangeText={value => updateField('fullName', value)}
        onBlur={() => markTouched('fullName')}
        error={showFieldError('fullName')}
        autoCapitalize="words"
      />

      <PhoneInput
        label="Telefoni"
        value={draft.phone}
        onChangeText={value => updateField('phone', value)}
        onBlur={() => markTouched('phone')}
        error={showFieldError('phone')}
        placeholder="044123456"
      />

      <Input
        label="Adresa e ruajtur"
        value={draft.defaultAddress}
        onChangeText={value => updateField('defaultAddress', value)}
        onBlur={() => markTouched('defaultAddress')}
        error={showFieldError('defaultAddress')}
        multiline
        numberOfLines={3}
        inputStyle={styles.addressInput}
      />

      <Button
        title="Ruaj ndryshimet"
        onPress={() => void handleSave()}
        disabled={!canSave}
        loading={saving}
      />
    </Card>
  );
}

function ProfileInfoRow({ label, value }: { label: string; value: string }) {
  const theme = useTheme();
  return (
    <View style={styles.infoRow}>
      <Text style={[styles.infoLabel, { color: theme.textSecondary }]}>{label}</Text>
      <Text style={[styles.infoValue, { color: theme.text }]}>{value}</Text>
    </View>
  );
}

type RestaurantDraftFields = {
  name: string;
  phone: string;
  address: string;
  hoursText: string;
};

type RestaurantFieldKey = keyof RestaurantDraftFields;

function restaurantDraftFromSettings(settings: RestaurantSettings): RestaurantDraftFields {
  return {
    name: settings.name?.trim() ?? '',
    phone: settings.phone?.trim() ?? '',
    address: settings.address?.trim() ?? '',
    hoursText: settings.hours_text?.trim() ?? '',
  };
}

function restaurantDraftsEqual(a: RestaurantDraftFields, b: RestaurantDraftFields): boolean {
  return (
    a.name.trim() === b.name.trim() &&
    a.phone.trim() === b.phone.trim() &&
    a.address.trim() === b.address.trim() &&
    a.hoursText.trim() === b.hoursText.trim()
  );
}

function restaurantSettingsFormKey(settings: RestaurantSettings): string {
  return `${settings.id}:${settings.name}:${settings.phone ?? ''}:${settings.address ?? ''}:${settings.hours_text ?? ''}`;
}

type RestaurantSettingsEditCardProps = {
  settings: RestaurantSettings;
  saving: boolean;
  saveSettings: (
    input: RestaurantSettingsSaveInput
  ) => Promise<{ ok: true } | { ok: false; error: string }>;
  onSaveSuccess: () => void;
  onClearSuccess: () => void;
};

function RestaurantSettingsEditCard({
  settings,
  saving,
  saveSettings,
  onSaveSuccess,
  onClearSuccess,
}: RestaurantSettingsEditCardProps) {
  const initialDraft = restaurantDraftFromSettings(settings);
  const [draft, setDraft] = useState<RestaurantDraftFields>(initialDraft);
  const [baseline, setBaseline] = useState<RestaurantDraftFields>(initialDraft);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [touched, setTouched] = useState<Record<RestaurantFieldKey, boolean>>({
    name: false,
    phone: false,
    address: false,
    hoursText: false,
  });

  const validation = useMemo(
    () =>
      validateRestaurantSettingsSave({
        name: draft.name,
        phone: draft.phone,
        address: draft.address,
        hours_text: draft.hoursText,
      }),
    [draft]
  );

  const fieldErrors = useMemo(() => {
    const errors: Record<RestaurantFieldKey, string | undefined> = {
      name: undefined,
      phone: undefined,
      address: undefined,
      hoursText: undefined,
    };
    if (validation.ok) return errors;
    const message = validation.error;
    if (message.includes('Emri')) errors.name = message;
    else if (message.includes('Telefon') || message.includes('shifra')) errors.phone = message;
    else if (message.includes('Adres')) errors.address = message;
    else if (message.includes('Orari')) errors.hoursText = message;
    return errors;
  }, [validation]);

  const showFieldError = (field: RestaurantFieldKey) =>
    touched[field] || saveError !== null ? fieldErrors[field] : undefined;

  const isDirty = !restaurantDraftsEqual(draft, baseline);
  const canSave = isDirty && validation.ok && !saving;

  const markTouched = (field: RestaurantFieldKey) => {
    setTouched(current => ({ ...current, [field]: true }));
  };

  const updateField = (field: RestaurantFieldKey, value: string) => {
    onClearSuccess();
    setSaveError(null);
    setDraft(current => ({ ...current, [field]: value }));
  };

  const handleSave = async () => {
    setTouched({ name: true, phone: true, address: true, hoursText: true });
    setSaveError(null);
    onClearSuccess();

    const result = await saveSettings({
      name: draft.name,
      phone: draft.phone,
      address: draft.address,
      hours_text: draft.hoursText,
    });

    if (!result.ok) {
      setSaveError(result.error);
      return;
    }

    const next = restaurantDraftFromSettings({
      ...settings,
      name: draft.name.trim(),
      phone: draft.phone.trim(),
      address: draft.address.trim(),
      hours_text: draft.hoursText.trim(),
    });
    setBaseline(next);
    onSaveSuccess();
  };

  return (
    <Card style={styles.card}>
      {saveError ? <Banner message={saveError} variant="error" /> : null}

      <Input
        label="Emri i restorantit"
        value={draft.name}
        onChangeText={value => updateField('name', value)}
        onBlur={() => markTouched('name')}
        error={showFieldError('name')}
        autoCapitalize="words"
      />

      <PhoneInput
        label="Telefoni i restorantit"
        value={draft.phone}
        onChangeText={value => updateField('phone', value)}
        onBlur={() => markTouched('phone')}
        error={showFieldError('phone')}
        placeholder="044123456"
      />

      <Input
        label="Adresa"
        value={draft.address}
        onChangeText={value => updateField('address', value)}
        onBlur={() => markTouched('address')}
        error={showFieldError('address')}
        multiline
        numberOfLines={3}
        inputStyle={styles.addressInput}
      />

      <Input
        label="Orari"
        value={draft.hoursText}
        onChangeText={value => updateField('hoursText', value)}
        onBlur={() => markTouched('hoursText')}
        error={showFieldError('hoursText')}
        placeholder="09:00 - 23:00"
      />

      <Button
        title="Ruaj"
        onPress={() => void handleSave()}
        disabled={!canSave}
        loading={saving}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  flex: { flex: 1 },
  loadingWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scrollContent: { flexGrow: 1, padding: spacing.md },
  container: { flex: 1, padding: spacing.md },
  title: { fontSize: typography.size.title, fontWeight: '800', marginBottom: spacing.md },
  sectionTitle: {
    fontSize: typography.size.subtitle,
    fontWeight: typography.weight.bold,
    marginBottom: spacing.sm,
    marginTop: spacing.xs,
  },
  registerLink: { marginTop: spacing.md, textAlign: 'center', fontWeight: '700' },
  card: { marginBottom: spacing.md, gap: spacing.md },
  sectionLoading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
    paddingVertical: spacing.sm,
  },
  loadingText: { fontSize: typography.size.body },
  avatarRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: radius.round,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLetter: { fontSize: typography.size.title, fontWeight: typography.weight.bold },
  avatarMeta: { flex: 1, gap: spacing.xxs },
  avatarTitle: { fontSize: typography.size.subtitle, fontWeight: typography.weight.bold },
  roleBadge: { fontWeight: '800', fontSize: typography.size.small },
  pushInfo: {
    fontSize: typography.size.small,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: spacing.xs,
    paddingHorizontal: spacing.sm,
  },
  addressInput: { minHeight: 72, textAlignVertical: 'top' },
  infoRow: { gap: spacing.xxs },
  infoLabel: { fontSize: typography.size.small, fontWeight: typography.weight.semibold },
  infoValue: { fontSize: typography.size.body, fontWeight: typography.weight.bold },
  action: { borderRadius: radius.large, padding: spacing.md, marginBottom: spacing.sm },
  actionText: { fontSize: typography.size.body, fontWeight: '700' },
  link: { fontWeight: '700', marginBottom: spacing.lg },
  accountActions: { marginTop: spacing.sm, gap: spacing.sm },
  signOutButton: { marginTop: spacing.xs },
  dangerZone: {
    marginTop: spacing.xl,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: spacing.sm,
  },
  dangerTitle: {
    fontSize: typography.size.small,
    fontWeight: typography.weight.semibold,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  deleteAccountButton: { minHeight: 48 },
  dangerHint: { fontSize: typography.size.caption, lineHeight: 18 },
});