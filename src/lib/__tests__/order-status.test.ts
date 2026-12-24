import {
  canReleaseFromCourier,
  formatOrderCode,
  getAllowedAdminActions,
  getStatusLabel,
  getStatusSteps,
  isActiveStatus,
  type OrderStatusAction,
} from '@/lib/order-status';

function statusetVeprimeve(veprimet: OrderStatusAction[]): string[] {
  return veprimet.map(v => (v.type === 'cancel' ? 'cancelled' : v.status));
}

describe('getStatusLabel', () => {
  test('ready_for_delivery: etiketat për dërgesë dhe marrje', () => {
    expect(getStatusLabel('ready_for_delivery', 'delivery')).toBe('Gati');
    expect(getStatusLabel('ready_for_delivery', 'pickup')).toBe('Gati për marrje');
  });

  test('delivered: etiketat për dërgesë dhe marrje', () => {
    expect(getStatusLabel('delivered', 'pickup')).toBe('E marrë');
    expect(getStatusLabel('delivered', 'delivery')).toBe('E dorëzuar');
  });
});

describe('getStatusSteps', () => {
  test('pickup nuk përfshin në rrugë', () => {
    expect(getStatusSteps('pickup')).not.toContain('on_the_way');
  });

  test('delivery përfshin në rrugë', () => {
    expect(getStatusSteps('delivery')).toContain('on_the_way');
  });
});

describe('getAllowedAdminActions', () => {
  test.each([
    ['pending', 'delivery', ['preparing', 'cancelled']],
    ['preparing', 'pickup', ['ready_for_delivery', 'cancelled']],
    ['ready_for_delivery', 'delivery', ['cancelled']],
    ['ready_for_delivery', 'pickup', ['delivered', 'cancelled']],
    ['on_the_way', 'delivery', []],
    ['delivered', 'delivery', []],
    ['cancelled', 'pickup', []],
  ] as const)(
    'statusi %s me %s lejon veprimet %p',
    (status, lloji, pritet) => {
      expect(statusetVeprimeve(getAllowedAdminActions(status, lloji))).toEqual([...pritet]);
    }
  );
});

describe('canReleaseFromCourier', () => {
  test.each([
    ['on_the_way', 'delivery', null, true],
    ['ready_for_delivery', 'delivery', 'k1', true],
    ['ready_for_delivery', 'delivery', null, false],
    ['on_the_way', 'pickup', 'k1', false],
  ] as const)('statusi %s, %s, korrier %p → %p', (status, lloji, korrieri, pritet) => {
    expect(canReleaseFromCourier(status, lloji, korrieri)).toBe(pritet);
  });
});

describe('isActiveStatus', () => {
  test('në pritje është aktive', () => {
    expect(isActiveStatus('pending')).toBe(true);
  });

  test.each(['cancelled', 'delivered'] as const)('statusi %s nuk është aktiv', status => {
    expect(isActiveStatus(status)).toBe(false);
  });
});

describe('formatOrderCode', () => {
  test('kodi i shkurtër nga UUID', () => {
    expect(formatOrderCode('abcdef12-0000')).toBe('#ABCDEF');
  });
});