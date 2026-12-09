import { Redirect } from 'expo-router';

/** Rruga e vjetër — ridrejtim te forma e administratorit. */
export default function ShtoProduktRedirect() {
  return <Redirect href="/(admin)/(panel)/shto-produkt" />;
}