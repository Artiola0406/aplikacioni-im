import { useFocusEffect } from 'expo-router';
import { useBottomTabBarHeight } from 'expo-router/build/layouts/Tabs';
import { useCallback, useState } from 'react';
import { Alert, FlatList, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EkraniListaMeTastiere } from '@/components/EkraniMeTastiere';
import { Button, Card, EmptyState, ErrorState, Input, LoadingState } from '@/components/ui';
import {
  listCouriers,
  setUserRole,
  type CourierRow,
} from '@/lib/couriers-admin';
import { spacing, typography, useTheme } from '@/theme';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function formatCourierName(name: string | null): string {
  const trimmed = name?.trim();
  return trimmed ? trimmed : 'Pa emër';
}

function formatOptionalText(value: string | null): string {
  const trimmed = value?.trim();
  return trimmed ? trimmed : '—';
}

export default function AdminCouriersScreen() {
  const theme = useTheme();
  const tabBarHeight = useBottomTabBarHeight();
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string | undefined>();
  const [couriers, setCouriers] = useState<CourierRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [listError, setListError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);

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

    const normalized = email.trim().toLowerCase();
    setAdding(true);
    const result = await setUserRole(normalized, 'driver');
    setAdding(false);

    if (!result.ok) {
      Alert.alert('Nuk u shtua', result.message);
      return;
    }

    setEmail('');
    Alert.alert('Sukses', 'Përdoruesi u bë korrier.');
    await loadCouriers(false);
  }, [email, loadCouriers, validateEmail]);

  const performRemove = useCallback(
    async (courier: CourierRow) => {
      const courierEmail = courier.email?.trim().toLowerCase();
      if (!courierEmail) {
        Alert.alert('Gabim', 'Ky korrier nuk ka email të ruajtur. Rifresko listën ose kontrollo migrimin në Supabase.');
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
      if (removingId !== null) return;

      const displayName = formatCourierName(courier.full_name);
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
    [performRemove, removingId]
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
      <Button
        title="Bëje korrier"
        onPress={() => void onMakeCourier()}
        loading={adding}
        disabled={removingId !== null}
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
              <Card style={styles.courierCard}>
                <Text style={[styles.name, { color: theme.text }]}>
                  {formatCourierName(item.full_name)}
                </Text>
                <Text style={[styles.meta, { color: theme.textSecondary }]}>
                  {formatOptionalText(item.email)}
                </Text>
                <Text style={[styles.meta, { color: theme.textSecondary }]}>
                  {formatOptionalText(item.phone)}
                </Text>
                <Button
                  title="Hiqe nga korrierët"
                  variant="danger"
                  onPress={() => onRemoveCourier(item)}
                  loading={removingId === item.id}
                  disabled={adding || (removingId !== null && removingId !== item.id)}
                  style={styles.removeButton}
                />
              </Card>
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
  removeButton: { marginTop: spacing.sm },
});