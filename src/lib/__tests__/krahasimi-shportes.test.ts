import { krahasoShporten } from '@/lib/krahasimi-shportes';
import type { CartItem, Product } from '@/types';

function artikullShporte(
  id: string,
  name: string,
  opts: Partial<Product> = {}
): CartItem {
  return {
    id,
    name,
    description: '',
    ingredients: '',
    priceCents: opts.priceCents ?? 500,
    category: 'Test',
    imageUrl: '',
    isAvailable: opts.isAvailable ?? true,
    isOffer: opts.isOffer ?? false,
    offerPriceCents: opts.offerPriceCents ?? null,
    quantity: 1,
    restaurantId: 'r1',
  };
}

function produktServer(id: string, name: string, opts: Partial<Product> = {}): Product {
  return {
    id,
    name,
    description: '',
    ingredients: '',
    priceCents: opts.priceCents ?? 500,
    category: 'Test',
    imageUrl: '',
    isAvailable: opts.isAvailable ?? true,
    isOffer: opts.isOffer ?? false,
    offerPriceCents: opts.offerPriceCents ?? null,
  };
}

describe('krahasoShporten', () => {
  test('i njëjti çmim: pa ndryshime', () => {
    const item = artikullShporte('a', 'A');
    const rez = krahasoShporten([item], [produktServer('a', 'A')]);
    expect(rez.meCmimTeRi).toEqual([]);
    expect(rez.kaNdryshime).toBe(false);
  });

  test('çmimi ndryshon: emri në listë', () => {
    const item = artikullShporte('a', 'A', { priceCents: 500 });
    const rez = krahasoShporten([item], [produktServer('a', 'A', { priceCents: 600 })]);
    expect(rez.meCmimTeRi).toEqual(['A']);
    expect(rez.kaNdryshime).toBe(true);
  });

  test('produkti hyn në ofertë', () => {
    const item = artikullShporte('a', 'Burger', { priceCents: 500, isOffer: false });
    const rez = krahasoShporten([item], [
      produktServer('a', 'Burger', {
        priceCents: 500,
        isOffer: true,
        offerPriceCents: 400,
      }),
    ]);
    expect(rez.meCmimTeRi).toEqual(['Burger']);
    expect(rez.kaNdryshime).toBe(true);
  });

  test('produkti mungon nga serveri', () => {
    const item = artikullShporte('a', 'A');
    const rez = krahasoShporten([item], []);
    expect(rez.meCmimTeRi).toEqual([]);
    expect(rez.kaNdryshime).toBe(true);
  });

  test('padisponueshmëria e vazhdueshme: pa ndryshime', () => {
    const item = artikullShporte('a', 'A', { isAvailable: false });
    const rez = krahasoShporten([item], []);
    expect(rez.kaNdryshime).toBe(false);
  });
});