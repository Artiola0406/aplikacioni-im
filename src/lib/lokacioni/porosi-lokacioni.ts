import type { LatLng } from '@/lib/lokacioni/kosova';
import type { OrderStatus } from '@/types';

export function getDeliveryCoords(lat?: number | null, lng?: number | null): LatLng | null {
  if (
    typeof lat !== 'number' ||
    typeof lng !== 'number' ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lng)
  ) {
    return null;
  }
  return { lat, lng };
}

export function courierShouldShowLocationCard(
  order: { courier_id?: string | null; status: OrderStatus },
  userId: string | undefined
): boolean {
  if (!userId || order.courier_id !== userId) return false;
  if (order.status === 'delivered' || order.status === 'cancelled') return false;
  return true;
}