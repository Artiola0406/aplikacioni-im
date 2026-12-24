jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('@/lib/njoftimet/token-pajisje', () => ({
  fshiTokeninPushPajisjes: jest.fn(),
}));

import {
  centsToEuroInput,
  isValidImageUrl,
  parseEuroToCents,
} from '@/lib/products';
import {
  effectivePriceCents,
  productRowToMenuItem,
  type Product,
} from '@/types/product';

describe('parseEuroToCents', () => {
  test.each([
    ['4.50', 450],
    ['4,50', 450],
    [' 5 ', 500],
  ])('vlera %p bëhet %p centë', (vlera, pritet) => {
    expect(parseEuroToCents(vlera)).toBe(pritet);
  });

  test.each(['', '0', '-1', 'abc'])('vlera e pavlefshme %p jep null', vlera => {
    expect(parseEuroToCents(vlera)).toBeNull();
  });
});

describe('centsToEuroInput', () => {
  test('centët në tekst', () => {
    expect(centsToEuroInput(450)).toBe('4.50');
  });

  test('NaN jep tekst bosh', () => {
    expect(centsToEuroInput(Number.NaN)).toBe('');
  });
});

describe('isValidImageUrl', () => {
  test.each(['', 'https://a.b/c.png', 'http://a.b'])('URL e lejuar %p', url => {
    expect(isValidImageUrl(url)).toBe(true);
  });

  test.each(['ftp://a.b', 'abc'])('URL e palejuar %p', url => {
    expect(isValidImageUrl(url)).toBe(false);
  });
});

describe('effectivePriceCents', () => {
  const baze: Product = {
    id: '1',
    name: 'Test',
    description: '',
    ingredients: '',
    priceCents: 500,
    category: 'Test',
    imageUrl: '',
    isAvailable: true,
    isOffer: false,
    offerPriceCents: null,
  };

  test('pa ofertë përdor çmimin e rregullt', () => {
    expect(effectivePriceCents(baze)).toBe(500);
  });

  test('me ofertë përdor çmimin e ofertës', () => {
    expect(
      effectivePriceCents({ ...baze, isOffer: true, offerPriceCents: 400 })
    ).toBe(400);
  });

  test('ofertë pa çmim oferte përdor çmimin e rregullt', () => {
    expect(effectivePriceCents({ ...baze, isOffer: true, offerPriceCents: null })).toBe(
      500
    );
  });
});

describe('productRowToMenuItem', () => {
  test('mapim i rreshtit nga kolona price dhe kategoria bosh', () => {
    const item = productRowToMenuItem({
      id: 'p1',
      name: 'Pizza',
      description: null,
      price: '4.50',
      category: null,
      is_available: true,
    });
    expect(item.priceCents).toBe(450);
    expect(item.category).toBe('Të tjera');
  });
});