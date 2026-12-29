import { fetchMeRiprovim } from '@/lib/fetch-me-timeout';
import { formatoGabiminSupabaseNgaMesazhi, MESAZH_PA_PERGJIGJE } from '@/lib/supabase-errors';

const fetchReal = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = fetchReal;
});

describe('kërkesat e rrjetit', () => {
  it('ndërprerja nga fetch i Expo-s nuk quhet «pa internet»', () => {
    expect(formatoGabiminSupabaseNgaMesazhi('fetch failed: Fetch request has been canceled')).toBe(
      MESAZH_PA_PERGJIGJE
    );
  });

  it('leximi provohet edhe një herë', async () => {
    const mock = jest
      .fn()
      .mockRejectedValueOnce(new Error('fetch failed'))
      .mockResolvedValueOnce(new Response('[]', { status: 200 }));
    globalThis.fetch = mock;

    const response = await fetchMeRiprovim('https://shembull.test');

    expect(response.status).toBe(200);
    expect(mock).toHaveBeenCalledTimes(2);
  });

  it('shkrimi nuk përsëritet', async () => {
    const mock = jest.fn().mockRejectedValue(new Error('fetch failed'));
    globalThis.fetch = mock;

    await expect(fetchMeRiprovim('https://shembull.test', { method: 'POST' })).rejects.toThrow(
      'fetch failed'
    );
    expect(mock).toHaveBeenCalledTimes(1);
  });
});
