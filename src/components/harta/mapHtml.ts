import {
  KOSOVA_DEFAULT_ZOOM,
  KOSOVA_MIN_ZOOM,
  kosovaBoundsLngLat,
  type LatLng,
} from '@/lib/lokacioni/kosova';

const MAPLIBRE_VERSION = '4.7.1';

export type MapHtmlConfig = {
  apiKey: string;
  isDark: boolean;
  center: { lng: number; lat: number };
  zoom?: number;
  selectedColor: string;
  clientColor: string;
  courierColor: string;
  selectedPin: LatLng | null;
  clientPin: LatLng | null;
  courierPin: LatLng | null;
  readOnly?: boolean;
};

function styleId(isDark: boolean): string {
  return isDark ? 'dark-matter' : 'osm-bright';
}

export function buildKosovaMapHtml(config: MapHtmlConfig): string {
  const bounds = kosovaBoundsLngLat();
  const zoom = config.zoom ?? KOSOVA_DEFAULT_ZOOM;
  const style = styleId(config.isDark);
  const styleUrl = `https://maps.geoapify.com/v1/styles/${style}/style.json?apiKey=${encodeURIComponent(config.apiKey)}`;

  const initial = JSON.stringify({
    bounds,
    center: [config.center.lng, config.center.lat],
    zoom,
    minZoom: KOSOVA_MIN_ZOOM,
    styleUrl,
    selectedColor: config.selectedColor,
    clientColor: config.clientColor,
    courierColor: config.courierColor,
    selectedPin: config.selectedPin,
    clientPin: config.clientPin,
    courierPin: config.courierPin,
    readOnly: !!config.readOnly,
  });

  return `<!DOCTYPE html>
<html lang="sq">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
  <link href="https://cdn.jsdelivr.net/npm/maplibre-gl@${MAPLIBRE_VERSION}/dist/maplibre-gl.css" rel="stylesheet" />
  <script src="https://cdn.jsdelivr.net/npm/maplibre-gl@${MAPLIBRE_VERSION}/dist/maplibre-gl.js"><\/script>
  <style>
    html, body { margin: 0; padding: 0; height: 100%; width: 100%; overflow: hidden; background: #1a1a1a; }
    #map { position: absolute; top: 0; left: 0; right: 0; bottom: 0; }
    .maplibregl-ctrl-attrib {
      font-size: 10px !important;
      max-width: 100% !important;
      background: rgba(255,255,255,0.85) !important;
    }
    .maplibregl-ctrl-attrib-inner { padding-bottom: env(safe-area-inset-bottom, 8px) !important; }
    .pin-marker { width: 32px; height: 40px; cursor: grab; }
    .pin-marker:active { cursor: grabbing; }
    .pin-marker svg { display: block; width: 32px; height: 40px; filter: drop-shadow(0 2px 4px rgba(0,0,0,0.35)); }
    .pin-static { cursor: default; }
    #custom-attrib {
      position: absolute;
      left: 0;
      bottom: 0;
      z-index: 2;
      padding: 4px 8px  calc(4px + env(safe-area-inset-bottom, 0px)) 8px;
      font-size: 10px;
      line-height: 1.3;
      color: #333;
      background: rgba(255,255,255,0.9);
      pointer-events: none;
    }
  </style>
</head>
<body>
  <div id="map"></div>
  <div id="custom-attrib">© OpenStreetMap contributors · Powered by Geoapify</div>
  <script>
    (function () {
      var cfg = ${initial};
      var map = null;
      var markers = { selected: null, client: null, courier: null };
      var courierAnimId = null;
      var loaded = false;
      var loadTimeoutId = null;

      function cancelCourierAnim() {
        if (courierAnimId != null) {
          cancelAnimationFrame(courierAnimId);
          courierAnimId = null;
        }
      }

      function easeInOut(t) {
        return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      }

      function moveCourierMarker(pin, durationMs) {
        if (!map || !pin || pin.lat == null || pin.lng == null) return;
        cancelCourierAnim();
        var target = { lat: pin.lat, lng: pin.lng };
        var dur = typeof durationMs === 'number' && durationMs > 0 ? durationMs : 2000;
        if (!markers.courier) {
          setMarker('courier', target, cfg.courierColor, false);
          cfg.courierPin = target;
          return;
        }
        var m = markers.courier;
        var start = m.getLngLat();
        var startLat = start.lat;
        var startLng = start.lng;
        var t0 = null;
        function step(ts) {
          if (t0 == null) t0 = ts;
          var p = Math.min(1, (ts - t0) / dur);
          var e = easeInOut(p);
          var lat = startLat + (target.lat - startLat) * e;
          var lng = startLng + (target.lng - startLng) * e;
          m.setLngLat([lng, lat]);
          if (p < 1) {
            courierAnimId = requestAnimationFrame(step);
          } else {
            courierAnimId = null;
            cfg.courierPin = target;
          }
        }
        courierAnimId = requestAnimationFrame(step);
      }

      function setCourierFromMsg(pin, animate, durationMs) {
        if (!pin || pin.lat == null || pin.lng == null) {
          cancelCourierAnim();
          clearMarker('courier');
          cfg.courierPin = null;
          return;
        }
        if (animate && markers.courier) {
          moveCourierMarker(pin, durationMs);
        } else {
          cancelCourierAnim();
          setMarker('courier', pin, cfg.courierColor, false);
          cfg.courierPin = pin;
        }
      }

      function post(obj) {
        if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
          window.ReactNativeWebView.postMessage(JSON.stringify(obj));
        }
      }

      function pinSvg(color) {
        return '<svg viewBox="0 0 32 40" xmlns="http://www.w3.org/2000/svg">' +
          '<path fill="' + color + '" stroke="#fff" stroke-width="1.5" d="M16 0C7.2 0 0 7.2 0 16c0 12 16 24 16 24s16-12 16-24C32 7.2 24.8 0 16 0z"/>' +
          '<circle cx="16" cy="16" r="6" fill="#fff"/></svg>';
      }

      function makeEl(color, draggable) {
        var el = document.createElement('div');
        el.className = 'pin-marker' + (draggable ? '' : ' pin-static');
        el.innerHTML = pinSvg(color);
        return el;
      }

      function clearMarker(key) {
        if (markers[key]) {
          markers[key].remove();
          markers[key] = null;
        }
      }

      function setMarker(key, pin, color, draggable) {
        clearMarker(key);
        if (!pin || pin.lat == null || pin.lng == null) return;
        var m = new maplibregl.Marker({ element: makeEl(color, draggable), draggable: !!draggable })
          .setLngLat([pin.lng, pin.lat])
          .addTo(map);
        if (draggable) {
          m.on('dragend', function () {
            var ll = m.getLngLat();
            post({ type: 'pinMove', lat: ll.lat, lng: ll.lng });
          });
        }
        markers[key] = m;
      }

      function applyMarkers(data) {
        if (!map) return;
        var sel = data.selectedPin !== undefined ? data.selectedPin : cfg.selectedPin;
        var cli = data.clientPin !== undefined ? data.clientPin : cfg.clientPin;
        var cour = data.courierPin !== undefined ? data.courierPin : cfg.courierPin;
        if (cfg.readOnly) {
          clearMarker('selected');
        } else {
          setMarker('selected', sel, cfg.selectedColor, true);
        }
        setMarker('client', cli, cfg.clientColor, false);
        var animateCour = !!data.animateCourier;
        if (cour) {
          setCourierFromMsg(cour, animateCour, data.courierDurationMs);
        } else {
          setCourierFromMsg(null, false);
        }
      }

      function clearLoadTimeout() {
        if (loadTimeoutId != null) {
          clearTimeout(loadTimeoutId);
          loadTimeoutId = null;
        }
      }

      function initMap() {
        try {
          loadTimeoutId = setTimeout(function () {
            if (!loaded) {
              post({ type: 'error', message: 'timeout' });
            }
          }, 15000);

          map = new maplibregl.Map({
            container: 'map',
            style: cfg.styleUrl,
            center: cfg.center,
            zoom: cfg.zoom,
            minZoom: cfg.minZoom,
            maxBounds: cfg.bounds,
            attributionControl: true,
          });
          map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
          map.on('load', function () {
            loaded = true;
            clearLoadTimeout();
            applyMarkers({});
            post({ type: 'ready' });
          });
          if (!cfg.readOnly) {
            map.on('click', function (ev) {
              var ll = ev.lngLat;
              cfg.selectedPin = { lat: ll.lat, lng: ll.lng };
              setMarker('selected', cfg.selectedPin, cfg.selectedColor, true);
              post({ type: 'pinMove', lat: ll.lat, lng: ll.lng });
            });
          }
          // Pllakat e pangarkuara nuk e mbyllin hartën; mosngarkimi i plotë e kap kohëmatësi 15 s.
          map.on('error', function () {});
        } catch (err) {
          clearLoadTimeout();
          post({ type: 'error', message: String(err) });
        }
      }

      window.handleRNMessage = function (raw) {
        try {
          var msg = typeof raw === 'string' ? JSON.parse(raw) : raw;
          if (!msg || !msg.type) return;
          if (msg.type === 'setMarkers') {
            if (msg.selectedPin !== undefined) cfg.selectedPin = msg.selectedPin;
            if (msg.clientPin !== undefined) cfg.clientPin = msg.clientPin;
            if (msg.courierPin !== undefined) cfg.courierPin = msg.courierPin;
            applyMarkers(msg);
          }
          if (msg.type === 'setCourierPin') {
            setCourierFromMsg(
              msg.lat != null && msg.lng != null ? { lat: msg.lat, lng: msg.lng } : null,
              !!msg.animate,
              msg.durationMs
            );
          }
          if (msg.type === 'setTheme' && msg.styleUrl && map) {
            cfg.styleUrl = msg.styleUrl;
            map.setStyle(msg.styleUrl);
            map.once('style.load', function () { applyMarkers({}); });
          }
          if (msg.type === 'flyTo' && map && msg.lat != null && msg.lng != null) {
            var zoom = typeof msg.zoom === 'number' ? msg.zoom : 14;
            map.flyTo({ center: [msg.lng, msg.lat], zoom: zoom });
            if (!cfg.readOnly) {
              cfg.selectedPin = { lat: msg.lat, lng: msg.lng };
              setMarker('selected', cfg.selectedPin, cfg.selectedColor, true);
            }
          }
        } catch (e) {}
      };

      document.addEventListener('message', function (ev) {
        window.handleRNMessage(ev.data);
      });
      window.addEventListener('message', function (ev) {
        window.handleRNMessage(ev.data);
      });

      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initMap);
      } else {
        initMap();
      }
    })();
  <\/script>
</body>
</html>`;
}

export function geoapifyStyleUrl(apiKey: string, isDark: boolean): string {
  const style = styleId(isDark);
  return `https://maps.geoapify.com/v1/styles/${style}/style.json?apiKey=${encodeURIComponent(apiKey)}`;
}