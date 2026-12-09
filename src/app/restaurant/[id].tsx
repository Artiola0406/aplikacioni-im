import { Redirect } from 'expo-router';

/** Rruga legacy — menuja është në tab-in kryesor. */
export default function RestaurantLegacyRedirect() {
  return <Redirect href="/(tabs)/home" />;
}