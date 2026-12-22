import { Alert } from 'react-native';
import { openBrowserAsync, WebBrowserPresentationStyle } from 'expo-web-browser';

import { PRIVACY_POLICY_URL } from '@/config/legal';

/** Hap politikën e privatësisë në shfletuesin në-app (ose tab të ri në web). */
export async function hapPolitikenEPrivatesise(): Promise<void> {
  try {
    const result = await openBrowserAsync(PRIVACY_POLICY_URL, {
      presentationStyle: WebBrowserPresentationStyle.AUTOMATIC,
    });
    if (result.type === 'cancel' || result.type === 'dismiss') {
      return;
    }
  } catch {
    Alert.alert(
      'Nuk u hap lidhja',
      'Politika e privatësisë nuk mund të hapet nga kjo pajisje. Kontrollo lidhjen me internetin dhe provo përsëri.'
    );
  }
}