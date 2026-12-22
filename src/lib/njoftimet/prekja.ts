import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect, useRef } from 'react';

import { useSesioni } from '@/auth/sesioni';
import { useProfile } from '@/hooks/use-profile';
import { zgjidhRrugenNgaNjoftimi } from '@/lib/njoftimet/navigimi';
import type { UserRole } from '@/types';

function teDhenatNgaNjoftimi(
  notification: Notifications.Notification
): Record<string, unknown> {
  const data = notification.request.content.data;
  if (data && typeof data === 'object' && !Array.isArray(data)) {
    return data as Record<string, unknown>;
  }
  return {};
}

export function usePushPrekjaNavigimi(): void {
  const { session, loading: sesioniLoading } = useSesioni();
  const { role, loading: profiliLoading } = useProfile();
  const gati = !sesioniLoading && !profiliLoading;
  const pendingRef = useRef<Notifications.NotificationResponse | null>(null);
  const handledRef = useRef<string | null>(null);
  const kontekstiRef = useRef<{
    role: UserRole | null;
    kaSesion: boolean;
    gati: boolean;
  }>({ role: null, kaSesion: false, gati: false });

  useEffect(() => {
    kontekstiRef.current = {
      role,
      kaSesion: Boolean(session),
      gati,
    };
  }, [role, session, gati]);

  useEffect(() => {
    async function navigom(response: Notifications.NotificationResponse) {
      const { role: roli, kaSesion, gati: eshteGati } = kontekstiRef.current;
      if (!eshteGati) {
        pendingRef.current = response;
        return;
      }

      const ident = response.notification.request.identifier;
      if (handledRef.current === ident) return;
      handledRef.current = ident;

      const href = await zgjidhRrugenNgaNjoftimi(
        teDhenatNgaNjoftimi(response.notification),
        roli,
        kaSesion
      );
      router.push(href);
      Notifications.clearLastNotificationResponse();
    }

    if (gati) {
      const pending = pendingRef.current;
      if (pending) {
        pendingRef.current = null;
        void navigom(pending);
      } else {
        const last = Notifications.getLastNotificationResponse();
        if (last) {
          void navigom(last);
        }
      }
    }

    const sub = Notifications.addNotificationResponseReceivedListener(response => {
      void navigom(response);
    });

    return () => {
      sub.remove();
    };
  }, [gati]);
}