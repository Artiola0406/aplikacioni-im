import { fetchMeTimeout } from '@/lib/fetch-me-timeout';
import { isInKosovo, kosovaRectFilter } from '@/lib/lokacioni/kosova';

export type GeocodingResult = {
  formatted: string;
  lat: number;
  lng: number;
  addressLine1?: string;
  addressLine2?: string;
  countryCode?: string;
};

const AUTOCOMPLETE_DEBOUNCE_MS = 600;
const AUTOCOMPLETE_MIN_CHARS = 3;
const AUTOCOMPLETE_LIMIT = 5;
const COORD_CACHE_DECIMALS = 5;

const autocompleteCache = new Map<string, GeocodingResult[]>();
const reverseCache = new Map<string, GeocodingResult>();

let searchRequestId = 0;
let searchDebounceTimer: ReturnType<typeof setTimeout> | null = null;

type GeoapifyProperties = {
  lat?: number;
  lon?: number;
  formatted?: string;
  address_line1?: string;
  address_line2?: string;
  country_code?: string;
};

type GeoapifyFeature = {
  properties?: GeoapifyProperties;
};

type GeoapifyJsonResponse = {
  results?: GeoapifyProperties[];
  features?: GeoapifyFeature[];
};

export function getGeoapifyApiKey(): string {
  const key = process.env.EXPO_PUBLIC_GEOAPIFY_API_KEY?.trim();
  if (!key) {
    throw new Error('Mungon çelësi i Geoapify. Shto EXPO_PUBLIC_GEOAPIFY_API_KEY në .env.local.');
  }
  return key;
}

function roundCoord(value: number): number {
  const factor = 10 ** COORD_CACHE_DECIMALS;
  return Math.round(value * factor) / factor;
}

function coordCacheKey(lat: number, lng: number): string {
  return `${roundCoord(lat)},${roundCoord(lng)}`;
}

function propsToResult(props: GeoapifyProperties): GeocodingResult | null {
  const lat = props.lat;
  const lon = props.lon;
  if (lat == null || lon == null || !Number.isFinite(lat) || !Number.isFinite(lon)) {
    return null;
  }
  if (!isInKosovo(lat, lon)) {
    return null;
  }
  const countryCode = props.country_code?.toLowerCase();
  if (countryCode && countryCode !== 'xk') {
    if (__DEV__) {
      console.warn(
        `[Geoapify] country_code="${props.country_code}" për pikë brenda kufirit të Kosovës; pranohet sipas rect.`
      );
    }
  }
  return {
    formatted: props.formatted?.trim() || '',
    lat,
    lng: lon,
    addressLine1: props.address_line1?.trim(),
    addressLine2: props.address_line2?.trim(),
    countryCode: props.country_code,
  };
}

function extractPropertiesList(data: GeoapifyJsonResponse): GeoapifyProperties[] {
  if (Array.isArray(data.results)) {
    return data.results;
  }
  if (Array.isArray(data.features)) {
    return data.features.map(f => f.properties ?? {});
  }
  return [];
}

const NETWORK_ERROR_MESSAGE =
  'Nuk ka lidhje me internetin. Kontrollo rrjetin dhe provo përsëri.';
const SERVICE_ERROR_MESSAGE = 'Shërbimi i adresave nuk u përgjigj. Provo përsëri.';

async function fetchGeoapify(path: string, params: Record<string, string>): Promise<GeoapifyJsonResponse> {
  const apiKey = getGeoapifyApiKey();
  const url = new URL(`https://api.geoapify.com/v1/${path}`);
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, v);
  }
  url.searchParams.set('apiKey', apiKey);

  try {
    const res = await fetchMeTimeout(url.toString());
    if (!res.ok) {
      throw new Error(SERVICE_ERROR_MESSAGE);
    }
    return (await res.json()) as GeoapifyJsonResponse;
  } catch (err) {
    if (err instanceof Error && err.message === SERVICE_ERROR_MESSAGE) {
      throw err;
    }
    throw new Error(NETWORK_ERROR_MESSAGE);
  }
}

async function autocompleteOnce(text: string, filter: string): Promise<GeocodingResult[]> {
  const data = await fetchGeoapify('geocode/autocomplete', {
    text,
    lang: 'sq',
    limit: String(AUTOCOMPLETE_LIMIT),
    format: 'json',
    filter,
  });
  const mapped = extractPropertiesList(data)
    .map(propsToResult)
    .filter((r): r is GeocodingResult => r != null && r.formatted.length > 0);
  return mapped;
}

async function searchAddressImmediate(text: string): Promise<GeocodingResult[]> {
  const trimmed = text.trim();
  if (trimmed.length < AUTOCOMPLETE_MIN_CHARS) {
    return [];
  }

  const cacheKey = trimmed.toLocaleLowerCase('sq');
  const cached = autocompleteCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  let results = await autocompleteOnce(trimmed, 'countrycode:xk');
  if (results.length === 0) {
    results = await autocompleteOnce(trimmed, kosovaRectFilter());
  }

  autocompleteCache.set(cacheKey, results);
  return results;
}

/**
 * Autocomplete adrese me debounce 600 ms (latest-wins).
 */
export function searchAddress(text: string): Promise<GeocodingResult[]> {
  const trimmed = text.trim();
  if (trimmed.length < AUTOCOMPLETE_MIN_CHARS) {
    return Promise.resolve([]);
  }

  const requestId = ++searchRequestId;

  return new Promise((resolve, reject) => {
    if (searchDebounceTimer) {
      clearTimeout(searchDebounceTimer);
    }
    searchDebounceTimer = setTimeout(() => {
      void searchAddressImmediate(trimmed)
        .then(results => {
          if (requestId !== searchRequestId) {
            resolve([]);
            return;
          }
          resolve(results);
        })
        .catch(err => {
          if (requestId !== searchRequestId) {
            resolve([]);
            return;
          }
          reject(err);
        });
    }, AUTOCOMPLETE_DEBOUNCE_MS);
  });
}

const OUTSIDE_KOSOVO_MESSAGE = 'Lokacioni është jashtë Kosovës';
const ADDRESS_NOT_FOUND_MESSAGE =
  'Nuk u gjet adresë për këtë pikë. Lëvize pak shenjën ose kërko adresën.';

export async function reverseGeocode(lat: number, lng: number): Promise<GeocodingResult> {
  if (!isInKosovo(lat, lng)) {
    throw new Error(OUTSIDE_KOSOVO_MESSAGE);
  }

  const cacheKey = coordCacheKey(lat, lng);
  const cached = reverseCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  const data = await fetchGeoapify('geocode/reverse', {
    lat: String(lat),
    lon: String(lng),
    lang: 'sq',
    limit: '1',
    format: 'json',
  });

  const props = extractPropertiesList(data)[0];
  if (!props) {
    throw new Error(ADDRESS_NOT_FOUND_MESSAGE);
  }

  const propsLat = props.lat;
  const propsLon = props.lon;
  if (
    propsLat == null ||
    propsLon == null ||
    !Number.isFinite(propsLat) ||
    !Number.isFinite(propsLon)
  ) {
    throw new Error(ADDRESS_NOT_FOUND_MESSAGE);
  }

  if (!isInKosovo(propsLat, propsLon)) {
    throw new Error(OUTSIDE_KOSOVO_MESSAGE);
  }

  const result = propsToResult(props);
  if (!result || !result.formatted.length) {
    throw new Error(ADDRESS_NOT_FOUND_MESSAGE);
  }

  reverseCache.set(cacheKey, result);
  return result;
}
