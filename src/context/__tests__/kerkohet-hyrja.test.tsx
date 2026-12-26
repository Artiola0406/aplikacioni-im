import { act } from 'react';
import { createRoot } from 'test-renderer';

import { useKerkohetHyrja } from '@/hooks/useKerkohetHyrja';

let mockSesioni = { isAuthenticated: false, loading: false };

jest.mock('@/context/auth-context', () => ({ useAuth: () => mockSesioni }));

let hyrja: ReturnType<typeof useKerkohetHyrja>;

function Vezhguesi({ kap }: { kap: (vlera: ReturnType<typeof useKerkohetHyrja>) => void }) {
  kap(useKerkohetHyrja());
  return null;
}

async function provoShtimin(gjendja: typeof mockSesioni): Promise<boolean> {
  mockSesioni = gjendja;
  const root = createRoot();
  await act(async () => {
    root.render(
      <Vezhguesi
        kap={vlera => {
          hyrja = vlera;
        }}
      />
    );
  });
  let lejuar = false;
  await act(async () => {
    lejuar = hyrja.lejohet();
  });
  return lejuar;
}

describe('useKerkohetHyrja', () => {
  it('vizitori nuk mund të shtojë dhe i hapet fleta e hyrjes', async () => {
    expect(await provoShtimin({ isAuthenticated: false, loading: false })).toBe(false);
    expect(hyrja.fletaEHapur).toBe(true);
  });

  it('sa ngarkohet sesioni, shtimi pret pa e hapur fletën', async () => {
    expect(await provoShtimin({ isAuthenticated: false, loading: true })).toBe(false);
    expect(hyrja.fletaEHapur).toBe(false);
  });

  it('klienti i kyçur shton', async () => {
    expect(await provoShtimin({ isAuthenticated: true, loading: false })).toBe(true);
    expect(hyrja.fletaEHapur).toBe(false);
  });
});
