/** Kohë relative në shqip standard, p.sh. "para 5 min". */
export function kohaRelativShqip(iso: string, taniMs: number = Date.now()): string {
  const past = Date.parse(iso);
  if (!Number.isFinite(past)) return '';

  const diffSec = Math.max(0, Math.floor((taniMs - past) / 1000));
  if (diffSec < 45) return 'tani';

  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) {
    return diffMin === 1 ? 'para 1 min' : `para ${diffMin} min`;
  }

  const diffOrë = Math.floor(diffMin / 60);
  if (diffOrë < 24) {
    return diffOrë === 1 ? 'para 1 orë' : `para ${diffOrë} orë`;
  }

  const diffDitë = Math.floor(diffOrë / 24);
  if (diffDitë < 7) {
    return diffDitë === 1 ? 'para 1 ditë' : `para ${diffDitë} ditë`;
  }

  const diffJavë = Math.floor(diffDitë / 7);
  if (diffJavë < 5) {
    return diffJavë === 1 ? 'para 1 javë' : `para ${diffJavë} javë`;
  }

  const diffMuaj = Math.floor(diffDitë / 30);
  if (diffMuaj < 12) {
    return diffMuaj <= 1 ? 'para 1 muaj' : `para ${diffMuaj} muaj`;
  }

  const diffVit = Math.floor(diffDitë / 365);
  return diffVit === 1 ? 'para 1 viti' : `para ${diffVit} vite`;
}