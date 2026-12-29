import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useBottomTabBarHeight } from 'expo-router/build/layouts/Tabs';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { EkraniListaMeTastiere } from '@/components/EkraniMeTastiere';
import {
  Banner,
  Button,
  Card,
  Input,
  LoadingState,
  OFFLINE_ACTION_HINT,
  OfflineBanner,
  StateView,
} from '@/components/ui';
import PhoneInput from '@/components/ui/PhoneInput';
import { useNetworkState } from '@/hooks/use-network-state';
import {
  findProfileIdByEmail,
  listCouriers,
  setUserRole,
  updateDriverProfile,
  validateDriverProfileInput,
  type CourierRow,
} from '@/lib/couriers-admin';
import { meMbrojtje } from '@/lib/me-mbrojtje';
import { validoNumrinEKosoves } from '@/lib/telefoni-kosoves';
import { radius, spacing, typography, useTheme } from '@/theme';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getCourierDisplayName(courier: CourierRow): string {
  const name = courier.full_name?.trim();
  if (name) return name;
  const email = courier.email?.trim();
  if (email) return email;
  return 'Pa emër';
}

function courierAvatarLetter(courier: CourierRow): string {
  const name = courier.full_name?.trim();
  if (name && name.length > 0) {
    return name.charAt(0).toLocaleUpperCase('sq');
  }
  const email = courier.email?.trim();
  if (email && email.length > 0) {
    return email.charAt(0).toLocaleUpperCase('sq');
  }
  return 'K';
}

type AddCourierFormProps = {
  email: string;
  onEmailChange: (value: string) => void;
  emailError?: string;
  newName: string;
  onNewNameChange: (value: string) => void;
  newNameError?: string;
  newPhone: string;
  onNewPhoneChange: (value: string) => void;
  newPhoneError?: string;
  adding: boolean;
  formDisabled: boolean;
  onSubmit: () => void;
};

function AddCourierForm({
  email,
  onEmailChange,
  emailError,
  newName,
  onNewNameChange,
  newNameError,
  newPhone,
  onNewPhoneChange,
  newPhoneError,
  adding,
  formDisabled,
  onSubmit,
}: AddCourierFormProps) {
  const theme = useTheme();

  return (
    <Card style={styles.formCard}>
      <Text style={[styles.formTitle, { color: theme.text }]}>Shto korrier të ri</Text>
      <Input
        label="Email i përdoruesit"
        value={email}
        onChangeText={onEmailChange}
        error={emailError}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        editable={!adding}
      />
      <Input
        label="Emri (opsional)"
        value={newName}
        onChangeText={onNewNameChange}
        error={newNameError}
        autoCapitalize="words"
        editable={!adding}
      />
      <PhoneInput
        label="Telefoni (opsional)"
        value={newPhone}
        onChangeText={onNewPhoneChange}
        error={newPhoneError}
        placeholder="044123456"
        editable={!adding}
      />
      <Button
        title="Bëje korrier"
        onPress={onSubmit}
        loading={adding}
        disabled={formDisabled}
        accessibilityLabel="Bëje korrier"
        style={styles.addButton}
      />
    </Card>
  );
}

type CourierCardProps = {
  item: CourierRow;
  offline: boolean;
  adding: boolean;
  removingId: string | null;
  savingId: string | null;
  onSave: (courier: CourierRow, fullName: string, phone: string) => Promise<void>;
  onRemove: (courier: CourierRow) => void;
};

function CourierCard({
  item,
  offline,
  adding,
  removingId,
  savingId,
  onSave,
  onRemove,
}: CourierCardProps) {
  const theme = useTheme();
  const [editOpen, setEditOpen] = useState(false);
  const [editName, setEditName] = useState(item.full_name?.trim() ?? '');
  const [editPhone, setEditPhone] = useState(item.phone?.trim() ?? '');
  const [nameError, setNameError] = useState<string | undefined>();
  const [phoneError, setPhoneError] = useState<string | undefined>();

  const displayName = getCourierDisplayName(item);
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

  const blocked = busyElsewhere || isSaving || isRemoving;
  // Emaili shfaqet vetëm kur emri ekziston, që të mos dalë dy herë.
  const details = [item.phone?.trim(), item.full_name?.trim() ? item.email?.trim() : null].filter(
    Boolean
  );

  const openMenu = () => {
    Alert.alert(displayName, undefined, [
      { text: 'Anulo', style: 'cancel' },
      { text: editOpen ? 'Mbyll ndryshimin' : 'Ndrysho', onPress: () => setEditOpen(open => !open) },
      { text: 'Hiqe nga korrierët', style: 'destructive', onPress: () => onRemove(item) },
    ]);
  };

  return (
    <Card style={styles.courierCard}>
      <View style={styles.courierRow}>
        <View style={[styles.avatar, { backgroundColor: theme.primarySurface }]}>
          <Text style={[styles.avatarLetter, { color: theme.primaryStrong }]}>
            {courierAvatarLetter(item)}
          </Text>
        </View>
        <View style={styles.courierMeta}>
          <Text style={[styles.courierName, { color: theme.text }]} numberOfLines={1}>
            {displayName}
          </Text>
          {details.map(line => (
            <Text
              key={line}
              style={[styles.courierMetaLine, { color: theme.textSecondary }]}
              numberOfLines={1}
            >
              {line}
            </Text>
          ))}
        </View>
        {canCall && item.phone ? (
          <Pressable
            onPress={() => void onCall(item.phone!)}
            disabled={blocked}
            accessibilityRole="button"
            accessibilityLabel={`Thirr ${displayName}`}
            style={styles.iconBtn}
          >
            <Ionicons name="call-outline" size={22} color={theme.success} />
          </Pressable>
        ) : null}
        {isRemoving ? (
          <View style={styles.iconBtn}>
            <ActivityIndicator color={theme.primaryStrong} />
          </View>
        ) : (
          <Pressable
            onPress={openMenu}
            disabled={blocked}
            accessibilityRole="button"
            accessibilityLabel={`Veprime për ${displayName}`}
            style={styles.iconBtn}
          >
            <Ionicons name="ellipsis-vertical" size={20} color={theme.textSecondary} />
          </Pressable>
        )}
      </View>

      {editOpen ? (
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
            disabled={offline || busyElsewhere || isRemoving}
            style={styles.saveButton}
          />
        </View>
      ) : null}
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
  const [formOpen, setFormOpen] = useState(false);
  const { isConnected } = useNetworkState();

  const loadCouriers = useCallback(async (showLoading: boolean) => {
    if (showLoading) setLoading(true);
    else setRefreshing(true);

    await meMbrojtje(
      async () => {
        const result = await listCouriers();
        if (!result.ok) {
          setListError(result.message);
          return;
        }
        setListError(null);
        setCouriers(result.couriers);
      },
      {
        onGabim: setListError,
        onFund: () => {
          if (showLoading) setLoading(false);
          else setRefreshing(false);
        },
      }
    );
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
    await meMbrojtje(
      async () => {
        const result = await setUserRole(normalized, 'driver');
        if (!result.ok) {
          Alert.alert('Nuk u shtua', result.message);
          return;
        }

        const hasProfileFields =
          profileValidation.payload.full_name !== null || profileValidation.payload.phone !== null;

        if (hasProfileFields) {
          const idResult = await findProfileIdByEmail(normalized);
          if (!idResult.ok) {
            Alert.alert('Sukses me paralajmërim', `Përdoruesi u bë korrier, por profili nuk u përditësua: ${idResult.message}`);
            setEmail('');
            setNewName('');
            setNewPhone('');
            await loadCouriers(false);
            return;
          }
          const updateResult = await updateDriverProfile(idResult.id, profileValidation.payload);
          if (!updateResult.ok) {
            Alert.alert('Sukses me paralajmërim', `Përdoruesi u bë korrier, por emri/telefoni nuk u ruajtën: ${updateResult.message}`);
          } else {
            Alert.alert('Sukses', 'Përdoruesi u bë korrier.');
          }
        } else {
          Alert.alert('Sukses', 'Përdoruesi u bë korrier.');
        }

        setEmail('');
        setNewName('');
        setNewPhone('');
        await loadCouriers(false);
      },
      { onGabim: message => Alert.alert('Nuk u shtua', message), onFund: () => setAdding(false) }
    );
  }, [email, loadCouriers, newName, newPhone, validateEmail]);

  const onSaveCourier = useCallback(
    async (courier: CourierRow, fullName: string, phone: string) => {
      const validated = validateDriverProfileInput(fullName, phone);
      if (!validated.ok) {
        Alert.alert('Nuk u ruajt', validated.message);
        return;
      }

      setSavingId(courier.id);
      await meMbrojtje(
        async () => {
          const result = await updateDriverProfile(courier.id, validated.payload);
          if (!result.ok) {
            Alert.alert('Nuk u ruajt', result.message);
            return;
          }
          Alert.alert('Sukses', 'Të dhënat e korrierit u përditësuan.');
          await loadCouriers(false);
        },
        { onGabim: message => Alert.alert('Nuk u ruajt', message), onFund: () => setSavingId(null) }
      );
    },
    [loadCouriers]
  );

  const performRemove = useCallback(
    async (courier: CourierRow) => {
      const courierEmail = courier.email?.trim().toLowerCase();
      if (!courierEmail) {
        Alert.alert(
          'Gabim',
          'Ky korrier nuk ka email të ruajtur. Rifresko listën dhe provo përsëri.'
        );
        return;
      }

      setRemovingId(courier.id);
      await meMbrojtje(
        async () => {
          const result = await setUserRole(courierEmail, 'customer');
          if (!result.ok) {
            Alert.alert('Nuk u hoq', result.message);
            return;
          }
          Alert.alert('Sukses', 'Korrieri u hoq nga lista.');
          await loadCouriers(false);
        },
        { onGabim: message => Alert.alert('Nuk u hoq', message), onFund: () => setRemovingId(null) }
      );
    },
    [loadCouriers]
  );

  const onRemoveCourier = useCallback(
    (courier: CourierRow) => {
      if (removingId !== null || savingId !== null) return;
      if (!isConnected) {
        Alert.alert('Pa internet', OFFLINE_ACTION_HINT);
        return;
      }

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
    [isConnected, performRemove, removingId, savingId]
  );

  const formBusy = adding || removingId !== null || savingId !== null;

  const addForm = (
    <AddCourierForm
      email={email}
      onEmailChange={value => {
        setEmail(value);
        if (emailError) setEmailError(undefined);
      }}
      emailError={emailError}
      newName={newName}
      onNewNameChange={value => {
        setNewName(value);
        if (newNameError) setNewNameError(undefined);
      }}
      newNameError={newNameError}
      newPhone={newPhone}
      onNewPhoneChange={value => {
        setNewPhone(value);
        if (newPhoneError) setNewPhoneError(undefined);
      }}
      newPhoneError={newPhoneError}
      adding={adding}
      formDisabled={formBusy || !isConnected}
      onSubmit={() => void onMakeCourier()}
    />
  );

  const listHeader = (
    <View style={styles.header}>
      <View style={styles.titleRow}>
        <Text accessibilityRole="header" style={[styles.screenTitle, { color: theme.text }]}>
          Korrierët ({couriers.length})
        </Text>
        <Button
          title={formOpen ? 'Mbyll' : 'Shto korrier'}
          icon={formOpen ? 'close' : 'add'}
          size="sm"
          variant={formOpen ? 'ghost' : 'primary'}
          onPress={() => setFormOpen(open => !open)}
        />
      </View>
      <OfflineBanner />
      {listError && couriers.length > 0 ? (
        <Banner
          variant="error"
          message={listError}
          actionLabel="Provo përsëri"
          onAction={() => void loadCouriers(false)}
        />
      ) : null}
      {formOpen ? addForm : null}
    </View>
  );

  const listEmpty = loading && couriers.length === 0 ? (
    <LoadingState label="Po ngarkohen korrierët..." />
  ) : listError ? (
    <StateView
      illustration="gabim"
      title="Korrierët nuk u ngarkuan"
      description={listError}
      action={{ label: 'Provo përsëri', onPress: () => void loadCouriers(true) }}
    />
  ) : (
    <StateView
      icon="bicycle-outline"
      title="Ende nuk ka korrierë"
      description="Shto një përdorues të regjistruar si korrier."
      action={{ label: 'Shto korrier', onPress: () => setFormOpen(true) }}
    />
  );

  const listData = loading && couriers.length === 0 ? [] : couriers;

  return (
    <View style={[styles.safe, { backgroundColor: theme.background }]}>
      <EkraniListaMeTastiere style={styles.flex}>
        <FlatList
          data={listData}
          keyExtractor={item => item.id}
          style={[styles.listFlex, { backgroundColor: theme.background }]}
          contentContainerStyle={[styles.listContent, { paddingBottom: tabBarHeight + spacing.md }]}
          ListHeaderComponent={listHeader}
          ListEmptyComponent={listEmpty}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
          refreshing={refreshing}
          onRefresh={() => void loadCouriers(false)}
          renderItem={({ item }) => (
            <CourierCard
              key={`${item.id}:${item.full_name ?? ''}:${item.phone ?? ''}`}
              item={item}
              offline={!isConnected}
              adding={adding}
              removingId={removingId}
              savingId={savingId}
              onSave={onSaveCourier}
              onRemove={onRemoveCourier}
            />
          )}
        />
      </EkraniListaMeTastiere>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  listFlex: { flex: 1 },
  listContent: { paddingHorizontal: spacing.md, gap: spacing.sm, flexGrow: 1 },
  header: { gap: spacing.sm, paddingTop: spacing.sm },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  screenTitle: { flexShrink: 1, fontSize: typography.size.title, fontWeight: typography.weight.extraBold },
  formCard: { gap: spacing.md },
  formTitle: {
    fontSize: typography.size.subtitle,
    fontWeight: typography.weight.bold,
  },
  addButton: { marginTop: spacing.xxs },
  courierCard: { gap: spacing.sm },
  courierRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: radius.round,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLetter: { fontSize: typography.size.subtitle, fontWeight: typography.weight.bold },
  courierMeta: { flex: 1, gap: spacing.xxs },
  courierName: { fontSize: typography.size.body, fontWeight: typography.weight.bold },
  courierMetaLine: { fontSize: typography.size.small },
  iconBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  editSection: { gap: spacing.sm, marginTop: spacing.xs },
  saveButton: { marginTop: spacing.xxs },
});