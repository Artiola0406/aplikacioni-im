import { colors } from '@/theme/colors';

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map(at => {
    const c = parseInt(hex.slice(at, at + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

describe.each(['light', 'dark'] as const)('kontrasti i temës %s', mode => {
  const t = colors[mode];

  it.each([
    ['butoni kryesor', t.onPrimaryStrong, t.primaryStrong],
    ['baneri i ofertës', t.onPromoSurface, t.promoSurface],
    ['butoni i rrezikshëm', t.onPrimary, t.accent],
    ['butoni dytësor', t.primaryStrong, t.primarySurface],
    ['teksti portokalli mbi sfond', t.primaryStrong, t.background],
    ['teksti dytësor mbi sfond', t.textSecondary, t.background],
    ['teksti dytësor mbi kartelë', t.textSecondary, t.surface],
    ['gabimi mbi sfond', t.error, t.background],
    ['suksesi', t.success, t.successSurface],
    ['paralajmërimi', t.warning, t.warningSurface],
  ])('%s: të paktën 4.5:1', (_emri, teksti, sfondi) => {
    expect(contrast(teksti, sfondi)).toBeGreaterThanOrEqual(4.5);
  });
});
