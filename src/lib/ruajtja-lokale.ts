import AsyncStorage from '@react-native-async-storage/async-storage';

/** Kopjet e fundit nga serveri, që aplikacioni të hapet edhe pa internet. */
export const CELESI_PROFILIT = 'porosia:profili';
export const CELESI_MENUSE = 'porosia:menuja';
export const CELESI_RESTORANTIT = 'porosia:restoranti';

export async function ruajLokalisht(celesi: string, vlera: unknown): Promise<void> {
  try {
    await AsyncStorage.setItem(celesi, JSON.stringify(vlera));
  } catch (error) {
    if (__DEV__) console.warn('[ruajtja-lokale]', celesi, error);
  }
}

export async function lexoLokalisht<T>(celesi: string): Promise<T | null> {
  try {
    const teksti = await AsyncStorage.getItem(celesi);
    return teksti ? (JSON.parse(teksti) as T) : null;
  } catch (error) {
    if (__DEV__) console.warn('[ruajtja-lokale]', celesi, error);
    return null;
  }
}

export async function fshijLokalisht(celesi: string): Promise<void> {
  try {
    await AsyncStorage.removeItem(celesi);
  } catch (error) {
    if (__DEV__) console.warn('[ruajtja-lokale]', celesi, error);
  }
}
