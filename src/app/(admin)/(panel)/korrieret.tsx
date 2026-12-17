import { useFocusEffect } from 'expo-router';
import { useBottomTabBarHeight } from 'expo-router/build/layouts/Tabs';
import { useCallback, useState } from 'react';
import { Alert, FlatList, Linking, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EkraniListaMeTastiere } from '@/components/EkraniMeTastiere';
import { Button, Card, EmptyState, ErrorState, Input, LoadingState } from '@/components/ui';
import PhoneInput from '@/components/ui/PhoneInput';
import {
  findProfileIdByEmail,
  listCouriers,
  setUserRole,
  updateDriverProfile,
  validateDriverProfileInput,
  type CourierRow,
} from '@/lib/couriers-admin';
import { validoNumrinEKosoves } from '@/lib/telefoni-kosoves';
import { spacing, typography, useTheme } from '@/theme';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getCourierDisplayName(courier: CourierRow): string {
  const name = courier.full_name?.trim();
  if (name) return name;
  const email = courier.email?.trim();
  if (email) return email;
  return 'Pa emër';
}

function formatOptionalText(value: string | null): string {
  const trimmed = value?.trim();
  return trimmed ? trimmed : '—';
}

type CourierCardProps = {
  item: CourierRow;
  adding: boolean;
  removingId: string | null;
  savingId: string | null;
  onSave: (courier: CourierRow, fullName: string, phone: string) => Promise<void>;
  onRemove: (courier: CourierRow) => void;
};

function CourierCard({
  item,
  adding,
  removingId,
  savingId,
  onSave,
  onRemove,
}: CourierCardProps) {
  const theme = useTheme();
  const [editName, setEditName] = useState(item.full_name?.trim() ?? '');
  const [editPhone, setEditPhone] = useState(item.phone?.trim() ?? '');
  const [nameError, setNameError] = useState<string | undefined>();
  const [phoneError, setPhoneError] = useState<string | undefined>();

  const storedPhoneDigits = item.phone?.replace(/\D/g, '') ?? '';
  const canCall = storedPhoneDigits.length > 0 && validoNumrinEKosoves(storedPhoneDigits);

  const onCall = useCallback(async (phone: string) => {
    const digits = phone.replace(/\s/g, '');
    const url = `tel:${digits}`;
    try {
      const can = await Linking.canOpenURL(url);
      if (!can) {
        Alert.alert('Nuk u hap', 'Telefoni nuk mund të hapet nga ky pajisje.');
        return;
      }
      await Linking.openURL(url);
    } catch {
      Alert.alert('Nuk u hap', 'Telefoni nuk mund të hapet nga ky pajisje.');
    }
  }, []);

  const onSavePress = useCallback(() => {
    const validated = validateDriverProfileInput(editName, editPhone);
    if (!validated.ok) {
      if (validated.message.includes('Emri')) {
        setNameError(validated.message);
        setPhoneError(undefined);
      } else {
        setPhoneError(validated.message);
        setNameError(undefined);
      }
      return;
    }
    setNameError(undefined);
    setPhoneError(undefined);
    void onSave(item, editName, editPhone);
  }, [editName, editPhone, item, onSave]);

  const isSaving = savingId === item.id;
  const isRemoving = removingId === item.id;
  const busyElsewhere =
    adding || (removingId !== null && removingId !== item.id) || (savingId !== null && savingId !== item.id);

  return (
    <Card style={styles.courierCard}>
      <Text style={[styles.name, { color: theme.text }]}>{getCourierDisplayName(item)}</Text>
      <Text style={[styles.meta, { color: theme.textSecondary }]}>{formatOptionalText(item.email)}</Text>
      <View style={styles.phoneRow}>
        <Text style={[styles.meta, styles.phoneText, { color: theme.textSecondary }]}>
          {formatOptionalText(item.phone)}
        </Text>
        {canCall && item.phone ? (
          <Button
            title="Thirr korrierin"
            variant="secondary"
            onPress={() => void onCall(item.phone!)}
            style={styles.phoneBtn}
            disabled={busyElsewhere || isSaving || isRemoving}
          />
        ) : null}
      </View>

      <View style={styles.editSection}>
        <Input
          label="Emri"
          value={editName}
          onChangeText={value => {
            setEditName(value);
            if (nameError) setNameError(undefined);
          }}
          error={nameError}
          editable={!isSaving && !isRemoving && !busyElsewhere}
          autoCapitalize="words"
        />
        <PhoneInput
          label="Telefoni"
          value={editPhone}
          onChangeText={value => {
            setEditPhone(value);
            if (phoneError) setPhoneError(undefined);
          }}
          error={phoneError}
          placeholder="044123456"
          editable={!isSaving && !isRemoving && !busyElsewhere}
        />
        <Button
          title="Ruaj"
          onPress={onSavePress}
          loading={isSaving}
          disabled={busyElsewhere || isRemoving}
          style={styles.saveButton}
        />
      </View>

      <Button
        title="Hiqe nga korrierët"
        variant="danger"
        onPress={() => onRemove(item)}
        loading={isRemoving}
        disabled={adding || busyElsewhere || isSaving}
        style={[styles.removeButton, { backgroundColor: theme.accent }]}
        textStyle={{ color: theme.onPrimary }}
      />
    </Card>
  );
}

export default function AdminCouriersScreen() {
  const theme = useTheme();
  const tabBarHeight = useBottomTabBarHeight();
  const [email, setEmail] = useState('');
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [emailError, setEmailError] = useState<string | undefined>();
  const [newNameError, setNewNameError] = useState<string | undefined>();
  const [newPhoneError, setNewPhoneError] = useState<string | undefined>();
  const [couriers, setCouriers] = useState<CourierRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [listError, setListError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);

  const loadCouriers = useCallback(async (showLoading: boolean) => {
    if (showLoading) setLoading(true);
    else setRefreshing(true);

    const result = await listCouriers();
    if (!result.ok) {
      setListError(result.message);
      setCouriers([]);
    } else {
      setListError(null);
      setCouriers(result.couriers);
    }

    if (showLoading) setLoading(false);
    else setRefreshing(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadCouriers(true);
    }, [loadCouriers])
  );

  const validateEmail = useCallback((value: string): string | null => {
    const normalized = value.trim().toLowerCase();
    if (!normalized) {
      return 'Shkruaj email-in e përdoruesit.';
    }
    if (!EMAIL_PATTERN.test(normalized)) {
      return 'Email-i nuk është i vlefshëm.';
    }
    return null;
  }, []);

  const onMakeCourier = useCallback(async () => {
    const validation = validateEmail(email);
    if (validation) {
      setEmailError(validation);
      return;
    }
    setEmailError(undefined);

    const profileValidation = validateDriverProfileInput(newName, newPhone);
    if (!profileValidation.ok) {
      if (profileValidation.message.includes('Emri')) {
        setNewNameError(profileValidation.message);
        setNewPhoneError(undefined);
      } else {
        setNewPhoneError(profileValidation.message);
        setNewNameError(undefined);
      }
      return;
    }
    setNewNameError(undefined);
    setNewPhoneError(undefined);

    const normalized = email.trim().toLowerCase();
    setAdding(true);
    const result = await setUserRole(normalized, 'driver');
    if (!result.ok) {
      setAdding(false);
      Alert.alert('Nuk u shtua', result.message);
      return;
    }

    const hasProfileFields =
      profileValidation.payload.full_name !== null || profileValidation.payload.phone !== null;

    if (hasProfileFields) {
      const idResult = await findProfileIdByEmail(normalized);
      if (!idResult.ok) {
        setAdding(false);
        Alert.alert('Sukses me paralajmërim', `Përdoruesi u bë korrier, por profili nuk u përditësua: ${idResult.message}`);
        setEmail('');
        setNewName('');
        setNewPhone('');
        await loadCouriers(false);
        return;
      }
      const updateResult = await updateDriverProfile(idResult.id, profileValidation.payload);
      setAdding(false);
      if (!updateResult.ok) {
        Alert.alert('Sukses me paralajmërim', `Përdoruesi u bë korrier, por emri/telefoni nuk u ruajtën: ${updateResult.message}`);
      } else {
        Alert.alert('Sukses', 'Përdoruesi u bë korrier.');
      }
    } else {
      setAdding(false);
      Alert.alert('Sukses', 'Përdoruesi u bë korrier.');
    }

    setEmail('');
    setNewName('');
    setNewPhone('');
    await loadCouriers(false);
  }, [email, loadCouriers, newName, newPhone, validateEmail]);

  const onSaveCourier = useCallback(
    async (courier: CourierRow, fullName: string, phone: string) => {
      const validated = validateDriverProfileInput(fullName, phone);
      if (!validated.ok) {
        Alert.alert('Nuk u ruajt', validated.message);
        return;
      }

      setSavingId(courier.id);
      const result = await updateDriverProfile(courier.id, validated.payload);
      setSavingId(null);

      if (!result.ok) {
        Alert.alert('Nuk u ruajt', result.message);
        return;
      }

      Alert.alert('Sukses', 'Të dhënat e korrierit u përditësuan.');
      await loadCouriers(false);
    },
    [loadCouriers]
  );

  const performRemove = useCallback(
    async (courier: CourierRow) => {
      const courierEmail = courier.email?.trim().toLowerCase();
      if (!courierEmail) {
        Alert.alert(
          'Gabim',
          'Ky korrier nuk ka email të ruajtur. Rifresko listën ose kontrollo migrimin në Supabase.'
        );
        return;
      }

      setRemovingId(courier.id);
      const result = await setUserRole(courierEmail, 'customer');
      setRemovingId(null);

      if (!result.ok) {
        Alert.alert('Nuk u hoq', result.message);
        return;
      }

      Alert.alert('Sukses', 'Korrieri u hoq nga lista.');
      await loadCouriers(false);
    },
    [loadCouriers]
  );

  const onRemoveCourier = useCallback(
    (courier: CourierRow) => {
      if (removingId !== null || savingId !== null) return;

      const displayName = getCourierDisplayName(courier);
      Alert.alert(
        'Hiqe nga korrierët',
        `A je i sigurt që dëshiron ta heqësh ${displayName} nga korrierët?`,
        [
          { text: 'Jo', style: 'cancel' },
          {
            text: 'Po, hiqe',
            style: 'destructive',
            onPress: () => void performRemove(courier),
          },
        ]
      );
    },
    [performRemove, removingId, savingId]
  );

  const listHeader = (
    <Card style={styles.formCard}>
      <Input
        label="Email i përdoruesit"
        value={email}
        onChangeText={value => {
          setEmail(value);
          if (emailError) setEmailError(undefined);
        }}
        error={emailError}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        editable={!adding}
      />
      <Input
        label="Emri (opsional)"
        value={newName}
        onChangeText={value => {
          setNewName(value);
          if (newNameError) setNewNameError(undefined);
        }}
        error={newNameError}
        autoCapitalize="words"
        editable={!adding}
      />
      <PhoneInput
        label="Telefoni (opsional)"
        value={newPhone}
        onChangeText={value => {
          setNewPhone(value);
          if (newPhoneError) setNewPhoneError(undefined);
        }}
        error={newPhoneError}
        placeholder="044123456"
        editable={!adding}
      />
      <Button
        title="Bëje korrier"
        onPress={() => void onMakeCourier()}
        loading={adding}
        disabled={removingId !== null || savingId !== null}
        style={styles.addButton}
      />
    </Card>
  );

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]} edges={['bottom']}>
      <EkraniListaMeTastiere style={styles.container}>
        {loading ? (
          <LoadingState label="Po ngarkohen korrierët..." />
        ) : listError ? (
          <>
            {listHeader}
            <ErrorState message={listError} onRetry={() => void loadCouriers(true)} />
          </>
        ) : (
          <FlatList
            data={couriers}
            keyExtractor={item => item.id}
            contentContainerStyle={[
              styles.list,
              { paddingBottom: tabBarHeight + spacing.lg + spacing.xxl },
            ]}
            ListHeaderComponent={listHeader}
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets
            refreshing={refreshing}
            onRefresh={() => void loadCouriers(false)}
            ListEmptyComponent={
              <EmptyState
                icon="bicycle-outline"
                title="Nuk ka korrierë ende"
                description="Shto një përdorues me email që është regjistruar në aplikacion."
              />
            }
            renderItem={({ item }) => (
              <CourierCard
                key={`${item.id}:${item.full_name ?? ''}:${item.phone ?? ''}`}
                item={item}
                adding={adding}
                removingId={removingId}
                savingId={savingId}
                onSave={onSaveCourier}
                onRemove={onRemoveCourier}
              />
            )}
          />
        )}
      </EkraniListaMeTastiere>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: { flex: 1, padding: spacing.md },
  formCard: { gap: spacing.md, marginBottom: spacing.md },
  addButton: { marginTop: spacing.xxs },
  list: { paddingBottom: spacing.xl, gap: spacing.sm },
  courierCard: { gap: spacing.xxs, marginBottom: spacing.sm },
  name: { fontSize: typography.size.subtitle, fontWeight: typography.weight.bold },
  meta: { fontSize: typography.size.small },
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginTop: spacing.xxs,
  },
  phoneText: { flex: 1 },
  phoneBtn: { minHeight: 40, paddingVertical: spacing.xs },
  editSection: { gap: spacing.sm, marginTop: spacing.sm },
  saveButton: { marginTop: spacing.xxs },
  removeButton: { marginTop: spacing.sm },
});