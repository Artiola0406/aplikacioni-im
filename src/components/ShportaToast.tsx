import { router } from 'expo-router';
import { useCallback, useSyncExternalStore } from 'react';

import { TopToast } from '@/components/ui/TopToast';

type Toast = { id: number; title: string; message: string };

let aktual: Toast | null = null;
const degjuesit = new Set<() => void>();

function vendos(toast: Toast | null) {
  aktual = toast;
  degjuesit.forEach(degjuesi => degjuesi());
}

function abonohu(degjuesi: () => void) {
  degjuesit.add(degjuesi);
  return () => {
    degjuesit.delete(degjuesi);
  };
}

/** Njoftim i shkurtër që mbetet edhe pasi mbyllet ekrani që e thirri. */
export function shfaqToastShporte(title: string, message: string): void {
  vendos({ id: (aktual?.id ?? 0) + 1, title, message });
}

export default function ShportaToastMount() {
  const toast = useSyncExternalStore(abonohu, () => aktual);
  const mbyll = useCallback(() => vendos(null), []);

  if (!toast) return null;

  return (
    <TopToast
      key={toast.id}
      visible
      title={toast.title}
      message={toast.message}
      onPress={() => {
        mbyll();
        router.navigate('/(tabs)/cart');
      }}
      onDismiss={mbyll}
    />
  );
}
