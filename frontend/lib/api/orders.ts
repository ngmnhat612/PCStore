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

// Map: status number → { label, step } dùng cho timeline
export const ORDER_STATUSES: Record<number, { label: string; step: number }> = {
  1: { label: "Chờ xác nhận", step: 0 },
  2: { label: "Đã xác nhận", step: 1 },
  3: { label: "Đang giao", step: 2 },
  4: { label: "Đã giao", step: 3 },
};

// Mảng có thứ tự dùng cho stepper
export const STATUS_STEPS: { status: number; label: string }[] = [
  { status: 1, label: "Chờ xác nhận" },
  { status: 2, label: "Đã xác nhận" },
  { status: 3, label: "Đang giao" },
  { status: 4, label: "Đã giao" },
];

export function statusLabel(status: number): string {
  return ORDER_STATUSES[status]?.label ?? `Trạng thái ${status}`;
}

// ---------------------------------------------------------------------------
// Extra types consumed by order list / detail pages
// ---------------------------------------------------------------------------

export type StatusHistoryEntry = {
  status: number;
  changed_at: string;
  note?: string;
};

export type OrderSummary = {
  _id: string;
  current_status: number;
  item_count: number;
  final_total: number;
  total: number;
  created_at: string;
  first_item?: {
    product_name: string;
    image_path?: string | null;
  };
};

export type OrderListResponse = {
  items: OrderSummary[];
  page: number;
  total: number;
  totalPages: number;
};

export type OrderDetailItem = {
  variant_id: string;
  product_name: string;
  variant_name?: string;
  color?: string;
  size?: string;
  image_path?: string | null;
  quantity: number;
  unit_price: number;
  total_price: number;
};

export type OrderDetail = {
  _id: string;
  current_status: number;
  status_history: StatusHistoryEntry[];
  items: OrderDetailItem[];
  shipping: {
    full_name: string;
    recipient_name: string;
    phone: string;
    address_line: string;
    city?: string;
    note?: string;
  };
  guest_email?: string;
  subtotal: number;
  vat: number;
  shipping_charge: number;
  discount_amount: number;
  coupon_code?: string;
  loyalty_points_used: number;
  loyalty_points_earned: number;
  total: number;
  final_total: number;
  payment_method?: string;
  created_at: string;
};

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

/** GET /orders — danh sách đơn của khách đang đăng nhập
 *  Chấp nhận (query object) hoặc (page, limit) để tương thích cả hai cách gọi.
 */
export async function fetchMyOrders(
  queryOrPage?: MyOrdersQuery | number,
  limit?: number,
): Promise<OrderListResponse> {
  let page = 1;
  let pageLimit = limit ?? 10;
  let status: string | undefined;

  if (typeof queryOrPage === "number") {
    page = queryOrPage;
  } else if (queryOrPage) {
    page = queryOrPage.page ?? 1;
    pageLimit = queryOrPage.limit ?? 10;
    status = queryOrPage.status;
  }

  const params: Record<string, string | number> = { page, limit: pageLimit };
  if (status) params.status = status;

  const res = await apiClient.get<{ items: ApiOrder[]; page: number; total: number; totalPages: number }>(
    "/orders",
    { params },
  );
  return {
    items: (res.data.items ?? []).map((api) => ({
      _id: api._id,
      current_status: Number(api.status) || 1,
      item_count: api.items?.length ?? 0,
      final_total: api.final_total,
      total: api.final_total,
      created_at: api.created_at,
      first_item: api.items?.[0]
        ? { product_name: api.items[0].product_name, image_path: api.items[0].image_path ?? null }
        : undefined,
    })),
    page: res.data.page,
    total: res.data.total,
    totalPages: res.data.totalPages,
  };
}

/** GET /orders/:id — chi tiết đơn (tên cũ, giữ tương thích) */
export async function fetchMyOrder(id: string): Promise<Order | null> {
  try {
    const res = await apiClient.get<ApiOrder>(`/orders/${id}`);
    return mapOrder(res.data);
  } catch {
    return null;
  }
}

/** GET /orders/:id — alias dùng bởi order-detail-client */
export async function fetchMyOrderById(id: string): Promise<OrderDetail> {
  const res = await apiClient.get<ApiOrder>(`/orders/${id}`);
  const api = res.data;
  return {
    _id: api._id,
    current_status: Number(api.status) || 1,
    status_history: (api.status_history ?? []).map((h) => ({
      status: Number(h.status),
      changed_at: h.updated_at,
      note: h.note,
    })),
    items: (api.items ?? []).map((item) => ({
      variant_id: String(item.variant_id),
      product_name: item.product_name,
      variant_name: item.variant_name,
      image_path: item.image_path ?? null,
      quantity: item.quantity,
      unit_price: item.price,
      total_price: item.price * item.quantity,
    })),
    shipping: {
      full_name: api.shipping_address?.full_name ?? "",
      recipient_name: api.shipping_address?.full_name ?? "",
      phone: api.shipping_address?.phone ?? "",
      address_line: api.shipping_address?.address_line ?? "",
      city: api.shipping_address?.city,
      note: api.shipping_address?.note,
    },
    subtotal: api.subtotal,
    vat: 0,
    shipping_charge: 0,
    discount_amount: api.discount_amount ?? 0,
    loyalty_points_used: 0,
    loyalty_points_earned: 0,
    total: api.final_total,
    final_total: api.final_total,
    payment_method: api.payment_method,
    created_at: api.created_at,
  };
}

// fetchMyOrders overload nhận (page, limit) dùng bởi orders-list-client
// (giữ chữ ký gốc, thêm overload thuận tiện)
export async function fetchMyOrdersPage(
  page = 1,
  limit = 10,
): Promise<OrderListResponse> {
  const res = await apiClient.get<{ items: ApiOrder[]; page: number; total: number; totalPages: number }>(
    "/orders",
    { params: { page, limit } },
  );
  return {
    items: res.data.items.map((api) => ({
      _id: api._id,
      total: api.final_total,
      current_status: Number(api.status) || 1,
      item_count: api.items?.length ?? 0,
      final_total: api.final_total,
      created_at: api.created_at,
      first_item: api.items?.[0]
        ? { product_name: api.items[0].product_name, image_path: api.items[0].image_path }
        : undefined,
    })),
    page: res.data.page,
    total: res.data.total,
    totalPages: res.data.totalPages,
  };
}
