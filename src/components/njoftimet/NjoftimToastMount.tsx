import { router, type Href } from 'expo-router';
import { useCallback } from 'react';

import { TopToast } from '@/components/ui/TopToast';
import { useNjoftimetContext } from '@/context/njoftimet-context';
import { useAuth } from '@/context/auth-context';
import { useProfile } from '@/hooks/use-profile';
import { zgjidhRrugenNgaNjoftimi } from '@/lib/njoftimet/navigimi';

export default function NjoftimToastMount() {
  const { toastAktiv, mbyllToast, markRead } = useNjoftimetContext();
  const { isAuthenticated } = useAuth();
  const { role } = useProfile();

  const handlePress = useCallback(async () => {
    if (!toastAktiv) return;
    const { row } = toastAktiv;
    if (!row.read_at) {
      void markRead(row.id);
    }
    mbyllToast();
    const href = await zgjidhRrugenNgaNjoftimi(row.data, role, isAuthenticated);
    router.push(href as Href);
  }, [isAuthenticated, markRead, mbyllToast, role, toastAktiv]);

  return (
    <TopToast
      visible={toastAktiv !== null}
      title={toastAktiv?.title ?? ''}
      message={toastAktiv?.body ?? ''}
      onDismiss={mbyllToast}
      onPress={() => void handlePress()}
    />
  );
}