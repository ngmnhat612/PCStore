import { apiClient } from "@/lib/api-client";
import { resolveImage } from "@/lib/api/mappers";
import type { CartItem } from "@/lib/types";

// ---------------------------------------------------------------------------
// Backend response types
// ---------------------------------------------------------------------------

export type ApiCartItem = {
  product_id: string;
  variant_id: string;
  product_name: string | null;
  variant_name: string | null;
  brand_name: string | null;
  slug: string | null;
  image_path: string | null;
  price: number;
  original_price: number;
  quantity: number;
  stock: number;
  available: boolean;
};

export type ApiCartResponse = {
  items: ApiCartItem[];
  total_quantity: number;
  subtotal: number;
};

// ---------------------------------------------------------------------------
// Mapper
// ---------------------------------------------------------------------------

export function mapCartItem(api: ApiCartItem): CartItem {
  return {
    productId: String(api.product_id),
    slug: api.slug ?? "",
    name: api.product_name ?? "Sản phẩm không xác định",
    brand: api.brand_name ?? "",
    image: resolveImage(api.image_path),
    variantId: String(api.variant_id),
    variantLabel: api.variant_name ?? "",
    price: api.price,
    quantity: api.quantity,
    stock: api.stock,
  };
}

// ---------------------------------------------------------------------------
// API functions
// ---------------------------------------------------------------------------

/** GET /cart — lấy giỏ hàng hiện tại */
export async function fetchCart(): Promise<ApiCartResponse> {
  const res = await apiClient.get<ApiCartResponse>("/cart");
  return res.data;
}

/** POST /cart/items — thêm variant vào giỏ (cộng dồn) */
export async function apiAddItem(variantId: string, quantity: number): Promise<ApiCartResponse> {
  const res = await apiClient.post<ApiCartResponse>("/cart/items", { variant_id: variantId, quantity });
  return res.data;
}

/** PATCH /cart/items/:variantId — ghi đè số lượng */
export async function apiUpdateItem(variantId: string, quantity: number): Promise<ApiCartResponse> {
  const res = await apiClient.patch<ApiCartResponse>(`/cart/items/${variantId}`, { quantity });
  return res.data;
}

/** DELETE /cart/items/:variantId — xóa một dòng */
export async function apiRemoveItem(variantId: string): Promise<ApiCartResponse> {
  const res = await apiClient.delete<ApiCartResponse>(`/cart/items/${variantId}`);
  return res.data;
}

/** DELETE /cart — xóa toàn bộ giỏ */
export async function apiClearCart(): Promise<ApiCartResponse> {
  const res = await apiClient.delete<ApiCartResponse>("/cart");
  return res.data;
}
