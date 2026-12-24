import type { RealtimeChannel } from '@supabase/supabase-js';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AppState } from 'react-native';
import * as Notifications from 'expo-notifications';

import { useSesioni } from '@/auth/sesioni';
import { shpjegoGabiminSupabase } from '@/auth/hyrja';
import { meMbrojtje } from '@/lib/me-mbrojtje';
import { planifikoNjoftimLokalNeseDuhet } from '@/lib/njoftimet/lokal-foreground';
import { mapoRreshtinNjoftimit, nxjerrTeDhenatNjoftimit, type NjoftimRow } from '@/lib/njoftimet/tipi';
import { lejoToastPorosiStatus } from '@/lib/njoftimet/toast-dedupe';
import { supabase } from '@/lib/supabase';

export type NjoftimToastPayload = {
  id: string;
  title: string;
  body: string;
  row: NjoftimRow;
};

type NjoftimetContextValue = {
  lista: NjoftimRow[];
  palexuar: number;
  loading: boolean;
  error: string | null;
  rifresko: () => void;
  markRead: (id: string) => Promise<void>;
  markAllRead: () => Promise<void>;
  fshi: (id: string) => Promise<void>;
  toastAktiv: NjoftimToastPayload | null;
  mbyllToast: () => void;
};

const NjoftimetContext = createContext<NjoftimetContextValue | null>(null);

const SELECT_NJOFTIMET =
  'id, type, title, body, data, order_id, channel, read_at, created_at';

function numeroPalexuar(rows: NjoftimRow[]): number {
  return rows.filter(r => r.read_at === null).length;
}

function vendosBadge(numri: number): void {
  try {
    void Notifications.setBadgeCountAsync(Math.max(0, numri));
  } catch {
    // iOS / Expo Go
  }
}

export function NjoftimetProvider({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useSesioni();
  const userId = user?.id ?? null;

  const [lista, setLista] = useState<NjoftimRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toastAktiv, setToastAktiv] = useState<NjoftimToastPayload | null>(null);
  const [tick, setTick] = useState(0);

  const channelRef = useRef<RealtimeChannel | null>(null);
  const initialLoadDoneRef = useRef(false);
  const toastQueueRef = useRef<NjoftimToastPayload[]>([]);
  const appStateRef = useRef(AppState.currentState);

  const rifresko = useCallback(() => setTick(v => v + 1), []);

  const shfaqToastTjetër = useCallback(() => {
    const next = toastQueueRef.current.shift() ?? null;
    setToastAktiv(next);
  }, []);

  const mbyllToast = useCallback(() => {
    setToastAktiv(null);
    queueMicrotask(() => shfaqToastTjetër());
  }, [shfaqToastTjetër]);

  const enqueueToast = useCallback(
    (row: NjoftimRow) => {
      if (appStateRef.current !== 'active') return;

      const { orderId, status, type } = nxjerrTeDhenatNjoftimit(row.data);
      const idPorosie = orderId ?? row.order_id ?? null;
      if (type === 'order_status' && idPorosie && status) {
        if (!lejoToastPorosiStatus(idPorosie, status)) return;
      }

      const payload: NjoftimToastPayload = {
        id: row.id,
        title: row.title,
        body: row.body,
        row,
      };

      setToastAktiv(current => {
        if (current) {
          toastQueueRef.current.push(payload);
          return current;
        }
        return payload;
      });
    },
    []
  );

  const handleInsert = useCallback(
    (row: NjoftimRow) => {
      setLista(prev => {
        if (prev.some(r => r.id === row.id)) return prev;
        const next = [row, ...prev].slice(0, 50);
        vendosBadge(numeroPalexuar(next));
        return next;
      });

      if (!initialLoadDoneRef.current) return;
      enqueueToast(row);
      void planifikoNjoftimLokalNeseDuhet(row);
    },
    [enqueueToast]
  );

  const handleUpdate = useCallback((row: NjoftimRow) => {
    setLista(prev => {
      const idx = prev.findIndex(r => r.id === row.id);
      if (idx < 0) return prev;
      const next = [...prev];
      next[idx] = row;
      vendosBadge(numeroPalexuar(next));
      return next;
    });
  }, []);

  const markRead = useCallback(
    async (id: string) => {
      if (!userId) return;

      const now = new Date().toISOString();
      setLista(prev =>
        prev.map(r => (r.id === id && !r.read_at ? { ...r, read_at: now } : r))
      );

      const { error: dbError } = await supabase
        .from('notifications')
        .update({ read_at: now })
        .eq('id', id)
        .eq('user_id', userId)
        .is('read_at', null);

      if (dbError) {
        rifresko();
        return;
      }

      setLista(prev => {
        vendosBadge(numeroPalexuar(prev));
        return prev;
      });
    },
    [rifresko, userId]
  );

  const markAllRead = useCallback(async () => {
    if (!userId) return;

    const now = new Date().toISOString();
    setLista(prev => prev.map(r => (r.read_at ? r : { ...r, read_at: now })));

    const { error: dbError } = await supabase
      .from('notifications')
      .update({ read_at: now })
      .eq('user_id', userId)
      .is('read_at', null);

    if (dbError) {
      rifresko();
      return;
    }

    vendosBadge(0);
  }, [rifresko, userId]);

  const fshi = useCallback(
    async (id: string) => {
      if (!userId) return;

      setLista(prev => {
        const next = prev.filter(r => r.id !== id);
        vendosBadge(numeroPalexuar(next));
        return next;
      });

      const { error: dbError } = await supabase
        .from('notifications')
        .delete()
        .eq('id', id)
        .eq('user_id', userId);

      if (dbError) {
        rifresko();
      }
    },
    [rifresko, userId]
  );

  const ngarko = useCallback(async (forUserId: string | null) => {
    await Promise.resolve();

    if (!forUserId) {
      setLista([]);
      setLoading(false);
      setError(null);
      toastQueueRef.current = [];
      setToastAktiv(null);
      initialLoadDoneRef.current = false;
      vendosBadge(0);
      return;
    }

    setLoading(true);
    setError(null);

    const { data, error: dbError } = await supabase
      .from('notifications')
      .select(SELECT_NJOFTIMET)
      .order('created_at', { ascending: false })
      .limit(50);

    if (forUserId !== userId) return;

    if (dbError) {
      setError(shpjegoGabiminSupabase(dbError.message));
      setLista([]);
      setLoading(false);
      initialLoadDoneRef.current = true;
      vendosBadge(0);
      return;
    }

    const rows: NjoftimRow[] = [];
    for (const raw of data ?? []) {
      const mapped = mapoRreshtinNjoftimit(raw as Record<string, unknown>);
      if (mapped) rows.push(mapped);
    }

    if (forUserId !== userId) return;

    setLista(rows);
    setLoading(false);
    initialLoadDoneRef.current = true;
    vendosBadge(numeroPalexuar(rows));
  }, [userId]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      await Promise.resolve();
      if (cancelled) return;
      await meMbrojtje(() => ngarko(userId), {
        onGabim: message => {
          if (!cancelled) setError(message);
        },
        onFund: () => {
          if (!cancelled) setLoading(false);
        },
      });
    })();
    return () => {
      cancelled = true;
    };
  }, [ngarko, userId, tick]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      appStateRef.current = state;
      if (state === 'active' && userId && initialLoadDoneRef.current) {
        rifresko();
      }
    });
    return () => sub.remove();
  }, [rifresko, userId]);

  useEffect(() => {
    if (authLoading) return;

    if (!userId) {
      if (channelRef.current) {
        void supabase.removeChannel(channelRef.current);
        channelRef.current = null;
      }
      return;
    }

    const channel = supabase
      .channel(`njoftimet-${userId}-${Date.now()}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`,
        },
        payload => {
          if (!payload.new || typeof payload.new !== 'object') return;
          const row = mapoRreshtinNjoftimit(payload.new as Record<string, unknown>);
          if (row) handleInsert(row);
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`,
        },
        payload => {
          if (!payload.new || typeof payload.new !== 'object') return;
          const row = mapoRreshtinNjoftimit(payload.new as Record<string, unknown>);
          if (row) handleUpdate(row);
        }
      )
      .subscribe();

    channelRef.current = channel;

    return () => {
      void supabase.removeChannel(channel);
      channelRef.current = null;
    };
  }, [authLoading, handleInsert, handleUpdate, userId]);

  const palexuar = useMemo(() => numeroPalexuar(lista), [lista]);

  useEffect(() => {
    vendosBadge(palexuar);
  }, [palexuar]);

  const value = useMemo(
    () => ({
      lista,
      palexuar,
      loading,
      error,
      rifresko,
      markRead,
      markAllRead,
      fshi,
      toastAktiv,
      mbyllToast,
    }),
    [
      lista,
      palexuar,
      loading,
      error,
      rifresko,
      markRead,
      markAllRead,
      fshi,
      toastAktiv,
      mbyllToast,
    ]
  );

  return <NjoftimetContext.Provider value={value}>{children}</NjoftimetContext.Provider>;
}

export function useNjoftimetContext(): NjoftimetContextValue {
  const ctx = useContext(NjoftimetContext);
  if (!ctx) {
    throw new Error('useNjoftimet duhet përdorur brenda NjoftimetProvider.');
  }
  return ctx;
}