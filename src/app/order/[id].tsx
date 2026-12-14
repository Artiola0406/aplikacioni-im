import { Redirect, useLocalSearchParams } from 'expo-router';
import type { Href } from 'expo-router';

function normalizeId(raw: string | string[] | undefined): string | undefined {
  if (raw === undefined) return undefined;
  return Array.isArray(raw) ? raw[0] : raw;
}

/** Ridrejtim për lidhje të vjetra `/order/:id` (p.sh. pas checkout). */
export default function LegacyOrderRedirect() {
  const { id: idParam } = useLocalSearchParams<{ id: string | string[] }>();
  const id = normalizeId(idParam);
  if (!id) {
    return <Redirect href="/(tabs)/orders" />;
  }
  return <Redirect href={`/(tabs)/orders/${id}` as Href} />;
}