import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert, Platform, StyleSheet } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import EkraniMeTastiere from '@/components/EkraniMeTastiere';
import ProductForm, { productToFormValues } from '@/components/ProductForm';
import { ErrorState, LoadingState, OfflineBanner } from '@/components/ui';
import { useNetworkState } from '@/hooks/use-network-state';
import { meMbrojtje } from '@/lib/me-mbrojtje';
import {
  getAdminProductById,
  listProductCategories,
  updateProduct,
  type ProductUpsertInput,
} from '@/lib/products';
import type { ProductFormValues } from '@/components/ProductForm';
import { spacing, useTheme } from '@/theme';

export default function AdminEditProductScreen() {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const { isConnected } = useNetworkState();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [initial, setInitial] = useState<ProductFormValues | null>(null);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);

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

    void meMbrojtje(load, {
      onGabim: message => {
        if (aktiv) setLoadError(message);
      },
      onFund: () => {
        if (aktiv) setLoading(false);
      },
    });
    return () => {
      aktiv = false;
    };
  }, [id, attempt]);

  const handleSubmit = useCallback(
    async (input: ProductUpsertInput) => {
      if (!id) return;
      setBusy(true);
      await meMbrojtje(
        async () => {
          const result = await updateProduct(id, input);
          if (!result.ok) {
            Alert.alert('Nuk u ruajt', result.message);
            return;
          }
          router.replace('/(admin)/(panel)/products');
        },
        { onGabim: message => Alert.alert('Nuk u ruajt', message), onFund: () => setBusy(false) }
      );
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
        onRetry={() => setAttempt(current => current + 1)}
      />
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]} edges={['bottom']}>
      <EkraniMeTastiere
        contentContainerStyle={styles.content}
        keyboardVerticalOffset={Platform.OS === 'ios' ? insets.top + 44 : 0}
      >
        <OfflineBanner />
        <ProductForm
          categories={categories}
          initial={initial}
          submitLabel="Ruaj ndryshimet"
          busy={busy}
          submitDisabled={!isConnected}
          onSubmit={handleSubmit}
        />
      </EkraniMeTastiere>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { paddingBottom: spacing.xxl, gap: spacing.sm },
});