const mockRuajtja = new Map<string, string>();

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(async (celesi: string) => mockRuajtja.get(celesi) ?? null),
    setItem: jest.fn(async (celesi: string, vlera: string) => {
      mockRuajtja.set(celesi, vlera);
    }),
    removeItem: jest.fn(async (celesi: string) => {
      mockRuajtja.delete(celesi);
    }),
  },
}));

const PREFIKSI = '@porosia/tentativa-porosise-v1:';
const FORMATI_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

let tentativat: typeof import('@/lib/tentativa-porosise');
let ruajtja: typeof import('@react-native-async-storage/async-storage').default;

/** Si mbyllja e aplikacionit: memoria zbrazet, AsyncStorage mbetet. */
function rihapAplikacionin() {
  jest.resetModules();
  tentativat = jest.requireActual('@/lib/tentativa-porosise');
  ruajtja = jest.requireMock('@react-native-async-storage/async-storage').default;
}

beforeEach(() => {
  mockRuajtja.clear();
  rihapAplikacionin();
});

describe('krijoTentativen', () => {
  const cryptoFillestar = globalThis.crypto;

  function vendosCrypto(vlera: unknown) {
    Object.defineProperty(globalThis, 'crypto', { value: vlera, configurable: true });
  }

  afterEach(() => vendosCrypto(cryptoFillestar));

  test('përdor randomUUID kur ekziston', () => {
    vendosCrypto({ randomUUID: () => 'uuid-nga-pajisja' });
    expect(tentativat.krijoTentativen()).toEqual({ key: 'uuid-nga-pajisja', pezull: false });
  });

  test('pa randomUUID çelësi ka formatin UUID v4', () => {
    vendosCrypto(undefined);
    expect(tentativat.krijoTentativen().key).toMatch(FORMATI_UUID);
  });

  test('dy tentativa kanë çelësa të ndryshëm', () => {
    vendosCrypto(undefined);
    expect(tentativat.krijoTentativen().key).not.toBe(tentativat.krijoTentativen().key);
  });
});

describe('çelësi i tentativës', () => {
  test('pa tentativë të ruajtur kthehet null', async () => {
    expect(await tentativat.lexoTentativen('u1')).toBeNull();
  });

  test('riprovimi merr të njëjtin çelës', async () => {
    await tentativat.ruajTentativen('u1', { key: 'k1', pezull: true });
    expect(await tentativat.lexoTentativen('u1')).toEqual({ key: 'k1', pezull: true });
    expect(await tentativat.lexoTentativen('u1')).toEqual({ key: 'k1', pezull: true });
  });

  test('mbetet pas mbylljes së aplikacionit', async () => {
    await tentativat.ruajTentativen('u1', { key: 'k1', pezull: true });
    rihapAplikacionin();
    expect(await tentativat.lexoTentativen('u1')).toEqual({ key: 'k1', pezull: true });
  });

  test('përgjigjja me gabim e heq pezullimin, çelësi mbetet', async () => {
    await tentativat.ruajTentativen('u1', { key: 'k1', pezull: true });
    await tentativat.ruajTentativen('u1', { key: 'k1', pezull: false });
    rihapAplikacionin();
    expect(await tentativat.lexoTentativen('u1')).toEqual({ key: 'k1', pezull: false });
  });

  test('secili përdorues ka tentativën e vet', async () => {
    await tentativat.ruajTentativen('u1', { key: 'k1', pezull: true });
    await tentativat.ruajTentativen('u2', { key: 'k2', pezull: false });
    await tentativat.fshiTentativen('u2');
    rihapAplikacionin();
    expect(await tentativat.lexoTentativen('u1')).toEqual({ key: 'k1', pezull: true });
    expect(await tentativat.lexoTentativen('u2')).toBeNull();
  });

  test('pas fshirjes nuk kthehet, as pas rihapjes', async () => {
    await tentativat.ruajTentativen('u1', { key: 'k1', pezull: true });
    await tentativat.fshiTentativen('u1');
    expect(await tentativat.lexoTentativen('u1')).toBeNull();
    rihapAplikacionin();
    expect(await tentativat.lexoTentativen('u1')).toBeNull();
  });
});

describe('ruajtja e dëmtuar ose e padisponueshme', () => {
  test.each(['jo json{', '', 'null', '42', '{}', '{"key":""}', '{"key":5}'])(
    'vlera %p jep null',
    async vlera => {
      mockRuajtja.set(`${PREFIKSI}u1`, vlera);
      expect(await tentativat.lexoTentativen('u1')).toBeNull();
    }
  );

  test('pezull i pavlefshëm lexohet si false', async () => {
    mockRuajtja.set(`${PREFIKSI}u1`, '{"key":"k1","pezull":"po"}');
    expect(await tentativat.lexoTentativen('u1')).toEqual({ key: 'k1', pezull: false });
  });

  test('gabimi i leximit jep null', async () => {
    jest.mocked(ruajtja.getItem).mockRejectedValueOnce(new Error('lexim'));
    expect(await tentativat.lexoTentativen('u1')).toBeNull();
  });

  test('kur ruajtja dështon, çelësi mbetet në memorie', async () => {
    jest.mocked(ruajtja.setItem).mockRejectedValueOnce(new Error('shkrim'));
    await tentativat.ruajTentativen('u1', { key: 'k1', pezull: true });
    expect(await tentativat.lexoTentativen('u1')).toEqual({ key: 'k1', pezull: true });
  });

  test('kur fshirja dështon, memoria pastrohet pa gabim', async () => {
    await tentativat.ruajTentativen('u1', { key: 'k1', pezull: true });
    jest.mocked(ruajtja.removeItem).mockRejectedValueOnce(new Error('fshirje'));
    await expect(tentativat.fshiTentativen('u1')).resolves.toBeUndefined();
    mockRuajtja.clear();
    expect(await tentativat.lexoTentativen('u1')).toBeNull();
  });
});
