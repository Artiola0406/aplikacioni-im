import type { FulfillmentType, OrderStatus } from '@/types';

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

export function isActiveStatus(status: OrderStatus): boolean {
  return status !== 'delivered' && status !== 'cancelled';
}
