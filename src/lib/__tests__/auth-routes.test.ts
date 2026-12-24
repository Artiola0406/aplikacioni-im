import { isSafeInternalPath, resolvePostAuthHref } from '@/lib/auth-routes';

describe('isSafeInternalPath', () => {
  test('rruga relative e brendshme', () => {
    expect(isSafeInternalPath('/checkout')).toBe(true);
  });

  test.each(['//x.com', 'https://x.com'])('rruga e pasigurt %p', path => {
    expect(isSafeInternalPath(path)).toBe(false);
  });
});

describe('resolvePostAuthHref', () => {
  test('klienti pas login-it drejt checkout', () => {
    expect(resolvePostAuthHref('customer', '/checkout')).toBe('/checkout');
  });

  test('admini që kërkon checkout shkon në panel', () => {
    expect(resolvePostAuthHref('restaurant_admin', '/checkout')).toBe('/(admin)/(panel)');
  });

  test('klienti me URL të jashtme shkon në home', () => {
    expect(resolvePostAuthHref('customer', 'https://x.com')).toBe('/(tabs)/home');
  });
});