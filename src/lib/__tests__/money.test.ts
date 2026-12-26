import { formatDeliveryFee, formatEuro } from '@/lib/money';

describe('formatEuro', () => {
  test.each([
    [500, '5.00 €'],
    [0, '0.00 €'],
    [1234, '12.34 €'],
    [Number.NaN, '0.00 €'],
  ])('centët %p shfaqen si %p', (centet, pritet) => {
    expect(formatEuro(centet)).toBe(pritet);
  });
});

describe('formatDeliveryFee', () => {
  test.each([
    [0, 'Falas'],
    [150, '1.50 €'],
  ])('centët %p shfaqen si %p', (centet, pritet) => {
    expect(formatDeliveryFee(centet)).toBe(pritet);
  });
});
