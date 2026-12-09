export type UserRole = 'customer' | 'restaurant_admin';

export type Profile = {
  id: string;
  role: UserRole;
  full_name: string | null;
  phone: string | null;
};

export type MenuItem = {
  id: string;
  name: string;
  description: string;
  ingredients: string;
  priceCents: number;
  category: string;
  image: string;
  tag?: string;
  isAvailable: boolean;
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
};

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'preparing'
  | 'delivered'
  | 'cancelled';

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'Në pritje',
  confirmed: 'E konfirmuar',
  preparing: 'Në përgatitje',
  delivered: 'E dorëzuar',
  cancelled: 'E anuluar',
};

export type OrderRow = {
  id: string;
  user_id: string;
  customer_name: string;
  customer_phone: string;
  delivery_address: string;
  delivery_instructions: string | null;
  payment_method: string;
  status: OrderStatus;
  subtotal_cents: number;
  delivery_fee_cents: number;
  total_cents: number;
  created_at: string;
};

export type OrderItemRow = {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name: string;
  unit_price_cents: number;
  quantity: number;
  line_total_cents: number;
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