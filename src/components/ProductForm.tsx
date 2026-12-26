import { Ionicons } from '@expo/vector-icons';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';

import { useKeyboardScroll } from '@/components/EkraniMeTastiere';
import FotoProdukti from '@/components/FotoProdukti';
import { Button, Input, OFFLINE_ACTION_HINT } from '@/components/ui';
import { RESTAURANT_CONFIG } from '@/config/restaurant';
import {
  centsToEuroInput,
  isValidImageUrl,
  parseEuroToCents,
  type ProductUpsertInput,
} from '@/lib/products';
import type { Product } from '@/types';
import { radius, spacing, typography, useTheme } from '@/theme';
import { useReduceMotion } from '@/hooks/useReduceMotion';

export const NEW_CATEGORY_OPTION = 'Kategori e re';

export type ProductFormValues = {
  name: string;
  description: string;
  ingredients: string;
  priceEuro: string;
  categorySelection: string;
  newCategory: string;
  imageUrl: string;
  isAvailable: boolean;
  isOffer: boolean;
  offerPriceEuro: string;
};

type FieldKey = keyof ProductFormValues;

type Props = {
  categories: string[];
  initial?: Partial<ProductFormValues>;
  submitLabel: string;
  busy?: boolean;
  /** Kur true, ruajtja është e çaktivizuar (p.sh. pa internet). */
  submitDisabled?: boolean;
  onSubmit: (input: ProductUpsertInput) => Promise<void>;
};

export function emptyProductForm(defaultCategory?: string): ProductFormValues {
  return {
    name: '',
    description: '',
    ingredients: '',
    priceEuro: '',
    categorySelection: defaultCategory ?? NEW_CATEGORY_OPTION,
    newCategory: '',
    imageUrl: '',
    isAvailable: true,
    isOffer: false,
    offerPriceEuro: '',
  };
}

export function productToFormValues(product: Product, categories: string[]): ProductFormValues {
  const inList = categories.includes(product.category);
  return {
    name: product.name,
    description: product.description,
    ingredients: product.ingredients,
    priceEuro: centsToEuroInput(product.priceCents),
    categorySelection: inList ? product.category : NEW_CATEGORY_OPTION,
    newCategory: inList ? '' : product.category,
    imageUrl:
      product.imageUrl?.trim() &&
      product.imageUrl.trim() !== RESTAURANT_CONFIG.productImagePlaceholder.trim()
        ? product.imageUrl.trim()
        : '',
    isAvailable: product.isAvailable,
    isOffer: product.isOffer,
    offerPriceEuro:
      product.offerPriceCents !== null ? centsToEuroInput(product.offerPriceCents) : '',
  };
}

function resolveCategory(values: ProductFormValues): string {
  if (values.categorySelection === NEW_CATEGORY_OPTION) {
    return values.newCategory.trim();
  }
  return values.categorySelection.trim();
}

export function validateProductForm(values: ProductFormValues): Partial<Record<FieldKey, string>> {
  const errors: Partial<Record<FieldKey, string>> = {};

  if (!values.name.trim()) {
    errors.name = 'Emri është i detyrueshëm.';
  } else if (values.name.trim().length > 120) {
    errors.name = 'Emri nuk mund të kalojë 120 shkronja.';
  }

  if (!values.description.trim()) {
    errors.description = 'Përshkrimi është i detyrueshëm.';
  }

  if (!values.ingredients.trim()) {
    errors.ingredients = 'Përbërësit janë të detyrueshëm.';
  }

  const priceCents = parseEuroToCents(values.priceEuro);
  if (priceCents === null) {
    errors.priceEuro = 'Çmimi duhet të jetë një numër më i madh se zero.';
  }

  const category = resolveCategory(values);
  if (!category) {
    if (values.categorySelection === NEW_CATEGORY_OPTION) {
      errors.newCategory = 'Shkruaj emrin e kategorisë së re.';
    } else {
      errors.categorySelection = 'Zgjidh një kategori.';
    }
  }

  if (!isValidImageUrl(values.imageUrl)) {
    errors.imageUrl = 'Lidhja e fotos duhet të fillojë me http:// ose https://.';
  }

  if (values.isOffer) {
    const offerCents = parseEuroToCents(values.offerPriceEuro);
    if (offerCents === null) {
      errors.offerPriceEuro = 'Çmimi me ofertë duhet të jetë më i madh se zero.';
    } else if (priceCents !== null && offerCents >= priceCents) {
      errors.offerPriceEuro = 'Çmimi me ofertë duhet të jetë më i vogël se çmimi i rregullt.';
    }
  }

  return errors;
}

export function formValuesToUpsertInput(values: ProductFormValues): ProductUpsertInput | null {
  const errors = validateProductForm(values);
  if (Object.keys(errors).length > 0) return null;

  const priceCents = parseEuroToCents(values.priceEuro);
  if (priceCents === null) return null;

  let offerPriceCents: number | null = null;
  if (values.isOffer) {
    offerPriceCents = parseEuroToCents(values.offerPriceEuro);
  }

  return {
    name: values.name.trim(),
    description: values.description.trim(),
    ingredients: values.ingredients.trim(),
    priceCents,
    category: resolveCategory(values),
    imageUrl: values.imageUrl.trim() || null,
    isAvailable: values.isAvailable,
    isOffer: values.isOffer,
    offerPriceCents,
  };
}

export default function ProductForm({
  categories,
  initial,
  submitLabel,
  busy = false,
  submitDisabled = false,
  onSubmit,
}: Props) {
  const theme = useTheme();
  const reduceMotion = useReduceMotion();
  const [values, setValues] = useState<ProductFormValues>({
    ...emptyProductForm(categories[0]),
    ...initial,
  });
  const [errors, setErrors] = useState<Partial<Record<FieldKey, string>>>({});
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const keyboardScroll = useKeyboardScroll();
  const wasOfferRef = useRef(values.isOffer);

  useEffect(() => {
    if (!values.isOffer) {
      wasOfferRef.current = false;
      return;
    }
    if (wasOfferRef.current) return;
    wasOfferRef.current = true;
    const timer = setTimeout(() => {
      keyboardScroll?.scrollToEnd({ animated: true });
    }, 100);
    return () => clearTimeout(timer);
  }, [values.isOffer, keyboardScroll]);

  const scrollOfferFieldIntoView = () => {
    keyboardScroll?.scrollToEnd({ animated: true });
  };

  const categoryOptions = useMemo(
    () => [...categories, NEW_CATEGORY_OPTION],
    [categories]
  );

  const handleSave = async () => {
    if (submitDisabled) return;
    const nextErrors = validateProductForm(values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const payload = formValuesToUpsertInput(values);
    if (!payload) return;
    await onSubmit(payload);
  };

  return (
    <View style={styles.wrap}>
      <Input
        label="Emri *"
        value={values.name}
        onChangeText={name => setValues(v => ({ ...v, name }))}
        placeholder="Emri i produktit"
        error={errors.name}
        returnKeyType="done"
        blurOnSubmit
      />

      <Input
        label="Përshkrimi *"
        value={values.description}
        onChangeText={description => setValues(v => ({ ...v, description }))}
        placeholder="Përshkrimi"
        multiline
        error={errors.description}
        containerStyle={styles.fieldGap}
      />

      <Input
        label="Përbërësit *"
        value={values.ingredients}
        onChangeText={ingredients => setValues(v => ({ ...v, ingredients }))}
        placeholder="p.sh. domate, djathë, bajame"
        multiline
        error={errors.ingredients}
        containerStyle={styles.fieldGap}
      />

      <Input
        label="Çmimi (€) *"
        value={values.priceEuro}
        onChangeText={priceEuro => setValues(v => ({ ...v, priceEuro }))}
        keyboardType="decimal-pad"
        placeholder="5.00"
        error={errors.priceEuro}
        containerStyle={styles.fieldGap}
        returnKeyType="done"
        blurOnSubmit
      />

      <Text style={[styles.label, { color: theme.text }]}>Kategoria *</Text>
      <Pressable
        onPress={() => setCategoryModalOpen(true)}
        accessibilityRole="button"
        accessibilityLabel="Zgjidh kategorinë"
        style={[styles.select, { borderColor: theme.border, backgroundColor: theme.surface }]}
      >
        <Text style={{ color: theme.text }}>
          {values.categorySelection === NEW_CATEGORY_OPTION
            ? NEW_CATEGORY_OPTION
            : values.categorySelection}
        </Text>
        <Ionicons name="chevron-down" size={20} color={theme.textSecondary} />
      </Pressable>
      {errors.categorySelection ? (
        <Text style={[styles.errorText, { color: theme.error }]}>{errors.categorySelection}</Text>
      ) : null}

      {values.categorySelection === NEW_CATEGORY_OPTION ? (
        <Input
          label="Emri i kategorisë së re *"
          value={values.newCategory}
          onChangeText={newCategory => setValues(v => ({ ...v, newCategory }))}
          placeholder="p.sh. Pizza"
          error={errors.newCategory}
          containerStyle={styles.fieldGap}
        />
      ) : null}

      <Input
        label="Lidhja e fotos (opsionale)"
        value={values.imageUrl}
        onChangeText={imageUrl => setValues(v => ({ ...v, imageUrl }))}
        placeholder="https://..."
        autoCapitalize="none"
        error={errors.imageUrl}
        containerStyle={styles.fieldGap}
        returnKeyType="done"
        blurOnSubmit
        autoCorrect={false}
      />

      <FotoProdukti
        variant="karte"
        emriProduktit={values.name.trim() || 'Produkt'}
        imageUrl={values.imageUrl.trim() || null}
        style={styles.preview}
        iconSize={40}
      />

      <View style={styles.switchRow}>
        <Text style={[styles.switchLabel, { color: theme.text }]}>I disponueshëm</Text>
        <Switch
          value={values.isAvailable}
          onValueChange={isAvailable => setValues(v => ({ ...v, isAvailable }))}
          trackColor={{ false: theme.border, true: theme.success }}
          thumbColor={theme.onPrimary}
          accessibilityLabel="I disponueshëm"
        />
      </View>

      <View style={styles.switchRow}>
        <Text style={[styles.switchLabel, { color: theme.text }]}>Ofertë</Text>
        <Switch
          value={values.isOffer}
          onValueChange={isOffer =>
            setValues(v => ({ ...v, isOffer, offerPriceEuro: isOffer ? v.offerPriceEuro : '' }))
          }
          trackColor={{ false: theme.border, true: theme.success }}
          thumbColor={theme.onPrimary}
          accessibilityLabel="Ofertë"
        />
      </View>

      {values.isOffer ? (
        <Input
          label="Çmimi me ofertë (€) *"
          value={values.offerPriceEuro}
          onChangeText={offerPriceEuro => setValues(v => ({ ...v, offerPriceEuro }))}
          keyboardType="decimal-pad"
          placeholder="4.00"
          error={errors.offerPriceEuro}
          containerStyle={styles.fieldGap}
          onFocus={scrollOfferFieldIntoView}
          returnKeyType="done"
          blurOnSubmit
        />
      ) : null}

      <Button
        title={submitDisabled ? 'Pa internet' : busy ? 'Duke ruajtur…' : submitLabel}
        onPress={() => void handleSave()}
        disabled={busy || submitDisabled}
        loading={busy}
        accessibilityHint={submitDisabled ? OFFLINE_ACTION_HINT : undefined}
        style={styles.submit}
      />

      <Modal visible={categoryModalOpen} transparent animationType={reduceMotion ? 'none' : 'fade'} onRequestClose={() => setCategoryModalOpen(false)}>
        <View style={styles.modalRoot}>
          <Pressable
            style={[styles.modalScrim, { backgroundColor: theme.text }]}
            onPress={() => setCategoryModalOpen(false)}
            accessibilityRole="button"
            accessibilityLabel="Mbyll"
          />
          <View style={[styles.modalSheet, { backgroundColor: theme.surface }]}>
          <Text style={[styles.modalTitle, { color: theme.text }]}>Zgjidh kategorinë</Text>
          <ScrollView style={styles.modalList}>
            {categoryOptions.map(option => (
              <Pressable
                key={option}
                accessibilityRole="button"
                accessibilityState={{ selected: option === values.categorySelection }}
                onPress={() => {
                  setValues(v => ({ ...v, categorySelection: option }));
                  setCategoryModalOpen(false);
                }}
                style={[styles.modalItem, { borderBottomColor: theme.border }]}
              >
                <Text style={{ color: theme.text, fontWeight: typography.weight.semibold }}>{option}</Text>
              </Pressable>
            ))}
          </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs },
  fieldGap: { marginTop: spacing.sm },
  label: {
    fontSize: typography.size.small,
    fontWeight: typography.weight.semibold,
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
  },
  select: {
    borderWidth: 1,
    borderRadius: radius.medium,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  errorText: { fontSize: typography.size.caption, marginTop: spacing.xs },
  preview: { marginTop: spacing.sm },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.md,
  },
  switchLabel: { fontSize: typography.size.body, fontWeight: typography.weight.semibold },
  submit: { marginTop: spacing.lg },
  modalRoot: { flex: 1, justifyContent: 'flex-end' },
  modalScrim: { ...StyleSheet.absoluteFill, opacity: 0.45 },
  modalSheet: {
    marginTop: 'auto',
    maxHeight: '55%',
    borderTopLeftRadius: radius.large,
    borderTopRightRadius: radius.large,
    padding: spacing.md,
  },
  modalTitle: {
    fontSize: typography.size.subtitle,
    fontWeight: typography.weight.bold,
    marginBottom: spacing.sm,
  },
  modalList: { maxHeight: 320 },
  modalItem: {
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    minHeight: 44,
    justifyContent: 'center',
  },
});