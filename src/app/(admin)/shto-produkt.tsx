import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import ProductForm, { emptyProductForm } from '@/components/ProductForm';
import { LoadingState, OfflineBanner } from '@/components/ui';
import { useNetworkState } from '@/hooks/use-network-state';
import {
  createProduct,
  listProductCategories,
  type ProductUpsertInput,
} from '@/lib/products';
import { spacing, useTheme } from '@/theme';

export default function AdminAddProductScreen() {
  const theme = useTheme();
  const { isConnected } = useNetworkState();
  const [busy, setBusy] = useState(false);
  const [categories, setCategories] = useState<string[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(true);

  useEffect(() => {
    let aktiv = true;
    void (async () => {
      const result = await listProductCategories();
      if (!aktiv) return;
      if (result.ok) setCategories(result.categories);
      setLoadingCategories(false);
    })();
    return () => {
      aktiv = false;
    };
  }, []);

  const handleSubmit = useCallback(async (input: ProductUpsertInput) => {
    setBusy(true);
    const result = await createProduct(input);
    setBusy(false);

    if (!result.ok) {
      Alert.alert('Nuk u ruajt', result.message);
      return;
    }

    router.replace('/(admin)/(panel)/products');
  }, []);

  if (loadingCategories) {
    return <LoadingState label="Po përgatitet forma..." />;
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]} edges={['bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 88 : 0}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <OfflineBanner />
          <ProductForm
            categories={categories}
            initial={emptyProductForm(categories[0])}
            submitLabel="Ruaj produktin"
            busy={busy}
            submitDisabled={!isConnected}
            onSubmit={handleSubmit}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  content: { padding: spacing.md, paddingBottom: spacing.xxl, gap: spacing.sm },
});