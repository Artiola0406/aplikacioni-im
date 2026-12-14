import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet } from 'react-native';

import ProductForm, { productToFormValues } from '@/components/ProductForm';
import { ErrorState, LoadingState } from '@/components/ui';
import {
  getAdminProductById,
  listProductCategories,
  updateProduct,
  type ProductUpsertInput,
} from '@/lib/products';
import type { ProductFormValues } from '@/components/ProductForm';
import { spacing, useTheme } from '@/theme';

export default function AdminEditProductScreen() {
  const theme = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [initial, setInitial] = useState<ProductFormValues | null>(null);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let aktiv = true;

    async function load() {
      if (!id) {
        setLoadError('Produkti nuk u gjet.');
        setLoading(false);
        return;
      }

      setLoading(true);
      setLoadError(null);

      const [productResult, categoriesResult] = await Promise.all([
        getAdminProductById(id),
        listProductCategories(),
      ]);

      if (!aktiv) return;

      const cats = categoriesResult.ok ? categoriesResult.categories : [];
      setCategories(cats);

      if (!productResult.ok) {
        setLoadError(productResult.message);
        setInitial(null);
      } else {
        setInitial(productToFormValues(productResult.item, cats));
      }

      setLoading(false);
    }

    void load();
    return () => {
      aktiv = false;
    };
  }, [id]);

  const handleSubmit = useCallback(
    async (input: ProductUpsertInput) => {
      if (!id) return;
      setBusy(true);
      const result = await updateProduct(id, input);
      setBusy(false);

      if (!result.ok) {
        Alert.alert('Nuk u ruajt', result.message);
        return;
      }

      router.replace('/(admin)/(panel)/products');
    },
    [id]
  );

  if (loading) {
    return <LoadingState label="Po ngarkohet produkti..." />;
  }

  if (loadError || !initial) {
    return (
      <ErrorState
        message={loadError ?? 'Produkti nuk u gjet.'}
        onRetry={() => router.replace('/(admin)/(panel)/products')}
      />
    );
  }

  return (
    <ScrollView
      contentContainerStyle={[styles.content, { backgroundColor: theme.background }]}
      keyboardShouldPersistTaps="handled"
    >
      <ProductForm
        categories={categories}
        initial={initial}
        submitLabel="Ruaj ndryshimet"
        busy={busy}
        onSubmit={handleSubmit}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.md, paddingBottom: spacing.xxl },
});