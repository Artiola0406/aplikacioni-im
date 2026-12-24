import { effectivePriceCents } from '@/types/product';
import type { CartItem, Product } from '@/types';

export type NdryshimetShportes = {
  /** Emrat e produkteve me çmim të ndryshuar. */
  meCmimTeRi: string[];
  kaNdryshime: boolean;
};

/** Krahason shportën e ruajtur me produktet aktuale; produkti që mungon është i padisponueshëm. */
export function krahasoShporten(items: CartItem[], products: Product[]): NdryshimetShportes {
  const sipasId = new Map(products.map(product => [product.id, product]));
  const meCmimTeRi: string[] = [];
  let kaNdryshime = false;

  for (const item of items) {
    const aktual = sipasId.get(item.id);
    const isAvailable = aktual?.isAvailable === true;
    if (item.isAvailable !== isAvailable) kaNdryshime = true;
    if (aktual && isAvailable && effectivePriceCents(aktual) !== effectivePriceCents(item)) {
      meCmimTeRi.push(aktual.name);
      kaNdryshime = true;
    }
  }

  return { meCmimTeRi, kaNdryshime };
}
