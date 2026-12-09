import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet } from 'react-native';

import { shpjegoGabiminSupabase } from '@/auth/hyrja';
import ProductForm, { type ProductFormValues } from '@/components/ProductForm';
import { supabase } from '@/lib/supabase';

export default function AdminAddProductScreen() {
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (values: ProductFormValues) => {
    setBusy(true);
    const price = Number(values.price.replace(',', '.'));
    const { error } = await supabase.from('products').insert({
      name: values.name.trim(),
      description: values.description.trim(),
      ingredients: values.ingredients.trim() || null,
      price,
      category: values.category.trim(),
      image_url: values.imageUrl.trim() || null,
      is_available: values.isAvailable,
    });
    setBusy(false);

    if (error) {
      Alert.alert('Nuk u ruajt', shpjegoGabiminSupabase(error.message));
      return;
    }

    Alert.alert('Sukses', 'Produkti u shtua.');
    router.push('/(admin)/(panel)/products');
  };

  return (
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <ProductForm submitLabel="Ruaj produktin" busy={busy} onSubmit={handleSubmit} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 40 },
});