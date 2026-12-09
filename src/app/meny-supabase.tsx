import { Redirect } from 'expo-router';

/** Alias legacy — menuja Supabase është në home. */
export default function MenySupabaseLegacyRedirect() {
  return <Redirect href="/(tabs)/home" />;
}