import type { LatLng } from '@/lib/lokacioni/kosova';
import type { FulfillmentType, OrderStatus } from '@/types';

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

export function mundTeGjurmojePorosine(order: {
  status: OrderStatus;
  fulfillment_type: FulfillmentType;
  delivery_lat?: number | null;
  delivery_lng?: number | null;
}): boolean {
  if (order.fulfillment_type !== 'delivery') return false;
  if (order.status !== 'on_the_way') return false;
  return getDeliveryCoords(order.delivery_lat, order.delivery_lng) !== null;
}

export function courierShouldShowLocationCard(
  order: { courier_id?: string | null; status: OrderStatus },
  userId: string | undefined
): boolean {
  if (!userId || order.courier_id !== userId) return false;
  if (order.status === 'delivered' || order.status === 'cancelled') return false;
  return true;
}