import type { FulfillmentType, OrderStatus } from '@/types';

const MONTHS_SQ = [
  'janar',
  'shkurt',
  'mars',
  'prill',
  'maj',
  'qershor',
  'korrik',
  'gusht',
  'shtator',
  'tetor',
  'nëntor',
  'dhjetor',
] as const;

export type StatusBadgeTone = 'neutral' | 'success' | 'warning' | 'danger' | 'primary';

export function formatOrderCode(id: string, orderNumber?: number | null): string {
  if (orderNumber != null) return `#${orderNumber}`;
  return `#${id.slice(0, 6).toUpperCase()}`;
}

export function formatOrderDate(iso: string): string {
  const date = new Date(iso);
  const day = date.getDate();
  const month = MONTHS_SQ[date.getMonth()] ?? '';
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${day} ${month}, ${hours}:${minutes}`;
}

export function getFulfillmentLabel(fulfillmentType: FulfillmentType): string {
  return fulfillmentType === 'pickup' ? 'Marrje' : 'Dërgesë';
}

export function getStatusBadgeTone(status: OrderStatus): StatusBadgeTone {
  switch (status) {
    case 'pending':
      return 'warning';
    case 'preparing':
    case 'ready_for_delivery':
    case 'on_the_way':
      return 'primary';
    case 'delivered':
      return 'success';
    case 'cancelled':
      return 'danger';
  }
}

export type OrderStatusAction =
  | { type: 'advance'; status: OrderStatus; label: string }
  | { type: 'cancel'; status: 'cancelled'; label: 'Anulo porosinë' };

export function getStatusLabel(
  status: OrderStatus,
  fulfillmentType: FulfillmentType
): string {
  switch (status) {
    case 'pending':
      return 'Në pritje';
    case 'preparing':
      return 'Në përgatitje';
    case 'ready_for_delivery':
      return fulfillmentType === 'pickup' ? 'Gati për marrje' : 'Gati';
    case 'on_the_way':
      return 'Në rrugë';
    case 'delivered':
      return fulfillmentType === 'pickup' ? 'E marrë' : 'E dorëzuar';
    case 'cancelled':
      return 'E anuluar';
  }
}

export function getStatusSteps(fulfillmentType: FulfillmentType): OrderStatus[] {
  return fulfillmentType === 'pickup'
    ? ['pending', 'preparing', 'ready_for_delivery', 'delivered']
    : ['pending', 'preparing', 'ready_for_delivery', 'on_the_way', 'delivered'];
}

export function getAllowedAdminActions(
  status: OrderStatus,
  fulfillmentType: FulfillmentType
): OrderStatusAction[] {
  if (status === 'delivered' || status === 'cancelled') return [];

  const actions: OrderStatusAction[] = [];
  if (status === 'pending') {
    actions.push({ type: 'advance', status: 'preparing', label: 'Fillo përgatitjen' });
  } else if (status === 'preparing') {
    actions.push({
      type: 'advance',
      status: 'ready_for_delivery',
      label: fulfillmentType === 'pickup' ? 'Shëno gati për marrje' : 'Shëno gati',
    });
  } else if (status === 'ready_for_delivery' && fulfillmentType === 'pickup') {
    actions.push({ type: 'advance', status: 'delivered', label: 'Shëno të marrë' });
  }

  if (status === 'pending' || status === 'preparing' || status === 'ready_for_delivery') {
    actions.push({ type: 'cancel', status: 'cancelled', label: 'Anulo porosinë' });
  }
  return actions;
}

export function canReleaseFromCourier(
  status: OrderStatus,
  fulfillmentType: FulfillmentType,
  courierId: string | null | undefined
): boolean {
  if (fulfillmentType !== 'delivery') return false;
  return status === 'on_the_way' || (status === 'ready_for_delivery' && Boolean(courierId));
}

export function isActiveStatus(status: OrderStatus): boolean {
  return status !== 'delivered' && status !== 'cancelled';
}
