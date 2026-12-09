import { Redirect } from 'expo-router';

/** Ekrani i vjetër testues — ridrejtim te menyja publike. */
export default function SupabaseMenuLegacyRedirect() {
  return <Redirect href="/(tabs)/menu" />;
}