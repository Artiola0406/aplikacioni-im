import { zgjidhBuriminFotoProduktit } from '@/lib/burimi-foto-produktit';

describe('zgjidhBuriminFotoProduktit', () => {
  test('pa URL përdor foton lokale', () => {
    expect(zgjidhBuriminFotoProduktit('Tiramisu')?.lloji).toBe('lokal');
  });

  test('URL e adminit ka përparësi', () => {
    expect(zgjidhBuriminFotoProduktit('Tiramisu', 'https://a.b/c.png')?.lloji).toBe('url');
  });

  test.each(['Fanta 0.33L', 'Sprite 0.33L'])('%s nuk merr foto të produktit tjetër', emri => {
    expect(zgjidhBuriminFotoProduktit(emri)).toBeNull();
  });
});
