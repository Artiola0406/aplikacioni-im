import { useCallback, useRef, useState } from 'react';
import { Alert } from 'react-native';

import { meMbrojtje } from '@/lib/me-mbrojtje';
import { adminSetOrderStatus } from '@/lib/orders';

/** Kalon porosinë nga «Në pritje» në përgatitje pa e hapur detajin. Një veprim në të njëjtën kohë. */
export function useFilloPergatitjen(onDone: () => void) {
  const [startingId, setStartingId] = useState<string | null>(null);
  const busyRef = useRef(false);

  const startPreparing = useCallback(
    async (orderId: string) => {
      if (busyRef.current) return;
      busyRef.current = true;
      setStartingId(orderId);

      await meMbrojtje(
        async () => {
          const result = await adminSetOrderStatus(orderId, 'preparing');
          if (!result.ok) Alert.alert('Gabim', result.error);
        },
        {
          onGabim: message => Alert.alert('Gabim', message),
          onFund: () => {
            busyRef.current = false;
            setStartingId(null);
          },
        }
      );

      onDone();
    },
    [onDone]
  );

  return { startingId, startPreparing };
}
