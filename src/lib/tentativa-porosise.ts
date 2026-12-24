import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Tentativa e fundit e checkout-it. Çelësi mbetet i njëjtë derisa porosia të regjistrohet,
 * edhe nëse mbyllet ekrani ose aplikacioni, që një riprovim të mos krijojë porosi të dyfishtë.
 */
export type TentativaPorosise = {
  key: string;
  /** Kërkesa u nis, por përgjigjja nuk dihet (p.sh. u ndërpre interneti). */
  pezull: boolean;
};

const PREFIKSI = '@porosia/tentativa-porosise-v1:';

const neMemorie = new Map<string, TentativaPorosise>();

function createIdempotencyKey(): string {
  const cryptoApi = globalThis.crypto;
  if (typeof cryptoApi?.randomUUID === 'function') {
    return cryptoApi.randomUUID();
  }

  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, character => {
    const random = Math.floor(Math.random() * 16);
    const value = character === 'x' ? random : (random & 0x3) | 0x8;
    return value.toString(16);
  });
}

export function krijoTentativen(): TentativaPorosise {
  return { key: createIdempotencyKey(), pezull: false };
}

export async function lexoTentativen(userId: string): Promise<TentativaPorosise | null> {
  const ruajtur = neMemorie.get(userId);
  if (ruajtur) return ruajtur;

  try {
    const raw = await AsyncStorage.getItem(PREFIKSI + userId);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<TentativaPorosise> | null;
    if (typeof parsed?.key !== 'string' || !parsed.key) return null;
    const tentativa = { key: parsed.key, pezull: parsed.pezull === true };
    neMemorie.set(userId, tentativa);
    return tentativa;
  } catch {
    return null;
  }
}

export async function ruajTentativen(userId: string, tentativa: TentativaPorosise): Promise<void> {
  neMemorie.set(userId, tentativa);
  try {
    await AsyncStorage.setItem(PREFIKSI + userId, JSON.stringify(tentativa));
  } catch {
    // mbetet në memorie për këtë hapje të aplikacionit
  }
}

export async function fshiTentativen(userId: string): Promise<void> {
  neMemorie.delete(userId);
  try {
    await AsyncStorage.removeItem(PREFIKSI + userId);
  } catch {
    // serveri kthen porosinë ekzistuese nëse çelësi ripërdoret
  }
}
