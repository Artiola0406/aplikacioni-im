import { useLocalSearchParams, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet } from 'react-native';

import { shpjegoGabiminSupabase } from '@/auth/hyrja';
import ProductForm, { productRowToForm, type ProductFormValues } from '@/components/ProductForm';
import { supabase } from '@/lib/supabase';
import type { ProductRow } from '@/types';

export default function AdminEditProductScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [initial, setInitial] = useState<ProductFormValues | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    async function load() {
      const { data, error } = await supabase.from('products').select('*').eq('id', id).maybeSingle();
      if (error || !data) {
        Alert.alert('Gabim', error ? shpjegoGabiminSupabase(error.message) : 'Produkti nuk u gjet.');
        router.back();
        return;
      }
      setInitial(productRowToForm(data as ProductRow));
      setLoading(false);
    }
    void load();
  }, [id]);

  const handleSubmit = async (values: ProductFormValues) => {
    setBusy(true);
    const price = Number(values.price.replace(',', '.'));
    const { error } = await supabase
      .from('products')
      .update({
        name: values.name.trim(),
        description: values.description.trim(),
        ingredients: values.ingredients.trim() || null,
        price,
        category: values.category.trim(),
        image_url: values.imageUrl.trim() || null,
        is_available: values.isAvailable,
      })
      .eq('id', id);
    setBusy(false);

    if (error) {
      Alert.alert('Nuk u ruajt', shpjegoGabiminSupabase(error.message));
      return;
    }
    Alert.alert('Sukses', 'Ndryshimet u ruajtën.');
    router.back();
  };

  const handleDelete = async () => {
    setBusy(true);
    const { error } = await supabase.from('products').delete().eq('id', id);
    setBusy(false);
    if (error) {
      Alert.alert('Nuk u fshi', shpjegoGabiminSupabase(error.message));
      return;
    }
    Alert.alert('U fshi', 'Produkti u hoq nga menuja.');
    router.replace('/(admin)/(panel)/products');
  };

  if (loading || !initial) {
    return <ActivityIndicator style={{ marginTop: 40 }} color="#EE6C3A" />;
  }

  return (
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <ProductForm
        initial={initial}
        submitLabel="Ruaj ndryshimet"
        busy={busy}
        onSubmit={handleSubmit}
        onDelete={handleDelete}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 40 },
});