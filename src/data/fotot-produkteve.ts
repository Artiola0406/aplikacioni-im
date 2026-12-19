import type { ImageSourcePropType } from 'react-native';

export type MadhesiaFotoProdukti = 'thumb' | 'full';

/**
 * Hartë statike slug → require (Metro).
 * Slug-et përputhen me emrat e skedarëve në assets/images/produkte/.
 */
export const FOTOT_PRODUKTEVE: Record<string, ImageSourcePropType> = {
  'pizza-margarita': require('@/assets/images/produkte/pizza-margarita.webp'),
  'pizza-peperoni': require('@/assets/images/produkte/pizza-peperoni.webp'),
  cheeseburger: require('@/assets/images/produkte/cheeseburger.webp'),
  'cheeseburger-klasik': require('@/assets/images/produkte/cheeseburger-klasik.webp'),
  'burger-pule-krokant': require('@/assets/images/produkte/burger-pule-krokant.webp'),
  'coca-cola': require('@/assets/images/produkte/coca-cola.webp'),
  'sallate-cezar': require('@/assets/images/produkte/sallate-cezar.webp'),
  'sallate-greke': require('@/assets/images/produkte/sallate-greke.webp'),
  'limonade-shtepie': require('@/assets/images/produkte/limonade-shtepie.webp'),
  'palaqinka-nutella': require('@/assets/images/produkte/palaqinka-nutella.webp'),
  tiramisu: require('@/assets/images/produkte/tiramisu.webp'),
};

export const FOTOT_PRODUKTEVE_THUMB: Record<string, ImageSourcePropType> = {
  'pizza-margarita': require('@/assets/images/produkte/pizza-margarita-thumb.webp'),
  'pizza-peperoni': require('@/assets/images/produkte/pizza-peperoni-thumb.webp'),
  cheeseburger: require('@/assets/images/produkte/cheeseburger-thumb.webp'),
  'cheeseburger-klasik': require('@/assets/images/produkte/cheeseburger-klasik-thumb.webp'),
  'burger-pule-krokant': require('@/assets/images/produkte/burger-pule-krokant-thumb.webp'),
  'coca-cola': require('@/assets/images/produkte/coca-cola-thumb.webp'),
  'sallate-cezar': require('@/assets/images/produkte/sallate-cezar-thumb.webp'),
  'sallate-greke': require('@/assets/images/produkte/sallate-greke-thumb.webp'),
  'limonade-shtepie': require('@/assets/images/produkte/limonade-shtepie-thumb.webp'),
  'palaqinka-nutella': require('@/assets/images/produkte/palaqinka-nutella-thumb.webp'),
  tiramisu: require('@/assets/images/produkte/tiramisu-thumb.webp'),
};

/** Emra të saktë nga menuja (10 produkte) dhe seed urban_bite → slug foto. */
const EMER_SEED_NE_SLUG: Record<string, string> = {
  'pizza margherita': 'pizza-margarita',
  'pizza margarita': 'pizza-margarita',
  'pizza pepperoni': 'pizza-peperoni',
  'cheeseburger klasik': 'cheeseburger-klasik',
  'burger pule krokant': 'burger-pule-krokant',
  'sallatë cezar': 'sallate-cezar',
  'sallate cezar': 'sallate-cezar',
  'sallatë greke': 'sallate-greke',
  'sallate greke': 'sallate-greke',
  'coca-cola 0.5 l': 'coca-cola',
  'coca-cola 0.33l': 'coca-cola',
  'limonadë shtëpie': 'limonade-shtepie',
  'limonade shtepie': 'limonade-shtepie',
  tiramisu: 'tiramisu',
  'pallaçinke me nutella': 'palaqinka-nutella',
  'pallaqinke me nutella': 'palaqinka-nutella',
  'palaqinka me nutella': 'palaqinka-nutella',
  cheeseburger: 'cheeseburger',
  'classic beef burger': 'cheeseburger-klasik',
  'crispy chicken burger': 'burger-pule-krokant',
  'pizza speciale': 'pizza-peperoni',
  'pizza chicken': 'pizza-peperoni',
  'pizza vegjetariane': 'pizza-margarita',
  'chicken burger': 'burger-pule-krokant',
  'double beef burger': 'cheeseburger-klasik',
  'fanta 0.33l': 'coca-cola',
  'sprite 0.33l': 'coca-cola',
};

/**
 * Kur slug-u nga emri i produktit nuk përputhet me emrin e skedarit.
 */
const SLUG_ALIASES: Record<string, string> = {
  'pizza-margherita': 'pizza-margarita',
  'pizza-margarita': 'pizza-margarita',
  'pizza-pepperoni': 'pizza-peperoni',
  'classic-beef-burger': 'cheeseburger-klasik',
  'crispy-chicken-burger': 'burger-pule-krokant',
  'chicken-burger': 'burger-pule-krokant',
  'coca-cola-0-5-l': 'coca-cola',
  'coca-cola-0-33l': 'coca-cola',
  'palaqinka-me-nutella': 'palaqinka-nutella',
  'pallaqinke-me-nutella': 'palaqinka-nutella',
};

export function normalizoEmrinProduktit(emri: string): string {
  return emri.trim().toLocaleLowerCase('sq').replace(/\s+/g, ' ');
}

export function emriProduktitNeSlug(emri: string): string {
  return emri
    .trim()
    .toLocaleLowerCase('sq')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function zgjidhSlug(slug: string): string | null {
  if (FOTOT_PRODUKTEVE[slug]) return slug;
  const alias = SLUG_ALIASES[slug];
  if (alias && FOTOT_PRODUKTEVE[alias]) return alias;
  return null;
}

function hartaPerMadhesine(madhesia: MadhesiaFotoProdukti): Record<string, ImageSourcePropType> {
  return madhesia === 'thumb' ? FOTOT_PRODUKTEVE_THUMB : FOTOT_PRODUKTEVE;
}

/** Kthen burimin lokal nëse emri i produktit përputhet me hartën; përndryshe null. */
export function gjejFotonLokaleTeProduktit(
  emriProduktit: string,
  madhesia: MadhesiaFotoProdukti = 'full'
): ImageSourcePropType | null {
  const harta = hartaPerMadhesine(madhesia);
  const emerNorm = normalizoEmrinProduktit(emriProduktit);
  const ngaSeed = EMER_SEED_NE_SLUG[emerNorm];
  if (ngaSeed && harta[ngaSeed]) {
    return harta[ngaSeed];
  }

  const slug = emriProduktitNeSlug(emriProduktit);
  const slugZgjedhur = zgjidhSlug(slug);
  if (slugZgjedhur) {
    return harta[slugZgjedhur];
  }

  return null;
}