import {
  activateKeepAwakeAsync,
  deactivateKeepAwake,
} from 'expo-keep-awake';
import * as Location from 'expo-location';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, AppState } from 'react-native';

import { useSesioni } from '@/auth/sesioni';
import {
  duhetInjoruarSaktesia,
  hapiSimulimiDrejtQendres,
  MIN_COURIER_UPSERT_INTERVAL_MS,
  pikaFillimitSimulimi,
  shkruajPozicioninKorrierit,
} from '@/lib/lokacioni/kurrier-shkrimi';
import type { OrderStatus } from '@/types';

const KEEP_AWAKE_TAG = 'courier-delivery';
const WATCH_TIME_INTERVAL_MS = 5_000;
const WATCH_DISTANCE_INTERVAL_M = 15;
const SIM_INTERVAL_MS = 3_000;

export type CourierTrackingOptions = {
  isAssignedToMe: boolean;
  deliveryLat?: number | null;
  deliveryLng?: number | null;
};

export type CourierTrackingState = {
  trackingActive: boolean;
  permissionBlocked: boolean;
  permissionMessage: string | null;
  canOpenSettings: boolean;
  filloSimulimin?: () => void;
};

export function useCourierTracking(
  orderId: string | undefined,
  status: OrderStatus,
  options: CourierTrackingOptions
): CourierTrackingState {
  const { user } = useSesioni();
  const userId = user?.id;
  const { isAssignedToMe, deliveryLat, deliveryLng } = options;

  const [trackingActive, setTrackingActive] = useState(false);
  const [permissionBlocked, setPermissionBlocked] = useState(false);
  const [permissionMessage, setPermissionMessage] = useState<string | null>(null);
  const [canOpenSettings, setCanOpenSettings] = useState(false);
  const [simulationActive, setSimulationActive] = useState(false);

  const lastUpsertAtRef = useRef(0);
  const watcherRef = useRef<Location.LocationSubscription | null>(null);
  const simTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const simPosRef = useRef<{ lat: number; lng: number } | null>(null);
  const stoppedRef = useRef(false);
  const permissionPromptedRef = useRef(false);
  const mountedRef = useRef(true);

  const shouldTrack =
    Boolean(orderId) &&
    status === 'on_the_way' &&
    isAssignedToMe &&
    Boolean(userId);

  const stopKeepAwake = useCallback(() => {
    void deactivateKeepAwake(KEEP_AWAKE_TAG);
  }, []);

  const clearWatcher = useCallback(() => {
    if (watcherRef.current) {
      watcherRef.current.remove();
      watcherRef.current = null;
    }
  }, []);

  const clearSimulation = useCallback(() => {
    if (simTimerRef.current) {
      clearInterval(simTimerRef.current);
      simTimerRef.current = null;
    }
    simPosRef.current = null;
  }, []);

  const stopTracking = useCallback(() => {
    stoppedRef.current = true;
    clearWatcher();
    clearSimulation();
    stopKeepAwake();
    if (mountedRef.current) {
      setTrackingActive(false);
      setSimulationActive(false);
    }
  }, [clearSimulation, clearWatcher, stopKeepAwake]);

  const tryUpsert = useCallback(
    async (coords: {
      latitude: number;
      longitude: number;
      heading: number | null;
      speed: number | null;
      accuracy: number | null;
    }) => {
      if (!orderId || !userId || stoppedRef.current) return;

      if (duhetInjoruarSaktesia(coords.accuracy)) {
        return;
      }

      const now = Date.now();
      if (now - lastUpsertAtRef.current < MIN_COURIER_UPSERT_INTERVAL_MS) {
        return;
      }

      const result = await shkruajPozicioninKorrierit({
        orderId,
        courierId: userId,
        latitude: coords.latitude,
        longitude: coords.longitude,
        heading: coords.heading,
        speed: coords.speed,
        accuracy: coords.accuracy,
      });

      if (!mountedRef.current || stoppedRef.current) return;

      if (result.ok) {
        lastUpsertAtRef.current = now;
        setTrackingActive(true);
        return;
      }

      if (result.rls) {
        stopTracking();
      }
    },
    [orderId, stopTracking, userId]
  );

  const onPosition = useCallback(
    (position: Location.LocationObject) => {
      const { latitude, longitude, heading, speed, accuracy } = position.coords;
      if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
        return;
      }
      void tryUpsert({
        latitude,
        longitude,
        heading: heading != null && Number.isFinite(heading) ? heading : null,
        speed: speed != null && Number.isFinite(speed) ? speed : null,
        accuracy: accuracy != null && Number.isFinite(accuracy) ? accuracy : null,
      });
    },
    [tryUpsert]
  );

  const startGpsWatch = useCallback(async () => {
    if (stoppedRef.current || watcherRef.current) return;

    try {
      await activateKeepAwakeAsync(KEEP_AWAKE_TAG);
      watcherRef.current = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.Balanced,
          timeInterval: WATCH_TIME_INTERVAL_MS,
          distanceInterval: WATCH_DISTANCE_INTERVAL_M,
        },
        onPosition
      );
      if (mountedRef.current && !stoppedRef.current) {
        setTrackingActive(true);
      }
    } catch {
      if (mountedRef.current) {
        setPermissionBlocked(true);
        setPermissionMessage(
          'Gjurmimi me GPS nuk u nis. Kontrollo lejet e lokacionit ose provo përsëri.'
        );
        setCanOpenSettings(true);
        setTrackingActive(false);
      }
      stopKeepAwake();
    }
  }, [onPosition, stopKeepAwake]);

  const requestPermissionAndStart = useCallback(async () => {
    if (stoppedRef.current || simulationActive) return;

    const servicesEnabled = await Location.hasServicesEnabledAsync();
    if (!servicesEnabled) {
      if (mountedRef.current) {
        setPermissionBlocked(true);
        setPermissionMessage(
          'Vendndodhja është e fikur në pajisje. Aktivizoje te Cilësimet për ta ndarë lokacionin me klientin.'
        );
        setCanOpenSettings(true);
        setTrackingActive(false);
      }
      return;
    }

    const { status: permStatus } = await Location.requestForegroundPermissionsAsync();
    if (permStatus !== Location.PermissionStatus.GRANTED) {
      if (mountedRef.current) {
        setPermissionBlocked(true);
        setPermissionMessage(
          'Pa leje për lokacionin, klienti nuk mund të të gjurmojë gjatë dërgesës. Porosia vazhdon normalisht.'
        );
        setCanOpenSettings(true);
        setTrackingActive(false);
      }
      return;
    }

    if (mountedRef.current) {
      setPermissionBlocked(false);
      setPermissionMessage(null);
      setCanOpenSettings(false);
    }
    await startGpsWatch();
  }, [simulationActive, startGpsWatch]);

  const showPermissionExplainer = useCallback(() => {
    if (permissionPromptedRef.current || stoppedRef.current || simulationActive) return;
    permissionPromptedRef.current = true;

    Alert.alert(
      'Ndaj lokacionin me klientin',
      'Gjatë dërgesës, klienti sheh vetëm pozicionin tënd të fundit kur porosia është në rrugë dhe aplikacioni është i hapur. Lokacioni nuk ruhet si historik.',
      [
        {
          text: 'Anulo',
          style: 'cancel',
          onPress: () => {
            if (mountedRef.current) {
              setPermissionBlocked(true);
              setPermissionMessage(
                'Gjurmimi nuk u aktivizua. Mund ta ndezësh nga Cilësimet nëse ndryshon mendje.'
              );
              setCanOpenSettings(true);
            }
          },
        },
        {
          text: 'Vazhdo',
          onPress: () => {
            void requestPermissionAndStart();
          },
        },
      ]
    );
  }, [requestPermissionAndStart, simulationActive]);

  const runSimulationStep = useCallback(async () => {
    if (
      !orderId ||
      !userId ||
      stoppedRef.current ||
      typeof deliveryLat !== 'number' ||
      typeof deliveryLng !== 'number' ||
      !Number.isFinite(deliveryLat) ||
      !Number.isFinite(deliveryLng)
    ) {
      stopTracking();
      return;
    }

    if (!simPosRef.current) {
      simPosRef.current = pikaFillimitSimulimi(deliveryLat, deliveryLng);
    }

    const cur = simPosRef.current;
    const next = hapiSimulimiDrejtQendres(cur.lat, cur.lng, deliveryLat, deliveryLng);
    if (!next) {
      await tryUpsert({
        latitude: deliveryLat,
        longitude: deliveryLng,
        heading: null,
        speed: null,
        accuracy: 10,
      });
      stopTracking();
      return;
    }

    simPosRef.current = next;
    await tryUpsert({
      latitude: next.lat,
      longitude: next.lng,
      heading: null,
      speed: 4,
      accuracy: 10,
    });
  }, [deliveryLat, deliveryLng, orderId, stopTracking, tryUpsert, userId]);

  const filloSimulimin = useCallback(() => {
    if (!__DEV__ || !shouldTrack) return;

    stoppedRef.current = false;
    lastUpsertAtRef.current = 0;
    permissionPromptedRef.current = true;
    clearWatcher();
    clearSimulation();
    setSimulationActive(true);
    setPermissionBlocked(false);
    setPermissionMessage(null);
    setCanOpenSettings(false);

    void activateKeepAwakeAsync(KEEP_AWAKE_TAG);
    void runSimulationStep();
    simTimerRef.current = setInterval(() => {
      void runSimulationStep();
    }, SIM_INTERVAL_MS);
    setTrackingActive(true);
  }, [clearSimulation, clearWatcher, runSimulationStep, shouldTrack]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!shouldTrack) {
      stoppedRef.current = true;
      clearWatcher();
      clearSimulation();
      stopKeepAwake();
      permissionPromptedRef.current = false;
      lastUpsertAtRef.current = 0;
      return;
    }

    stoppedRef.current = false;
    lastUpsertAtRef.current = 0;
    permissionPromptedRef.current = false;

    return () => {
      stoppedRef.current = true;
      clearWatcher();
      clearSimulation();
      stopKeepAwake();
    };
  }, [
    shouldTrack,
    orderId,
    userId,
    clearSimulation,
    clearWatcher,
    stopKeepAwake,
  ]);

  useEffect(() => {
    if (!shouldTrack || simulationActive) return;

    showPermissionExplainer();

    return () => {
      clearWatcher();
    };
  }, [shouldTrack, simulationActive, showPermissionExplainer, clearWatcher]);

  /** Korrieri mund ta japë lejen te Cilësimet; kur kthehet, gjurmimi nis pa e pyetur sërish. */
  useEffect(() => {
    if (!shouldTrack || !permissionBlocked || simulationActive) return;

    const subscription = AppState.addEventListener('change', async appState => {
      if (appState !== 'active') return;
      const servicesEnabled = await Location.hasServicesEnabledAsync();
      const { status: permStatus } = await Location.getForegroundPermissionsAsync();
      if (!servicesEnabled || permStatus !== Location.PermissionStatus.GRANTED) return;
      if (!mountedRef.current || stoppedRef.current) return;

      setPermissionBlocked(false);
      setPermissionMessage(null);
      setCanOpenSettings(false);
      await startGpsWatch();
    });

    return () => subscription.remove();
  }, [shouldTrack, permissionBlocked, simulationActive, startGpsWatch]);

  const state: CourierTrackingState = {
    trackingActive: shouldTrack && trackingActive,
    permissionBlocked: shouldTrack && permissionBlocked,
    permissionMessage: shouldTrack ? permissionMessage : null,
    canOpenSettings: shouldTrack && canOpenSettings,
  };

  if (__DEV__) {
    state.filloSimulimin = filloSimulimin;
  }

  return state;
}