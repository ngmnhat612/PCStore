import { apiClient } from "@/lib/api-client";
import type { Paginated } from "@/lib/api/types";

// ---------------------------------------------------------------------------
// Backend response types
// ---------------------------------------------------------------------------

export type ApiOrderItem = {
  product_id: string;
  variant_id: string;
  product_name: string;
  variant_name?: string;
  brand_name?: string;
  image_path?: string;
  quantity: number;
  price: number;
};

export type ApiOrderAddress = {
  full_name: string;
  phone: string;
  address_line: string;
  city?: string;
  note?: string;
};

export type ApiStatusHistory = {
  status: string;
  updated_at: string;
  note?: string;
};

export type ApiOrder = {
  _id: string;
  order_code: string;
  status: string;
  items: ApiOrderItem[];
  shipping_address: ApiOrderAddress;
  subtotal: number;
  discount_amount?: number;
  final_total: number;
  payment_method?: string;
  status_history?: ApiStatusHistory[];
  created_at: string;
  updated_at: string;
};

// ---------------------------------------------------------------------------
// Mapped (UI) types
// ---------------------------------------------------------------------------

export type OrderLine = {
  productId: string;
  variantId: string;
  name: string;
  variantLabel?: string;
  quantity: number;
  price: number;
  image?: string;
};

export type OrderStatusHistoryItem = {
  status: string;
  time: string;
  note?: string;
};

export type Order = {
  id: string;
  orderCode: string;
  status: string;
  lines: OrderLine[];
  shippingAddress: ApiOrderAddress;
  subtotal: number;
  discountAmount: number;
  total: number;
  paymentMethod?: string;
  statusHistory: OrderStatusHistoryItem[];
  createdAt: string;
};

export const ORDER_STATUSES = ["Chờ xác nhận", "Đã xác nhận", "Đang giao", "Đã giao"];

// ---------------------------------------------------------------------------
// Mapper
// ---------------------------------------------------------------------------

export function mapOrder(api: ApiOrder): Order {
  return {
    id: api._id,
    orderCode: api.order_code,
    status: api.status,
    lines: (api.items || []).map((item) => ({
      productId: String(item.product_id),
      variantId: String(item.variant_id),
      name: item.product_name,
      variantLabel: item.variant_name,
      quantity: item.quantity,
      price: item.price,
      image: item.image_path,
    })),
    shippingAddress: api.shipping_address,
    subtotal: api.subtotal,
    discountAmount: api.discount_amount ?? 0,
    total: api.final_total,
    paymentMethod: api.payment_method,
    statusHistory: (api.status_history || []).map((h) => ({
      status: h.status,
      time: h.updated_at,
      note: h.note,
    })),
    createdAt: api.created_at,
  };
}

// ---------------------------------------------------------------------------
// API functions
// ---------------------------------------------------------------------------

export type MyOrdersQuery = { page?: number; limit?: number; status?: string };

/** GET /orders — danh sách đơn của khách đang đăng nhập */
export async function fetchMyOrders(query: MyOrdersQuery = {}): Promise<Paginated<Order>> {
  const params: Record<string, string | number> = {};
  if (query.page) params.page = query.page;
  if (query.limit) params.limit = query.limit;
  if (query.status) params.status = query.status;
  const res = await apiClient.get<Paginated<ApiOrder>>("/orders", { params });
  return { ...res.data, items: res.data.items.map(mapOrder) };
}

/** GET /orders/:id — chi tiết đơn */
export async function fetchMyOrder(id: string): Promise<Order | null> {
  try {
    const res = await apiClient.get<ApiOrder>(`/orders/${id}`);
    return mapOrder(res.data);
  } catch {
    return null;
  }
}
