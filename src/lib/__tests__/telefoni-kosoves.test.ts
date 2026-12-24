import {
  MESAZH_TELEFON_I_PAVLEFSHEM,
  mesazhGabimiTelefonit,
  pastroNumrinTelefonit,
  validoNumrinEKosoves,
  validoNumrinEKosovesNgaTekst,
} from '@/lib/telefoni-kosoves';

describe('validoNumrinEKosoves', () => {
  test.each(['043123456', '044123456', '045123456', '048123456', '049123456'])(
    'pranon prefiksin e vlefshëm %s',
    numri => {
      expect(validoNumrinEKosoves(numri)).toBe(true);
    }
  );

  test.each(['046123456', '04412345', ''])('refuzon numrin e pavlefshëm %p', numri => {
    expect(validoNumrinEKosoves(numri)).toBe(false);
  });
});

describe('pastroNumrinTelefonit', () => {
  test('heq hapësirat dhe vizat', () => {
    expect(pastroNumrinTelefonit('044 123-456')).toBe('044123456');
  });

  test('pret vetëm nëntë shifra', () => {
    expect(pastroNumrinTelefonit('0441234567')).toBe('044123456');
  });
});

describe('validoNumrinEKosovesNgaTekst', () => {
  test('nuk pranon prefiks ndërkombëtar +383', () => {
    expect(validoNumrinEKosovesNgaTekst('+383 44 123 456')).toBe(false);
  });
});

describe('mesazhGabimiTelefonit', () => {
  test('teksti bosh nuk jep mesazh', () => {
    expect(mesazhGabimiTelefonit('')).toBeUndefined();
  });

  test('numër i pavlefshëm jep mesazhin standard', () => {
    expect(mesazhGabimiTelefonit('046123456')).toBe(MESAZH_TELEFON_I_PAVLEFSHEM);
  });
});