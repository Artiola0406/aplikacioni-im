import { llogaritEtaTekstin } from '@/lib/lokacioni/eta-korrieri';
import { isInKosovo, kosovaRectFilter } from '@/lib/lokacioni/kosova';
import { distancaNeMetra, duhetInjoruarSaktesia } from '@/lib/lokacioni/kurrier-shkrimi';

jest.mock('@/lib/supabase', () => ({ supabase: {} }));

describe('isInKosovo', () => {
  test.each([
    [42.6629, 21.1655],
    [42.7467, 20.7886],
    [41.8, 19.95],
  ])('pika brenda kufirit (%p, %p)', (lat, lng) => {
    expect(isInKosovo(lat, lng)).toBe(true);
  });

  test.each([
    [41.3275, 19.8187],
    [44.7866, 20.4489],
  ])('pika jashtë kufirit (%p, %p)', (lat, lng) => {
    expect(isInKosovo(lat, lng)).toBe(false);
  });
});

describe('kosovaRectFilter', () => {
  test('formati rect për Geoapify', () => {
    expect(kosovaRectFilter()).toBe('rect:19.95,41.8,21.85,43.32');
  });
});

describe('distancaNeMetra', () => {
  test('e njëjta pikë: distanca zero', () => {
    expect(distancaNeMetra(42.6, 21.1, 42.6, 21.1)).toBe(0);
  });
});

describe('duhetInjoruarSaktesia', () => {
  test('saktësia e panjohur duhet injoruar', () => {
    expect(duhetInjoruarSaktesia(null)).toBe(true);
  });

  test('saktësia 200 metra nuk injorohet', () => {
    expect(duhetInjoruarSaktesia(200)).toBe(false);
  });

  test('saktësia 201 metra injorohet', () => {
    expect(duhetInjoruarSaktesia(201)).toBe(true);
  });
});

describe('llogaritEtaTekstin', () => {
  test('të njëjtën pikë: po mbërrin', () => {
    expect(llogaritEtaTekstin(42.66, 21.16, 42.66, 21.16)).toBe('Korrieri po mbërrin');
  });
});