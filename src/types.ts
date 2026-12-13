import type { Product } from '@/types/product';

export type UserRole = 'customer' | 'restaurant_admin' | 'driver';

export type Profile = {
  id: string;
  role: UserRole;
  full_name: string | null;
  phone: string | null;
};

export type { Product } from '@/types/product';
export { effectivePriceCents } from '@/types/product';

export type MenuItem = Product & {
  image?: string;
  tag?: string;
};

export type Restaurant = {
  id: string;
  name: string;
  cuisine: string[];
  rating: number;
  reviews: number;
  etaMinutes: string;
  distanceKm: number;
  image: string;
  discount: number;
  badge: string;
  openHours: string;
  deliveryFeeCents: number;
  menu: MenuItem[];
};

export type CartItem = MenuItem & {
  quantity: number;
  restaurantId: string;
  note?: string;
};

export type OrderStatus =
  | 'pending'
  | 'preparing'
  | 'ready_for_delivery'
  | 'on_the_way'
  | 'delivered'
  | 'cancelled';

export type FulfillmentType = 'delivery' | 'pickup';

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'Në pritje',
  preparing: 'Në përgatitje',
  ready_for_delivery: 'Gati për dërgesë',
  on_the_way: 'Në rrugë',
  delivered: 'E dorëzuar',
  cancelled: 'E anuluar',
};

/** Hapat e shfaqur në stepper për klientin (pa anulim). */
export const ORDER_TRACKING_STEPS: OrderStatus[] = [
  'pending',
  'preparing',
  'ready_for_delivery',
  'on_the_way',
  'delivered',
];

export type OrderRow = {
  id: string;
  user_id: string;
  customer_name: string;
  customer_phone: string;
  delivery_address: string | null;
  delivery_instructions: string | null;
  fulfillment_type: FulfillmentType;
  payment_method: string;
  status: OrderStatus;
  subtotal_cents: number;
  delivery_fee_cents: number;
  total_cents: number;
  courier_id?: string | null;
  created_at: string;
  updated_at?: string;
};

export type CourierLocationRow = {
  order_id: string;
  courier_id: string;
  latitude: number;
  longitude: number;
  updated_at: string;
};

export type OrderItemRow = {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name: string;
  unit_price_cents: number;
  quantity: number;
  line_total_cents: number;
  note: string | null;
};

export type ProductRow = {
  id: string;
  name: string;
  description: string | null;
  ingredients: string | null;
  price: number | string;
  category: string | null;
  image_url: string | null;
  is_available: boolean;
};