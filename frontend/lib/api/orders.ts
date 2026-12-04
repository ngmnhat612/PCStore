/**
 * Order API helpers — mirrors backend Order schema exactly.
 * All fields come from GET /orders and GET /orders/:id responses.
 */

import { apiClient } from "@/lib/api-client";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type OrderItem = {
  variant_id: string;
  product_name: string;
  variant_name: string;
  color?: string;
  size?: string;
  image_path: string | null;
  quantity: number;
  unit_price: number;
  total_price: number;
};

export type OrderShipping = {
  recipient_name: string;
  phone: string;
  address_line: string;
  city?: string;
};

export type StatusHistoryEntry = {
  status: number;
  changed_at: string; // ISO string after JSON serialisation
};

/** Full order — returned by GET /orders/:id */
export type OrderDetail = {
  _id: string;
  guest_email: string;
  coupon_code: string | null;
  loyalty_points_used: number;
  loyalty_points_earned: number;
  items: OrderItem[];
  shipping: OrderShipping;
  subtotal: number;
  shipping_charge: number;
  vat: number;
  discount_amount: number;
  total: number;
  current_status: number;
  status_history: StatusHistoryEntry[];
  created_at: string;
};

/** Summary row — returned by GET /orders list */
export type OrderSummary = {
  _id: string;
  total: number;
  current_status: number;
  item_count: number;
  first_item: { product_name: string; image_path: string | null } | null;
  created_at: string;
};

export type OrderListResponse = {
  items: OrderSummary[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

// ---------------------------------------------------------------------------
// Status mapping (backend: 1=Pending 2=Confirmed 3=Shipping 4=Delivered)
// ---------------------------------------------------------------------------

export const ORDER_STATUSES: Record<number, { label: string; step: number }> = {
  1: { label: "Chờ xác nhận", step: 0 },
  2: { label: "Đã xác nhận", step: 1 },
  3: { label: "Đang giao hàng", step: 2 },
  4: { label: "Đã giao", step: 3 },
};

export const STATUS_STEPS = [
  { status: 1, label: "Chờ xác nhận" },
  { status: 2, label: "Đã xác nhận" },
  { status: 3, label: "Đang giao hàng" },
  { status: 4, label: "Đã giao" },
];

export function statusLabel(status: number): string {
  return ORDER_STATUSES[status]?.label ?? `Trạng thái ${status}`;
}

// ---------------------------------------------------------------------------
// API calls
// ---------------------------------------------------------------------------

export async function fetchMyOrders(
  page = 1,
  limit = 10
): Promise<OrderListResponse> {
  const res = await apiClient.get<OrderListResponse>(
    `/orders?page=${page}&limit=${limit}`
  );
  return res.data;
}

export async function fetchMyOrderById(id: string): Promise<OrderDetail> {
  const res = await apiClient.get<OrderDetail>(`/orders/${id}`);
  return res.data;
}
