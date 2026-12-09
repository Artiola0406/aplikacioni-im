import { useState } from 'react';
import {
  Alert,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';

import { isValidImageUrl } from '@/constants/product-images';
import { PRODUCT_CATEGORIES } from '@/data/restaurant-config';
import type { ProductRow } from '@/types';

export type ProductFormValues = {
  name: string;
  description: string;
  ingredients: string;
  price: string;
  category: string;
  imageUrl: string;
  isAvailable: boolean;
};

type Props = {
  initial?: Partial<ProductFormValues>;
  submitLabel: string;
  busy?: boolean;
  onSubmit: (values: ProductFormValues) => Promise<void>;
  onDelete?: () => Promise<void>;
};

export function emptyProductForm(): ProductFormValues {
  return {
    name: '',
    description: '',
    ingredients: '',
    price: '',
    category: PRODUCT_CATEGORIES[0],
    imageUrl: '',
    isAvailable: true,
  };
}

export function productRowToForm(row: ProductRow): ProductFormValues {
  return {
    name: row.name,
    description: row.description ?? '',
    ingredients: row.ingredients ?? '',
    price: String(Number(row.price)),
    category: row.category ?? PRODUCT_CATEGORIES[0],
    imageUrl: row.image_url ?? '',
    isAvailable: row.is_available,
  };
}

export default function ProductForm({ initial, submitLabel, busy, onSubmit, onDelete }: Props) {
  const [values, setValues] = useState<ProductFormValues>({ ...emptyProductForm(), ...initial });

  const validate = (): boolean => {
    if (!values.name.trim()) {
      Alert.alert('Gabim', 'Emri është i detyrueshëm.');
      return false;
    }
    const price = Number(values.price.replace(',', '.'));
    if (!Number.isFinite(price) || price <= 0) {
      Alert.alert('Gabim', 'Çmimi duhet të jetë më i madh se zero.');
      return false;
    }
    if (!values.category.trim()) {
      Alert.alert('Gabim', 'Kategoria është e detyrueshme.');
      return false;
    }
    if (!values.description.trim()) {
      Alert.alert('Gabim', 'Përshkrimi është i detyrueshëm.');
      return false;
    }
    if (!isValidImageUrl(values.imageUrl)) {
      Alert.alert('Gabim', 'URL e imazhit nuk është e vlefshme.');
      return false;
    }
    return true;
  };

  const handleSave = async () => {
    if (!validate()) return;
    await onSubmit(values);
  };

  const handleDelete = () => {
    if (!onDelete) return;
    Alert.alert('Fshi produktin', 'Je i sigurt që dëshiron ta fshish këtë produkt?', [
      { text: 'Anulo', style: 'cancel' },
      {
        text: 'Fshi',
        style: 'destructive',
        onPress: () => {
          void onDelete();
        },
      },
    ]);
  };

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>Emri *</Text>
      <TextInput
        value={values.name}
        onChangeText={name => setValues(v => ({ ...v, name }))}
        style={styles.input}
        placeholder="Emri i produktit"
      />

      <Text style={styles.label}>Përshkrimi *</Text>
      <TextInput
        value={values.description}
        onChangeText={description => setValues(v => ({ ...v, description }))}
        style={[styles.input, styles.multiline]}
        multiline
        placeholder="Përshkrimi"
      />

      <Text style={styles.label}>Përbërësit</Text>
      <TextInput
        value={values.ingredients}
        onChangeText={ingredients => setValues(v => ({ ...v, ingredients }))}
        style={[styles.input, styles.multiline]}
        multiline
        placeholder="Përbërësit"
      />

      <Text style={styles.label}>Çmimi (€) *</Text>
      <TextInput
        value={values.price}
        onChangeText={price => setValues(v => ({ ...v, price }))}
        keyboardType="decimal-pad"
        style={styles.input}
        placeholder="4.50"
      />

      <Text style={styles.label}>Kategoria *</Text>
      <TextInput
        value={values.category}
        onChangeText={category => setValues(v => ({ ...v, category }))}
        style={styles.input}
        placeholder="PIZZA"
      />

      <Text style={styles.label}>URL e imazhit (opsionale)</Text>
      <TextInput
        value={values.imageUrl}
        onChangeText={imageUrl => setValues(v => ({ ...v, imageUrl }))}
        style={styles.input}
        placeholder="https://..."
        autoCapitalize="none"
      />

      <View style={styles.switchRow}>
        <Text style={styles.labelInline}>I disponueshëm</Text>
        <Switch value={values.isAvailable} onValueChange={isAvailable => setValues(v => ({ ...v, isAvailable }))} />
      </View>

      <Pressable
        style={[styles.button, busy && styles.buttonDisabled]}
        disabled={busy}
        onPress={() => void handleSave()}
      >
        <Text style={styles.buttonText}>{busy ? 'Duke ruajtur...' : submitLabel}</Text>
      </Pressable>

      {onDelete ? (
        <Pressable style={styles.deleteButton} disabled={busy} onPress={handleDelete}>
          <Text style={styles.deleteText}>Fshi produktin</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 4 },
  label: { marginTop: 10, marginBottom: 4, color: '#334155', fontWeight: '600' },
  labelInline: { color: '#111827', fontWeight: '700' },
  input: { backgroundColor: '#f1f5f9', borderRadius: 10, padding: 12, fontSize: 16, color: '#0f172a' },
  multiline: { minHeight: 80, textAlignVertical: 'top' },
  switchRow: { marginTop: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  button: { marginTop: 20, backgroundColor: '#111827', padding: 14, borderRadius: 12, alignItems: 'center' },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: '#fff', fontWeight: '800' },
  deleteButton: { marginTop: 12, padding: 12, alignItems: 'center' },
  deleteText: { color: '#dc2626', fontWeight: '800' },
});