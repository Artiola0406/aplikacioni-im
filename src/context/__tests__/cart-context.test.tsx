import AsyncStorage from '@react-native-async-storage/async-storage';
import { act } from 'react';
import { createRoot, type Root } from 'test-renderer';

import { CartProvider, MAX_ITEM_QUANTITY, useCart } from '@/context/cart-context';
import type { CartItem, Product } from '@/types';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock')
);
jest.mock('@/auth/sesioni', () => ({ useSesioni: () => ({ user: null }) }));

const CELESI = '@aplikacioni-im/cart-v2';
const CELESI_I_VJETER = '@aplikacioni-im/cart-v1';

let shporta: ReturnType<typeof useCart>;
let root: Root | null = null;

function Vezhguesi({ kap }: { kap: (vlera: ReturnType<typeof useCart>) => void }) {
  kap(useCart());
  return null;
}

async function hapShporten() {
  const iRi = createRoot();
  root = iRi;
  await act(async () => {
    iRi.render(
      <CartProvider>
        <Vezhguesi
          kap={vlera => {
            shporta = vlera;
          }}
        />
      </CartProvider>
    );
  });
  // Ngarkimi i shportës nis me setTimeout(0).
  await act(async () => {
    await new Promise(resolve => setTimeout(resolve, 0));
  });
}

async function mbyllShporten() {
  const iVjeter = root;
  root = null;
  if (iVjeter) await act(async () => iVjeter.unmount());
}

function produkt(id: string, opts: Partial<Product> = {}): Product {
  return {
    id,
    name: id,
    description: '',
    ingredients: '',
    priceCents: 500,
    category: 'Test',
    imageUrl: '',
    isAvailable: true,
    isOffer: false,
    offerPriceCents: null,
    ...opts,
  };
}

function artikullIRuajtur(id: string, quantity = 1): CartItem {
  return { ...produkt(id), quantity, restaurantId: 'r1' };
}

async function shto(item: Product, here = 1) {
  await act(async () => {
    for (let i = 0; i < here; i += 1) shporta.addItem(item, 'r1');
  });
}

async function ndryshoSasine(id: string, delta: number) {
  await act(async () => shporta.updateQuantity(id, delta));
}

async function vendosShenimin(id: string, shenimi: string) {
  await act(async () => shporta.setItemNote(id, shenimi));
}

async function lexoRuajtjen() {
  return JSON.parse((await AsyncStorage.getItem(CELESI)) ?? 'null');
}

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.clearAllMocks();
});

afterEach(mbyllShporten);

describe('kufiri i sasisë', () => {
  test('kufiri është 20', () => {
    expect(MAX_ITEM_QUANTITY).toBe(20);
  });

  test('25 shtime të të njëjtit produkt ndalen te 20', async () => {
    await hapShporten();
    await shto(produkt('a'), 25);
    expect(shporta.items).toHaveLength(1);
    expect(shporta.items[0].quantity).toBe(20);
    expect(shporta.itemCount).toBe(20);
  });

  test('rritja e sasisë nuk e kalon 20', async () => {
    await hapShporten();
    await shto(produkt('a'));
    await ndryshoSasine('a', 18);
    expect(shporta.items[0].quantity).toBe(19);
    await ndryshoSasine('a', 1);
    await ndryshoSasine('a', 1);
    expect(shporta.items[0].quantity).toBe(20);
    await ndryshoSasine('a', 100);
    expect(shporta.items[0].quantity).toBe(20);
  });

  test('kufiri vlen për secilin artikull veç', async () => {
    await hapShporten();
    await shto(produkt('a'), 25);
    await shto(produkt('b'), 2);
    expect(shporta.itemCount).toBe(22);
  });

  test('sasia zero e heq artikullin dhe restorantin', async () => {
    await hapShporten();
    await shto(produkt('a'), 2);
    await ndryshoSasine('a', -5);
    expect(shporta.items).toEqual([]);
    expect(shporta.restaurantId).toBeNull();
  });

  test('sasia e ruajtur mbi 20 ulet te 20', async () => {
    await AsyncStorage.setItem(
      CELESI,
      JSON.stringify({ items: [artikullIRuajtur('a', 99)], restaurantId: 'r1' })
    );
    await hapShporten();
    expect(shporta.items[0].quantity).toBe(20);
  });
});

describe('shënimi i artikullit', () => {
  test('vendoset vetëm te artikulli i zgjedhur', async () => {
    await hapShporten();
    await shto(produkt('a'));
    await shto(produkt('b'));
    await vendosShenimin('a', 'pa qepë');
    expect(shporta.items.map(item => item.note)).toEqual(['pa qepë', undefined]);
  });

  test('mbetet kur produkti shtohet përsëri', async () => {
    await hapShporten();
    await shto(produkt('a'));
    await vendosShenimin('a', 'pa qepë');
    await shto(produkt('a'));
    expect(shporta.items[0].quantity).toBe(2);
    expect(shporta.items[0].note).toBe('pa qepë');
  });

  test('mbetet pas ndryshimit të sasisë dhe përditësimit të produkteve', async () => {
    await hapShporten();
    await shto(produkt('a'));
    await vendosShenimin('a', 'pa qepë');
    await ndryshoSasine('a', 2);
    await act(async () => shporta.syncProducts([produkt('a', { priceCents: 600 })]));
    expect(shporta.items[0].quantity).toBe(3);
    expect(shporta.items[0].note).toBe('pa qepë');
  });

  test('ruhet dhe kthehet kur aplikacioni hapet përsëri', async () => {
    await hapShporten();
    await shto(produkt('a'));
    await vendosShenimin('a', 'pa qepë');
    await mbyllShporten();
    await hapShporten();
    expect(shporta.items[0].note).toBe('pa qepë');
  });

  test('teksti bosh e fshin shënimin', async () => {
    await hapShporten();
    await shto(produkt('a'));
    await vendosShenimin('a', 'pa qepë');
    await vendosShenimin('a', '');
    expect(shporta.items[0].note).toBe('');
  });
});

describe('çmimet', () => {
  test('nëntotali shumëzon çmimin me sasinë', async () => {
    await hapShporten();
    await shto(produkt('a', { priceCents: 350 }), 3);
    await shto(produkt('b', { priceCents: 120 }), 2);
    expect(shporta.subtotalCents).toBe(1290);
    expect(shporta.totalCents).toBe(1290);
  });

  test('në ofertë llogaritet çmimi i ofertës', async () => {
    await hapShporten();
    await shto(produkt('a', { priceCents: 500, isOffer: true, offerPriceCents: 400 }), 2);
    expect(shporta.subtotalCents).toBe(800);
  });

  test('pa ofertë aktive çmimi i ofertës injorohet', async () => {
    await hapShporten();
    await shto(produkt('a', { priceCents: 500, isOffer: false, offerPriceCents: 400 }));
    expect(shporta.subtotalCents).toBe(500);
  });

  test('përditësimi i produkteve e ndryshon nëntotalin', async () => {
    await hapShporten();
    await shto(produkt('a', { priceCents: 500 }), 2);
    await act(async () => shporta.syncProducts([produkt('a', { priceCents: 600 })]));
    expect(shporta.subtotalCents).toBe(1200);
  });

  test('shtimi i sërishëm merr çmimin e ri', async () => {
    await hapShporten();
    await shto(produkt('a', { priceCents: 500 }));
    await shto(produkt('a', { priceCents: 600 }));
    expect(shporta.subtotalCents).toBe(1200);
  });

  test('produkti që mungon te serveri shënohet i padisponueshëm', async () => {
    await hapShporten();
    await shto(produkt('a'));
    await act(async () => shporta.syncProducts([]));
    expect(shporta.items[0].isAvailable).toBe(false);
  });
});

describe('shporta e dëmtuar në AsyncStorage', () => {
  test.each([
    'jo json{',
    '',
    'null',
    '42',
    '"tekst"',
    '[]',
    '{}',
    '{"items":"x","restaurantId":"r1"}',
    '{"items":[null,7,"x",{}],"restaurantId":"r1"}',
  ])('vlera %p jep shportë bosh', async vlera => {
    await AsyncStorage.setItem(CELESI, vlera);
    await hapShporten();
    expect(shporta.isHydrated).toBe(true);
    expect(shporta.hydrationError).toBeNull();
    expect(shporta.items).toEqual([]);
    expect(shporta.restaurantId).toBeNull();
    expect(await lexoRuajtjen()).toEqual({ items: [], restaurantId: null });
  });

  test.each<[string, Record<string, unknown>]>([
    ['pa id', { id: undefined }],
    ['çmimi si tekst', { priceCents: '500' }],
    ['çmimi null', { priceCents: null }],
    ['sasia 0', { quantity: 0 }],
    ['sasia negative', { quantity: -1 }],
    ['sasia jo e plotë', { quantity: 1.5 }],
    ['shënimi numër', { note: 5 }],
    ['çmimi i ofertës tekst', { offerPriceCents: '400' }],
  ])('artikulli me %s hidhet, të tjerët mbeten', async (_emri, demtimi) => {
    const iDemtuar = { ...artikullIRuajtur('keq'), ...demtimi };
    await AsyncStorage.setItem(
      CELESI,
      JSON.stringify({ items: [iDemtuar, artikullIRuajtur('mire', 2)], restaurantId: 'r1' })
    );
    await hapShporten();
    expect(shporta.items.map(item => item.id)).toEqual(['mire']);
    expect(shporta.itemCount).toBe(2);
    expect(shporta.subtotalCents).toBe(1000);
    expect(shporta.restaurantId).toBe('r1');
  });

  test('shporta e vjetër (v1) lexohet kur mungon e reja', async () => {
    await AsyncStorage.setItem(
      CELESI_I_VJETER,
      JSON.stringify({ items: [artikullIRuajtur('a', 2)], restaurantId: 'r1' })
    );
    await hapShporten();
    expect(shporta.itemCount).toBe(2);
  });

  test('kur leximi dështon, shporta e ruajtur nuk mbishkruhet dhe riprovimi e kthen', async () => {
    await AsyncStorage.setItem(
      CELESI,
      JSON.stringify({ items: [artikullIRuajtur('a', 2)], restaurantId: 'r1' })
    );
    jest.clearAllMocks();
    jest.mocked(AsyncStorage.getItem).mockRejectedValueOnce(new Error('lexim'));

    await hapShporten();
    expect(shporta.isHydrated).toBe(false);
    expect(shporta.hydrationError).not.toBeNull();
    expect(AsyncStorage.setItem).not.toHaveBeenCalled();

    await act(async () => shporta.retryHydration());
    expect(shporta.isHydrated).toBe(true);
    expect(shporta.hydrationError).toBeNull();
    expect(shporta.itemCount).toBe(2);
  });
});
