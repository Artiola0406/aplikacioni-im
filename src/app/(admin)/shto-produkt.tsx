import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert, Platform, StyleSheet } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import EkraniMeTastiere from '@/components/EkraniMeTastiere';
import ProductForm, { emptyProductForm } from '@/components/ProductForm';
import { LoadingState, OfflineBanner } from '@/components/ui';
import { useNetworkState } from '@/hooks/use-network-state';
import { meMbrojtje } from '@/lib/me-mbrojtje';
import {
  createProduct,
  listProductCategories,
  type ProductUpsertInput,
} from '@/lib/products';
import { spacing, useTheme } from '@/theme';

export default function AdminAddProductScreen() {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const { isConnected } = useNetworkState();
  const [busy, setBusy] = useState(false);
  const [categories, setCategories] = useState<string[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(true);

  useEffect(() => {
    let aktiv = true;
    // Pa kategoritë, forma hapet me «Kategori e re».
    void meMbrojtje(
      async () => {
        const result = await listProductCategories();
        if (aktiv && result.ok) setCategories(result.categories);
      },
      {
        onGabim: () => undefined,
        onFund: () => {
          if (aktiv) setLoadingCategories(false);
        },
      }
    );
    return () => {
      aktiv = false;
    };
  }, []);

  const handleSubmit = useCallback(async (input: ProductUpsertInput) => {
    setBusy(true);
    await meMbrojtje(
      async () => {
        const result = await createProduct(input);
        if (!result.ok) {
          Alert.alert('Nuk u ruajt', result.message);
          return;
        }
        router.replace('/(admin)/(panel)/products');
      },
      { onGabim: message => Alert.alert('Nuk u ruajt', message), onFund: () => setBusy(false) }
    );
  }, []);

  if (loadingCategories) {
    return <LoadingState label="Po përgatitet forma..." />;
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
          initial={emptyProductForm(categories[0])}
          submitLabel="Ruaj produktin"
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