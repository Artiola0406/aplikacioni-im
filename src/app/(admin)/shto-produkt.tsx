import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet } from 'react-native';

import ProductForm, { emptyProductForm } from '@/components/ProductForm';
import { LoadingState } from '@/components/ui';
import {
  createProduct,
  listProductCategories,
  type ProductUpsertInput,
} from '@/lib/products';
import { spacing, useTheme } from '@/theme';

export default function AdminAddProductScreen() {
  const theme = useTheme();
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
    <ScrollView
      contentContainerStyle={[styles.content, { backgroundColor: theme.background }]}
      keyboardShouldPersistTaps="handled"
    >
      <ProductForm
        categories={categories}
        initial={emptyProductForm(categories[0])}
        submitLabel="Ruaj produktin"
        busy={busy}
        onSubmit={handleSubmit}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.md, paddingBottom: spacing.xxl },
});