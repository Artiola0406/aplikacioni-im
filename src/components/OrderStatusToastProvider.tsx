import { router } from 'expo-router';
import type { Href } from 'expo-router';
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
import {
  Animated,
  AppState,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { RealtimeChannel } from '@supabase/supabase-js';

import { useSesioni } from '@/auth/sesioni';
import {
  formatOrderCode,
  getStatusLabel,
  isActiveStatus,
} from '@/lib/order-status';
import { mundTeGjurmojePorosine } from '@/lib/lokacioni/porosi-lokacioni';
import { getMyOrders } from '@/lib/orders';
import { lejoToastPorosiStatus } from '@/lib/njoftimet/toast-dedupe';
import { supabase } from '@/lib/supabase';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { radius, spacing, typography, useTheme } from '@/theme';
import type { FulfillmentType, OrderRow, OrderStatus } from '@/types';

const POLL_MS = 20_000;
const AUTO_DISMISS_MS = 5_000;

type ToastItem = {
  orderId: string;
  status: OrderStatus;
  fulfillmentType: FulfillmentType;
  canTrack: boolean;
};

const OrderStatusToastContext = createContext<null>(null);

export function OrderStatusToastProvider({ children }: { children: ReactNode }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { user, loading: authLoading } = useSesioni();
  const userId = user?.id ?? null;

  const lastKnownRef = useRef(new Map<string, OrderStatus>());
  const lastNotifiedRef = useRef(new Map<string, OrderStatus>());
  const initialSyncDoneRef = useRef(false);
  const realtimeSubscribedRef = useRef(false);
  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const dismissTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const channelRef = useRef<RealtimeChannel | null>(null);
  const toastQueueRef = useRef<ToastItem[]>([]);

  const [activeToast, setActiveToast] = useState<ToastItem | null>(null);
  const reduceMotion = useReduceMotion();
  const opacity = useMemo(() => new Animated.Value(0), []);
  const translateY = useMemo(() => new Animated.Value(-12), []);

  const clearDismissTimer = useCallback(() => {
    if (dismissTimerRef.current) {
      clearTimeout(dismissTimerRef.current);
      dismissTimerRef.current = null;
    }
  }, []);

  const animateOut = useCallback(
    (onDone: () => void) => {
      Animated.parallel([
        Animated.timing(opacity, { toValue: 0, duration: reduceMotion ? 0 : 180, useNativeDriver: true }),
        Animated.timing(translateY, { toValue: reduceMotion ? 0 : -12, duration: reduceMotion ? 0 : 180, useNativeDriver: true }),
      ]).start(() => onDone());
    },
    [opacity, translateY, reduceMotion]
  );

  const animateIn = useCallback(() => {
    opacity.setValue(0);
    translateY.setValue(reduceMotion ? 0 : -12);
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: reduceMotion ? 0 : 220, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: 0, duration: reduceMotion ? 0 : 220, useNativeDriver: true }),
    ]).start();
  }, [opacity, translateY, reduceMotion]);

  const showNextToast = useCallback(() => {
    const next = toastQueueRef.current.shift() ?? null;
    setActiveToast(next);
  }, []);

  const dismissActive = useCallback(() => {
    clearDismissTimer();
    animateOut(showNextToast);
  }, [animateOut, clearDismissTimer, showNextToast]);

  const enqueueToast = useCallback((item: ToastItem) => {
    setActiveToast(current => {
      if (current) {
        toastQueueRef.current.push(item);
        return current;
      }
      return item;
    });
  }, []);

  const applyOrder = useCallback(
    (order: OrderRow, shouldNotify: boolean) => {
      const orderId = order.id;
      const newStatus = order.status;
      const prev = lastKnownRef.current.get(orderId);

      if (prev === undefined) {
        lastKnownRef.current.set(orderId, newStatus);
        lastNotifiedRef.current.set(orderId, newStatus);
        return;
      }

      if (prev === newStatus) return;

      lastKnownRef.current.set(orderId, newStatus);

      if (!shouldNotify) return;
      if (lastNotifiedRef.current.get(orderId) === newStatus) return;

      lastNotifiedRef.current.set(orderId, newStatus);
      if (!lejoToastPorosiStatus(orderId, newStatus)) return;

      enqueueToast({
        orderId,
        status: newStatus,
        fulfillmentType: order.fulfillment_type,
        canTrack: mundTeGjurmojePorosine(order),
      });
    },
    [enqueueToast]
  );

  const mergeSnapshot = useCallback(
    (orders: OrderRow[], shouldNotify: boolean) => {
      for (const order of orders) {
        applyOrder(order, shouldNotify);
      }
    },
    [applyOrder]
  );

  const stopPolling = useCallback(() => {
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  }, []);

  const startPollingIfNeeded = useCallback(() => {
    stopPolling();
    if (!userId || realtimeSubscribedRef.current) return;
    pollTimerRef.current = setInterval(() => {
      if (realtimeSubscribedRef.current) {
        stopPolling();
        return;
      }
      void (async () => {
        const result = await getMyOrders(userId);
        if (!result.ok) return;
        const active = result.orders.filter(o => isActiveStatus(o.status));
        mergeSnapshot(active, initialSyncDoneRef.current);
      })();
    }, POLL_MS);
  }, [mergeSnapshot, stopPolling, userId]);

  const teardownChannel = useCallback(() => {
    if (channelRef.current) {
      void supabase.removeChannel(channelRef.current);
      channelRef.current = null;
    }
    realtimeSubscribedRef.current = false;
  }, []);

  const clearSubscriptions = useCallback(() => {
    lastKnownRef.current.clear();
    lastNotifiedRef.current.clear();
    initialSyncDoneRef.current = false;
    toastQueueRef.current = [];
    clearDismissTimer();
    stopPolling();
    teardownChannel();
  }, [clearDismissTimer, stopPolling, teardownChannel]);

  useEffect(() => {
    if (authLoading || !userId) return;

    let cancelled = false;

    clearSubscriptions();

    async function bootstrap(currentUserId: string) {
      const result = await getMyOrders(currentUserId);
      if (cancelled) return;
      if (result.ok) {
        for (const order of result.orders) {
          lastKnownRef.current.set(order.id, order.status);
          lastNotifiedRef.current.set(order.id, order.status);
        }
      }
      initialSyncDoneRef.current = true;
    }

    void bootstrap(userId);

    const channel = supabase
      .channel(`customer-order-status-${userId}-${Date.now()}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'orders',
          filter: `user_id=eq.${userId}`,
        },
        payload => {
          if (!initialSyncDoneRef.current) return;
          if (!payload.new || typeof payload.new !== 'object') return;
          const row = payload.new as OrderRow;
          if (!row.id || !row.status) return;
          const prev = lastKnownRef.current.get(row.id);
          if (prev === row.status) return;
          applyOrder(row, true);
        }
      )
      .subscribe(status => {
        if (cancelled) return;
        realtimeSubscribedRef.current = status === 'SUBSCRIBED';
        if (status === 'SUBSCRIBED') {
          stopPolling();
        } else if (
          status === 'CHANNEL_ERROR' ||
          status === 'TIMED_OUT' ||
          status === 'CLOSED'
        ) {
          startPollingIfNeeded();
        }
      });

    channelRef.current = channel;
    startPollingIfNeeded();

    const appSub = AppState.addEventListener('change', state => {
      if (state !== 'active' || !initialSyncDoneRef.current) return;
      void (async () => {
        const result = await getMyOrders(userId);
        if (!result.ok) return;
        const active = result.orders.filter(o => isActiveStatus(o.status));
        mergeSnapshot(active, true);
      })();
    });

    return () => {
      cancelled = true;
      appSub.remove();
      clearSubscriptions();
      setActiveToast(null);
    };
  }, [
    applyOrder,
    authLoading,
    clearSubscriptions,
    mergeSnapshot,
    startPollingIfNeeded,
    stopPolling,
    userId,
  ]);

  useEffect(() => {
    if (!activeToast) return;
    animateIn();
    clearDismissTimer();
    dismissTimerRef.current = setTimeout(() => {
      dismissActive();
    }, AUTO_DISMISS_MS);
    return clearDismissTimer;
  }, [activeToast, animateIn, clearDismissTimer, dismissActive]);

  const onToastPress = useCallback(() => {
    if (!activeToast) return;
    const orderId = activeToast.orderId;
    clearDismissTimer();
    animateOut(() => {
      showNextToast();
      router.push(`/(tabs)/orders/${orderId}` as Href);
    });
  }, [activeToast, animateOut, clearDismissTimer, showNextToast]);

  const onTrackPress = useCallback(() => {
    if (!activeToast?.canTrack || activeToast.status !== 'on_the_way') return;
    const orderId = activeToast.orderId;
    clearDismissTimer();
    animateOut(() => {
      showNextToast();
      router.push(`/(tabs)/orders/gjurmo/${orderId}` as Href);
    });
  }, [activeToast, animateOut, clearDismissTimer, showNextToast]);

  const toastLabel =
    activeToast === null
      ? ''
      : `${formatOrderCode(activeToast.orderId)} · ${getStatusLabel(activeToast.status, activeToast.fulfillmentType)}`;

  return (
    <OrderStatusToastContext.Provider value={null}>
      {children}
      {activeToast ? (
        <View style={styles.host} pointerEvents="box-none">
          <Animated.View
            style={[
              styles.toastWrap,
              {
                top: insets.top + spacing.xs,
                opacity,
                transform: [{ translateY }],
              },
            ]}
            pointerEvents="box-none"
          >
            <Pressable
              onPress={onToastPress}
              style={[
                styles.toast,
                {
                  backgroundColor: theme.surface,
                  borderColor: theme.border,
                  shadowColor: theme.text,
                },
              ]}
              accessibilityRole="button"
            >
              <Text style={[styles.toastTitle, { color: theme.text }]}>Statusi i porosisë</Text>
              <Text style={[styles.toastMessage, { color: theme.textSecondary }]}>
                {toastLabel}
              </Text>
              {activeToast.canTrack && activeToast.status === 'on_the_way' ? (
                <Pressable
                  onPress={onTrackPress}
                  style={({ pressed }) => [
                    styles.trackLink,
                    pressed ? { opacity: 0.85 } : null,
                  ]}
                  accessibilityRole="button"
                >
                  <Text style={[styles.trackLinkText, { color: theme.primaryStrong }]}>
                    Gjurmo porosinë
                  </Text>
                </Pressable>
              ) : null}
            </Pressable>
          </Animated.View>
        </View>
      ) : null}
    </OrderStatusToastContext.Provider>
  );
}

export function useOrderStatusToast() {
  return useContext(OrderStatusToastContext);
}

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 9999,
    elevation: 9999,
  },
  toastWrap: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
  },
  toast: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.medium,
    padding: spacing.md,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
  },
  toastTitle: {
    fontSize: typography.size.small,
    fontWeight: typography.weight.bold,
    marginBottom: spacing.xxs,
  },
  toastMessage: {
    fontSize: typography.size.body,
    fontWeight: typography.weight.semibold,
  },
  trackLink: {
    marginTop: spacing.xs,
    minHeight: 44,
    justifyContent: 'center',
  },
  trackLinkText: {
    fontSize: typography.size.body,
    fontWeight: typography.weight.bold,
  },
});