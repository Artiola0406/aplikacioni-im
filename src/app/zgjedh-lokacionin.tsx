import { useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';

import ZgjedhesiLokacionit from '@/components/lokacioni/ZgjedhesiLokacionit';
import { lexoZgjedhjenCheckout } from '@/lib/lokacioni/zgjedhja-e-dorezimit';

function parseCoord(value: string | string[] | undefined): number | null {
  const raw = Array.isArray(value) ? value[0] : value;
  if (raw == null || raw === '') return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

export default function ZgjedhLokacioninScreen() {
  const params = useLocalSearchParams<{ lat?: string; lng?: string }>();
  const paramLat = parseCoord(params.lat);
  const paramLng = parseCoord(params.lng);
  const fromStore = lexoZgjedhjenCheckout();

  const initialPin = useMemo(() => {
    if (paramLat != null && paramLng != null) {
      return { lat: paramLat, lng: paramLng };
    }
    if (fromStore) {
      return { lat: fromStore.lat, lng: fromStore.lng };
    }
    return null;
  }, [paramLat, paramLng, fromStore]);

  return <ZgjedhesiLokacionit initialPin={initialPin} />;
}