import type { ComponentProps } from 'react';
import { Ionicons } from '@expo/vector-icons';

export type NjoftimRow = {
  id: string;
  type: string;
  title: string;
  body: string;
  data: Record<string, unknown>;
  order_id: string | null;
  channel: string;
  read_at: string | null;
  created_at: string;
};

export function nxjerrTeDhenatNjoftimit(
  data: Record<string, unknown> | null | undefined
): { orderId?: string; status?: string; type?: string } {
  if (!data || typeof data !== 'object') return {};
  return {
    type: typeof data.type === 'string' ? data.type : undefined,
    orderId: typeof data.orderId === 'string' ? data.orderId : undefined,
    status: typeof data.status === 'string' ? data.status : undefined,
  };
}

type IconName = ComponentProps<typeof Ionicons>['name'];

export function ikonaPerLlojinNjoftimit(type: string): IconName {
  switch (type) {
    case 'order_new':
      return 'restaurant-outline';
    case 'courier_new_order':
      return 'bicycle-outline';
    case 'order_status':
      return 'receipt-outline';
    case 'order_reminder_pending':
    case 'order_reminder_ready_no_courier':
      return 'alarm-outline';
    default:
      return 'notifications-outline';
  }
}

export function mapoRreshtinNjoftimit(raw: Record<string, unknown>): NjoftimRow | null {
  const id = typeof raw.id === 'string' ? raw.id : null;
  const type = typeof raw.type === 'string' ? raw.type : null;
  const title = typeof raw.title === 'string' ? raw.title : null;
  const body = typeof raw.body === 'string' ? raw.body : null;
  const created_at = typeof raw.created_at === 'string' ? raw.created_at : null;
  if (!id || !type || !title || !body || !created_at) return null;

  const data =
    raw.data && typeof raw.data === 'object' && !Array.isArray(raw.data)
      ? (raw.data as Record<string, unknown>)
      : {};

  return {
    id,
    type,
    title,
    body,
    data,
    order_id: typeof raw.order_id === 'string' ? raw.order_id : null,
    channel: typeof raw.channel === 'string' ? raw.channel : 'informim',
    read_at: typeof raw.read_at === 'string' ? raw.read_at : null,
    created_at,
  };
}