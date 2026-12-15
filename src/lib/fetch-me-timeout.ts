const AFIAT_MS_STANDARD = 9_000;

export function fetchMeTimeout(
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

  return fetch(input, { ...init, signal: controller.signal }).finally(() => clearTimeout(id));
}