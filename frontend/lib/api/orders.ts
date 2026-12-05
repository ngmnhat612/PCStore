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
// Raw response shapes — khớp ĐÚNG những gì backend (OrdersService) trả về
// ---------------------------------------------------------------------------

type RawOrderSummary = {
  _id: string;
  total: number;
  current_status: number;
  item_count: number;
  first_item: { product_name: string; image_path?: string | null } | null;
  created_at: string;
};

type RawOrderListResponse = {
  items: RawOrderSummary[];
  page: number;
  limit?: number;
  total: number;
  totalPages: number;
};

type RawOrder = {
  _id: string;
  guest_email?: string;
  coupon_code?: string | null;
  loyalty_points_used?: number;
  loyalty_points_earned?: number;
  items: {
    variant_id: string;
    product_name: string;
    variant_name?: string;
    color?: string;
    size?: string;
    image_path?: string | null;
    quantity: number;
    unit_price: number;
    total_price: number;
  }[];
  shipping: {
    recipient_name: string;
    phone: string;
    address_line: string;
    city?: string;
  };
  subtotal: number;
  shipping_charge: number;
  vat: number;
  discount_amount?: number;
  total: number;
  current_status: number;
  status_history?: { status: number; changed_at: string }[];
  created_at: string;
};

function mapSummary(o: RawOrderSummary): OrderSummary {
  return {
    _id: o._id,
    current_status: o.current_status ?? 1,
    item_count: o.item_count ?? 0,
    total: o.total,
    final_total: o.total,
    created_at: o.created_at,
    first_item: o.first_item
      ? { product_name: o.first_item.product_name, image_path: o.first_item.image_path ?? null }
      : undefined,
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

  if (typeof queryOrPage === "number") {
    page = queryOrPage;
  } else if (queryOrPage) {
    page = queryOrPage.page ?? 1;
    pageLimit = queryOrPage.limit ?? 10;
  }

  const res = await apiClient.get<RawOrderListResponse>("/orders", {
    params: { page, limit: pageLimit },
  });
  return {
    items: (res.data.items ?? []).map(mapSummary),
    page: res.data.page,
    total: res.data.total,
    totalPages: res.data.totalPages,
  };
}

/** Giữ lại cho tương thích: tương đương fetchMyOrders(page, limit) */
export async function fetchMyOrdersPage(page = 1, limit = 10): Promise<OrderListResponse> {
  return fetchMyOrders(page, limit);
}

/** GET /orders/:id — chi tiết đơn (dùng bởi order-detail-client) */
export async function fetchMyOrderById(id: string): Promise<OrderDetail> {
  const { data: o } = await apiClient.get<RawOrder>(`/orders/${id}`);
  return {
    _id: o._id,
    current_status: o.current_status ?? 1,
    status_history: (o.status_history ?? []).map((h) => ({
      status: Number(h.status),
      changed_at: h.changed_at,
    })),
    items: (o.items ?? []).map((i) => ({
      variant_id: String(i.variant_id),
      product_name: i.product_name,
      variant_name: i.variant_name,
      color: i.color,
      size: i.size,
      image_path: i.image_path ?? null,
      quantity: i.quantity,
      unit_price: i.unit_price,
      total_price: i.total_price,
    })),
    shipping: {
      full_name: o.shipping?.recipient_name ?? "",
      recipient_name: o.shipping?.recipient_name ?? "",
      phone: o.shipping?.phone ?? "",
      address_line: o.shipping?.address_line ?? "",
      city: o.shipping?.city,
    },
    guest_email: o.guest_email,
    subtotal: o.subtotal,
    vat: o.vat ?? 0,
    shipping_charge: o.shipping_charge ?? 0,
    discount_amount: o.discount_amount ?? 0,
    coupon_code: o.coupon_code ?? undefined,
    loyalty_points_used: o.loyalty_points_used ?? 0,
    loyalty_points_earned: o.loyalty_points_earned ?? 0,
    total: o.total,
    final_total: o.total,
    created_at: o.created_at,
  };
}

/** GET /orders/:id — tên cũ, giữ tương thích (không còn nơi nào dùng) */
export async function fetchMyOrder(id: string): Promise<Order | null> {
  try {
    const d = await fetchMyOrderById(id);
    return {
      id: d._id,
      orderCode: d._id,
      status: String(d.current_status),
      lines: d.items.map((i) => ({
        productId: "",
        variantId: i.variant_id,
        name: i.product_name,
        variantLabel: i.variant_name,
        quantity: i.quantity,
        price: i.unit_price,
        image: i.image_path ?? undefined,
      })),
      shippingAddress: {
        full_name: d.shipping.recipient_name,
        phone: d.shipping.phone,
        address_line: d.shipping.address_line,
        city: d.shipping.city,
      },
      subtotal: d.subtotal,
      discountAmount: d.discount_amount,
      total: d.total,
      statusHistory: d.status_history.map((h) => ({ status: String(h.status), time: h.changed_at })),
      createdAt: d.created_at,
    };
  } catch {
    return null;
  }
}
