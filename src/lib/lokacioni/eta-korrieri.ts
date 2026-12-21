import { distancaNeMetra } from '@/lib/lokacioni/kurrier-shkrimi';

const ARRIVAL_THRESHOLD_M = 100;
const SPEED_M_PER_S = (25 * 1000) / 3600;
const BUFFER_MIN = 1;

export function llogaritEtaTekstin(
  latKorrier: number,
  lngKorrier: number,
  latDest: number,
  lngDest: number
): string {
  const distancaM = distancaNeMetra(latKorrier, lngKorrier, latDest, lngDest);

  if (distancaM < ARRIVAL_THRESHOLD_M) {
    return 'Korrieri po mbërrin';
  }

  const sekonda = distancaM / SPEED_M_PER_S;
  const minuta = Math.max(1, Math.ceil(sekonda / 60) + BUFFER_MIN);
  return `rreth ${minuta} min`;
}