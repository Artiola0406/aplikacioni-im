import { useNjoftimetContext } from '@/context/njoftimet-context';

export function useNjoftimet() {
  const ctx = useNjoftimetContext();
  return {
    notifications: ctx.lista,
    unreadCount: ctx.palexuar,
    loading: ctx.loading,
    error: ctx.error,
    refresh: ctx.rifresko,
    markRead: ctx.markRead,
    markAllRead: ctx.markAllRead,
    deleteNotification: ctx.fshi,
  };
}