import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  StyleSheet,
  useColorScheme,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import WebView, { type WebViewMessageEvent } from 'react-native-webview';

import ErrorState from '@/components/ui/ErrorState';
import LoadingState from '@/components/ui/LoadingState';
import { useConnectivity } from '@/hooks/useConnectivity';
import { getGeoapifyApiKey } from '@/lib/lokacioni/geoapify';
import { KOSOVA_CENTER } from '@/lib/lokacioni/kosova';
import type { LatLng } from '@/lib/lokacioni/kosova';
import { useTheme } from '@/theme';

import { buildKosovaMapHtml, geoapifyStyleUrl } from './mapHtml';

export type KosovaMapProps = {
  selectedPin?: LatLng | null;
  clientPin?: LatLng | null;
  courierPin?: LatLng | null;
  flyToTarget?: LatLng | null;
  flyToZoom?: number;
  onPinMove?: (lat: number, lng: number) => void;
  onMapReady?: () => void;
  readOnly?: boolean;
  style?: StyleProp<ViewStyle>;
};

type MapLoadState = 'loading' | 'ready' | 'error';

export default function KosovaMap({
  selectedPin = null,
  clientPin = null,
  courierPin = null,
  flyToTarget = null,
  flyToZoom = 14,
  onPinMove,
  onMapReady,
  readOnly = false,
  style,
}: KosovaMapProps) {
  const theme = useTheme();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const { isOnline, refresh } = useConnectivity();
  const webRef = useRef<WebView>(null);
  const courierHadPinRef = useRef(false);

  const [loadState, setLoadState] = useState<MapLoadState>('loading');
  const [retryCount, setRetryCount] = useState(0);
  const [readyCount, setReadyCount] = useState(0);

  const apiKey = useMemo(() => {
    try {
      return getGeoapifyApiKey();
    } catch {
      return null;
    }
  }, []);

  const html = useMemo(() => {
    if (!apiKey) return '';
    void retryCount;
    return buildKosovaMapHtml({
      apiKey,
      isDark: colorScheme === 'dark',
      center: KOSOVA_CENTER,
      selectedColor: theme.primary,
      clientColor: theme.accent,
      courierColor: theme.success,
      selectedPin: null,
      clientPin: null,
      courierPin: null,
      readOnly,
    });
  }, [apiKey, colorScheme, theme.primary, theme.accent, theme.success, retryCount, readOnly]);

  const postToWebView = useCallback((payload: object) => {
    const script = `(function(){ if (window.handleRNMessage) { window.handleRNMessage(${JSON.stringify(payload)}); } })(); true;`;
    webRef.current?.injectJavaScript(script);
  }, []);

  useEffect(() => {
    if (loadState !== 'ready' || !apiKey) return;
    postToWebView({
      type: 'setMarkers',
      selectedPin,
      clientPin,
    });
  }, [selectedPin, clientPin, loadState, readyCount, apiKey, postToWebView]);

  useEffect(() => {
    if (loadState !== 'ready' || !apiKey) return;
    if (!courierPin) {
      courierHadPinRef.current = false;
      postToWebView({ type: 'setCourierPin', lat: null, lng: null, animate: false });
      return;
    }
    const animate = courierHadPinRef.current;
    courierHadPinRef.current = true;
    postToWebView({
      type: 'setCourierPin',
      lat: courierPin.lat,
      lng: courierPin.lng,
      animate,
      durationMs: 2200,
    });
  }, [courierPin, loadState, readyCount, apiKey, postToWebView]);

  useEffect(() => {
    if (loadState !== 'ready' || !apiKey) return;
    postToWebView({
      type: 'setTheme',
      styleUrl: geoapifyStyleUrl(apiKey, isDark),
    });
  }, [isDark, loadState, readyCount, apiKey, postToWebView]);

  useEffect(() => {
    if (loadState !== 'ready' || !apiKey || !flyToTarget) return;
    postToWebView({
      type: 'flyTo',
      lat: flyToTarget.lat,
      lng: flyToTarget.lng,
      zoom: flyToZoom,
    });
  }, [flyToTarget, flyToZoom, loadState, readyCount, apiKey, postToWebView]);

  const onMessage = useCallback(
    (event: WebViewMessageEvent) => {
      try {
        const msg = JSON.parse(event.nativeEvent.data) as {
          type: string;
          lat?: number;
          lng?: number;
        };
        if (msg.type === 'ready') {
          courierHadPinRef.current = false;
          setLoadState('ready');
          setReadyCount(c => c + 1);
          onMapReady?.();
        } else if (msg.type === 'pinMove' && msg.lat != null && msg.lng != null) {
          onPinMove?.(msg.lat, msg.lng);
        } else if (msg.type === 'error') {
          setLoadState('error');
        }
      } catch {
        setLoadState('error');
      }
    },
    [onMapReady, onPinMove]
  );

  const handleRetry = useCallback(() => {
    void refresh();
    setLoadState('loading');
    setRetryCount(c => c + 1);
  }, [refresh]);

  if (!apiKey) {
    return (
      <View style={[styles.container, style]}>
        <ErrorState
          title="Harta nuk është konfiguruar"
          message="Mungon çelësi i Geoapify. Shto EXPO_PUBLIC_GEOAPIFY_API_KEY në .env.local."
        />
      </View>
    );
  }

  if (!isOnline && loadState !== 'ready') {
    return (
      <View style={[styles.container, style]}>
        <ErrorState
          title="Pa lidhje interneti"
          message="Harta kërkon internet për të ngarkuar."
          onRetry={handleRetry}
        />
      </View>
    );
  }

  if (loadState === 'error') {
    return (
      <View style={[styles.container, style]}>
        <ErrorState
          title="Harta nuk u ngarkua"
          message="Kontrollo lidhjen dhe provo përsëri."
          onRetry={handleRetry}
        />
      </View>
    );
  }

  return (
    <View style={[styles.container, style]}>
      {/* @ts-expect-error WebView props union në RN 0.88 */}
      <WebView
        key={retryCount}
        ref={webRef}
        source={{ html }}
        style={styles.webview}
        originWhitelist={['*']}
        javaScriptEnabled
        domStorageEnabled
        scrollEnabled={false}
        onMessage={onMessage}
        onError={() => setLoadState('error')}
        onHttpError={() => setLoadState('error')}
      />
      {loadState === 'loading' ? (
        <View style={[styles.loadingOverlay, { backgroundColor: theme.background }]}>
          <LoadingState label="Po ngarkohet harta..." />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, minHeight: 200, overflow: 'hidden' },
  webview: { flex: 1, backgroundColor: 'transparent' },
  loadingOverlay: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'center',
    alignItems: 'center',
  },
});