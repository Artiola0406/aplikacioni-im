import { Alert, Linking } from 'react-native';

export async function openInGoogleMaps(lat: number, lng: number): Promise<void> {
  const url = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
  try {
    const can = await Linking.canOpenURL(url);
    if (!can) {
      Alert.alert('Nuk u hap', 'Google Maps nuk mund të hapet nga kjo pajisje.');
      return;
    }
    await Linking.openURL(url);
  } catch {
    Alert.alert('Nuk u hap', 'Google Maps nuk mund të hapet nga kjo pajisje.');
  }
}