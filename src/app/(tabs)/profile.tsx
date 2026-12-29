import { router, type Href } from 'expo-router';
import { useBottomTabBarHeight } from 'expo-router/build/layouts/Tabs';
import { useCallback, useMemo, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';

import { dil } from '@/auth/hyrja';
import { hapPolitikenEPrivatesise } from '@/lib/legal/hapPolitiken';
import EkraniMeTastiere from '@/components/EkraniMeTastiere';
import KartaLlogarise from '@/components/KartaLlogarise';
import {
  Banner,
  Button,
  Card,
  ErrorState,
  Input,
  ListRow,
  LoadingState,
  OfflineBanner,
  Skeleton,
  StateView,
} from '@/components/ui';
import PhoneInput from '@/components/ui/PhoneInput';
import ZonaERrezikut from '@/components/ZonaERrezikut';
import { useAuth } from '@/context/auth-context';
import {
  type ProfileSaveInput,
  type UserProfile,
  useProfile,
  validateProfileSave,
} from '@/hooks/use-profile';
import { useNetworkState } from '@/hooks/use-network-state';
import { useRestorantin } from '@/hooks/use-restorantin';
import {
  validateRestaurantSettingsSave,
  type RestaurantSettings,
  type RestaurantSettingsSaveInput,
} from '@/lib/restaurant';
import CilesimetNjoftimePush from '@/components/njoftimet/CilesimetNjoftimePush';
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

  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [restaurantSuccessMessage, setRestaurantSuccessMessage] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [editingProfile, setEditingProfile] = useState(false);
  const [restaurantOpen, setRestaurantOpen] = useState(false);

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

  const handlePrivacyPress = useCallback(() => {
    void hapPolitikenEPrivatesise();
  }, []);

  if (authLoading) {
    return (
      <View style={[styles.safeArea, { backgroundColor: theme.background }]}>
        <LoadingState label="Po ngarkohet profili…" />
      </View>
    );
  }

  if (!isAuthenticated) {
    return (
      <View style={[styles.safeArea, styles.centered, { backgroundColor: theme.background }]}>
        <StateView
          icon="person-outline"
          title="Nuk je i kyçur"
          description="Hyr për të parë llogarinë dhe porositë e tua."
          action={{ label: 'Hyr', onPress: () => router.push('/login') }}
          secondaryAction={{ label: 'Regjistrohu', onPress: () => router.push('/register') }}
        />
      </View>
    );
  }

  const restaurantPlaceholder = 'Nuk është shtuar';
  const savedAddress = profile?.saved_address?.trim() || profile?.default_address?.trim();
  const openEditor = () => {
    setSuccessMessage(null);
    setEditingProfile(true);
  };

  return (
    <View style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <EkraniMeTastiere
        style={styles.flex}
        extraBottomInset={tabBarHeight + spacing.lg}
        contentContainerStyle={styles.scrollContent}
      >
          <OfflineBanner />
          {successMessage ? <Banner message={successMessage} /> : null}

          {profileLoading ? (
            <View style={styles.skeleton} accessibilityLabel="Duke ngarkuar profilin…">
              <Skeleton style={styles.skeletonCard} />
              <Skeleton style={styles.skeletonRows} />
            </View>
          ) : profileError ? (
            <ErrorState message={profileError} onRetry={refresh} />
          ) : profile ? (
            <KartaLlogarise
              name={profile.full_name ?? ''}
              email={userEmail}
              roleLabel={isAdmin ? 'Administrator' : isCourier ? 'Korrier' : undefined}
              actionLabel={editingProfile ? 'Mbyll' : 'Ndrysho'}
              onAction={editingProfile ? () => setEditingProfile(false) : openEditor}
            />
          ) : null}

          {!profileLoading && !profileError && profile && editingProfile ? (
            <ProfileEditCard
              key={profileFormKey(profile)}
              profile={profile}
              saving={saving}
              saveProfile={saveProfile}
              onClearSuccess={() => setSuccessMessage(null)}
              onSaveSuccess={() => {
                setEditingProfile(false);
                setSuccessMessage('Ndryshimet u ruajtën.');
              }}
            />
          ) : null}

          <Card style={styles.rows}>
            <ListRow icon="receipt-outline" title="Porositë e mia" onPress={() => router.push('/(tabs)/orders')} />
            {!profileLoading && profile ? (
              <>
                <ListRow
                  divider
                  icon="call-outline"
                  title="Telefoni"
                  subtitle={profile.phone?.trim() || restaurantPlaceholder}
                  onPress={openEditor}
                />
                <ListRow
                  divider
                  icon="location-outline"
                  title="Adresa e ruajtur"
                  subtitle={savedAddress || restaurantPlaceholder}
                  onPress={openEditor}
                />
                <CilesimetNjoftimePush divider />
              </>
            ) : null}
          </Card>

          <Card style={styles.rows}>
            <ListRow
              icon="storefront-outline"
              title={isAdmin ? 'Të dhënat e restorantit' : 'Restoranti'}
              subtitle="Telefoni, adresa dhe orari"
              expanded={restaurantOpen}
              onPress={() => setRestaurantOpen(current => !current)}
            />
            {!profileLoading && isAdmin ? (
              <ListRow
                divider
                icon="grid-outline"
                title="Paneli i administratorit"
                onPress={() => router.push('/(admin)/(panel)')}
              />
            ) : null}
            {!profileLoading && isCourier ? (
              <ListRow
                divider
                icon="bicycle-outline"
                title="Paneli i korrierit"
                onPress={() => router.push('/(courier)/(panel)' as Href)}
              />
            ) : null}
            <ListRow
              divider
              icon="shield-checkmark-outline"
              title="Politika e privatësisë"
              onPress={handlePrivacyPress}
            />
          </Card>

          {restaurantOpen ? (
            <>
              {restaurantSuccessMessage ? <Banner message={restaurantSuccessMessage} /> : null}
              {restaurant.loading ? (
                <Skeleton style={styles.skeletonInfo} />
              ) : restaurant.error ? (
                <ErrorState message={restaurant.error} onRetry={restaurant.refetch} />
              ) : !profileLoading && isAdmin ? (
                restaurant.settings ? (
                  <RestaurantSettingsEditCard
                    key={restaurantSettingsFormKey(restaurant.settings)}
                    settings={restaurant.settings}
                    saving={restaurant.saving}
                    saveSettings={restaurant.saveSettings}
                    onClearSuccess={() => setRestaurantSuccessMessage(null)}
                    onSaveSuccess={() => setRestaurantSuccessMessage('Të dhënat e restorantit u ruajtën.')}
                  />
                ) : null
              ) : (
                <Card style={styles.card}>
                  <Text style={[styles.restaurantName, { color: theme.text }]}>
                    {restaurant.settings?.name ?? restaurantPlaceholder}
                  </Text>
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
          ) : null}

          <Button
            title={signingOut ? 'Duke dalë…' : 'Dil nga llogaria'}
            icon="log-out-outline"
            variant="ghost"
            onPress={handleSignOutPress}
            loading={signingOut}
            disabled={signingOut || deletingAccount}
          />
          <ZonaERrezikut disabled={signingOut} onDeletingChange={setDeletingAccount} />
      </EkraniMeTastiere>
    </View>
  );
}

type ProfileEditCardProps = {
  profile: UserProfile;
  saving: boolean;
  saveProfile: (input: ProfileSaveInput) => Promise<{ ok: true } | { ok: false; error: string }>;
  onSaveSuccess: () => void;
  onClearSuccess: () => void;
};

function ProfileEditCard({
  profile,
  saving,
  saveProfile,
  onSaveSuccess,
  onClearSuccess,
}: ProfileEditCardProps) {
  const { isConnected } = useNetworkState();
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
      {saveError ? <Banner message={saveError} variant="error" /> : null}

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

      <ProfileInfoRow
        label="Adresa e dërgesës (nga harta)"
        value={
          profile.saved_address?.trim()
            ? profile.saved_address.trim()
            : 'Ruhet kur porosit me «Ruaj si adresë të profilit».'
        }
        muted={!profile.saved_address?.trim()}
        multiline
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
        disabled={!canSave || !isConnected}
        loading={saving}
      />
    </Card>
  );
}

type ProfileInfoRowProps = {
  label: string;
  value: string;
  muted?: boolean;
  multiline?: boolean;
};

function ProfileInfoRow({ label, value, muted = false, multiline = false }: ProfileInfoRowProps) {
  const theme = useTheme();
  return (
    <View style={styles.infoRow}>
      <Text style={[styles.infoLabel, { color: theme.textSecondary }]}>{label}</Text>
      <Text
        style={[
          styles.infoValue,
          multiline ? styles.infoValueMultiline : null,
          { color: muted ? theme.textSecondary : theme.text },
        ]}
        numberOfLines={multiline ? 5 : undefined}
      >
        {value}
      </Text>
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
  const { isConnected } = useNetworkState();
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
        disabled={!canSave || !isConnected}
        loading={saving}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  centered: { justifyContent: 'center' },
  flex: { flex: 1 },
  scrollContent: { flexGrow: 1, padding: spacing.md, gap: spacing.md },
  skeleton: { gap: spacing.md },
  skeletonCard: { height: 96, borderRadius: radius.large },
  skeletonRows: { height: 220, borderRadius: radius.large },
  skeletonInfo: { height: 140, borderRadius: radius.large },
  card: { gap: spacing.md },
  rows: { paddingVertical: 0 },
  restaurantName: { fontSize: typography.size.subtitle, fontWeight: typography.weight.bold },
  addressInput: { minHeight: 72, textAlignVertical: 'top' },
  infoRow: { gap: spacing.xxs },
  infoLabel: { fontSize: typography.size.small, fontWeight: typography.weight.semibold },
  infoValue: { fontSize: typography.size.body, fontWeight: typography.weight.bold },
  infoValueMultiline: { flexShrink: 1, fontWeight: typography.weight.semibold },
});
