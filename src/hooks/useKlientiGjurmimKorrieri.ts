import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import type { RealtimeChannel } from '@supabase/supabase-js';

import type { LatLng } from '@/lib/lokacioni/kosova';
import { lexoPozicioninKorrierit } from '@/lib/lokacioni/lexim-korrieri';
import { mundTeGjurmojePorosine } from '@/lib/lokacioni/porosi-lokacioni';
import { supabase } from '@/lib/supabase';
import type { CourierLocationRow, FulfillmentType, OrderRow, OrderStatus } from '@/types';

const POLL_MS = 10_000;

type EndReason = 'delivered' | 'cancelled' | 'other' | null;

function payloadToPin(payload: unknown): LatLng | null {
  if (!payload || typeof payload !== 'object') return null;
  const row = payload as Partial<CourierLocationRow>;
  const lat = row.latitude;
  const lng = row.longitude;
  if (typeof lat !== 'number' || typeof lng !== 'number') return null;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return { lat, lng };
}

function endMessageForStatus(status: OrderStatus): { ended: boolean; message: string | null; reason: EndReason } {
  if (status === 'delivered') {
    return { ended: true, message: 'Porosia u dorëzua', reason: 'delivered' };
  }
  if (status === 'cancelled') {
    return { ended: true, message: 'Porosia u anulua', reason: 'cancelled' };
  }
  if (status !== 'on_the_way') {
    return { ended: true, message: 'Gjurmimi u mbyll', reason: 'other' };
  }
  return { ended: false, message: null, reason: null };
}

export type KlientiGjurmimParams = {
  orderId: string | undefined;
  orderStatus: OrderStatus;
  fulfillmentType: FulfillmentType;
  deliveryLat?: number | null;
  deliveryLng?: number | null;
};

export type KlientiGjurmimState = {
  courierPin: LatLng | null;
  hasCourierPin: boolean;
  waitingCourier: boolean;
  trackingEnded: boolean;
  endMessage: string | null;
  orderStatus: OrderStatus;
  refetchPosition: () => Promise<void>;
};

export function useKlientiGjurmimKorrieri(params: KlientiGjurmimParams): KlientiGjurmimState {
  const { orderId, fulfillmentType, deliveryLat, deliveryLng } = params;

  const [orderStatus, setOrderStatus] = useState<OrderStatus>(params.orderStatus);
  const [courierPin, setCourierPin] = useState<LatLng | null>(null);
  const [positionLoaded, setPositionLoaded] = useState(false);
  const [trackingEnded, setTrackingEnded] = useState(false);
  const [endMessage, setEndMessage] = useState<string | null>(null);

  const enabled = mundTeGjurmojePorosine({
    status: orderStatus,
    fulfillment_type: fulfillmentType,
    delivery_lat: deliveryLat,
    delivery_lng: deliveryLng,
  });

  const locChannelRef = useRef<RealtimeChannel | null>(null);
  const orderChannelRef = useRef<RealtimeChannel | null>(null);
  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const realtimeSubscribedRef = useRef(false);
  const mountedRef = useRef(true);
  const trackingEndedRef = useRef(trackingEnded);
  const orderStatusRef = useRef(orderStatus);

  useEffect(() => {
    trackingEndedRef.current = trackingEnded;
  }, [trackingEnded]);

  useEffect(() => {
    orderStatusRef.current = orderStatus;
  }, [orderStatus]);

  const applyTerminalStatus = useCallback((status: OrderStatus) => {
    const { ended, message } = endMessageForStatus(status);
    if (!ended) return;
    trackingEndedRef.current = true;
    setTrackingEnded(true);
    setEndMessage(message);
    setCourierPin(null);
  }, []);

  const fetchPosition = useCallback(async () => {
    if (!orderId || !mountedRef.current) return;
    const result = await lexoPozicioninKorrierit(orderId);
    if (!mountedRef.current) return;
    setPositionLoaded(true);
    if (!result.ok) return;
    if (orderStatusRef.current === 'on_the_way' && !trackingEndedRef.current) {
      setCourierPin(result.pin);
    }
  }, [orderId]);

  const stopPolling = useCallback(() => {
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  }, []);

  const startPollingIfNeeded = useCallback(() => {
    stopPolling();
    if (!orderId || !enabled || trackingEnded) return;
    if (realtimeSubscribedRef.current) return;
    pollTimerRef.current = setInterval(() => {
      if (realtimeSubscribedRef.current) {
        stopPolling();
        return;
      }
      void fetchPosition();
    }, POLL_MS);
  }, [enabled, fetchPosition, orderId, stopPolling, trackingEnded]);

  const teardownLocChannel = useCallback(() => {
    if (locChannelRef.current) {
      void supabase.removeChannel(locChannelRef.current);
      locChannelRef.current = null;
    }
    realtimeSubscribedRef.current = false;
  }, []);

  const teardownOrderChannel = useCallback(() => {
    if (orderChannelRef.current) {
      void supabase.removeChannel(orderChannelRef.current);
      orderChannelRef.current = null;
    }
  }, []);

  const teardownAll = useCallback(() => {
    stopPolling();
    teardownLocChannel();
    teardownOrderChannel();
  }, [stopPolling, teardownLocChannel, teardownOrderChannel]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!orderId) return;

    let cancelled = false;

    const orderChannel = supabase
      .channel(`customer-track-order-${orderId}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'orders', filter: `id=eq.${orderId}` },
        payload => {
          if (cancelled || !mountedRef.current || !payload.new || typeof payload.new !== 'object') {
            return;
          }
          const row = payload.new as OrderRow;
          if (!row.status) return;
          setOrderStatus(row.status);
          applyTerminalStatus(row.status);
        }
      )
      .subscribe();

    orderChannelRef.current = orderChannel;

    return () => {
      cancelled = true;
      teardownOrderChannel();
    };
  }, [orderId, applyTerminalStatus, teardownOrderChannel]);

  useEffect(() => {
    if (!orderId || !enabled) {
      teardownLocChannel();
      stopPolling();
      return;
    }

    if (trackingEnded) {
      teardownAll();
      return;
    }

    let cancelled = false;
    realtimeSubscribedRef.current = false;

    void (async () => {
      await fetchPosition();
    })();

    const locChannel = supabase
      .channel(`customer-courier-loc-${orderId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'courier_locations',
          filter: `order_id=eq.${orderId}`,
        },
        payload => {
          if (cancelled || !mountedRef.current || trackingEndedRef.current) return;
          const pin = payloadToPin(payload.new);
          if (pin) {
            setPositionLoaded(true);
            setCourierPin(pin);
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'courier_locations',
          filter: `order_id=eq.${orderId}`,
        },
        payload => {
          if (cancelled || !mountedRef.current || trackingEndedRef.current) return;
          const pin = payloadToPin(payload.new);
          if (pin) {
            setPositionLoaded(true);
            setCourierPin(pin);
          }
        }
      )
      .subscribe(status => {
        if (cancelled) return;
        realtimeSubscribedRef.current = status === 'SUBSCRIBED';
        if (status === 'SUBSCRIBED') {
          stopPolling();
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          startPollingIfNeeded();
        }
      });

    locChannelRef.current = locChannel;
    startPollingIfNeeded();

    const appSub = AppState.addEventListener('change', state => {
      if (state !== 'active' || cancelled || trackingEndedRef.current) return;
      void fetchPosition();
    });

    return () => {
      cancelled = true;
      appSub.remove();
      teardownLocChannel();
      stopPolling();
    };
  }, [
    orderId,
    enabled,
    trackingEnded,
    fetchPosition,
    startPollingIfNeeded,
    stopPolling,
    teardownLocChannel,
    teardownAll,
  ]);

  const hasCourierPin = courierPin !== null;
  const waitingCourier =
    enabled && !trackingEnded && positionLoaded && !hasCourierPin;

  return {
    courierPin: enabled && !trackingEnded ? courierPin : null,
    hasCourierPin: enabled && !trackingEnded && hasCourierPin,
    waitingCourier,
    trackingEnded,
    endMessage,
    orderStatus,
    refetchPosition: fetchPosition,
  };
}