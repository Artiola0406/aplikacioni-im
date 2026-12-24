const AFIAT_MS_STANDARD = 9_000;
const STATUSET_PA_TRUP = [204, 205, 304];

/**
 * Afati mbulon edhe leximin e trupit. `fetch` i Expo-s kthehet sapo vijnë header-at; po të ndalej
 * kohëmatësi aty, një përgjigje e ndërprerë do ta linte ekranin në ngarkim pa fund.
 */
export async function fetchMeTimeout(
  input: RequestInfo | URL,
  init?: RequestInit,
  timeoutMs: number = AFIAT_MS_STANDARD
): Promise<Response> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  const signal = init?.signal;

  if (signal) {
    if (signal.aborted) controller.abort();
    else signal.addEventListener('abort', () => controller.abort(), { once: true });
  }

  try {
    const response = await fetch(input, { ...init, signal: controller.signal });
    const text = await response.text();
    return new Response(STATUSET_PA_TRUP.includes(response.status) ? null : text, {
      status: response.status,
      statusText: response.statusText,
      headers: response.headers,
    });
  } finally {
    clearTimeout(id);
  }
}
