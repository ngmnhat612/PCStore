import { apiClient, ApiError } from "@/lib/api-client";
import type { Product } from "@/lib/types";
import { categorySlugMap, fetchCategories } from "@/lib/api/categories";
import { mapProduct, toApiSort, type UiSort } from "@/lib/api/mappers";
import type { ApiProduct, Paginated } from "@/lib/api/types";

export type ProductQuery = {
  search?: string;
  /** slug danh mục của giao diện (vd "laptop"); backend cần ID nên hàm này tự đổi */
  categorySlug?: string;
  brand?: string;
  priceMin?: number;
  priceMax?: number;
  rating?: number;
  sort?: UiSort;
  page?: number;
  limit?: number;
};

const MONGO_ID = /^[a-f\d]{24}$/i;

/** GET /products -> { items, total, page, limit, totalPages } (lọc, sắp xếp, phân trang ở server). */
export async function fetchProducts(query: ProductQuery = {}): Promise<Paginated<Product>> {
  const params: Record<string, string | number> = {};
  if (query.search?.trim()) params.search = query.search.trim();
  if (query.brand) params.brand = query.brand;
  if (query.priceMin !== undefined) params.priceMin = query.priceMin;
  if (query.priceMax !== undefined) params.priceMax = query.priceMax;
  if (query.rating) params.rating = query.rating;
  if (query.sort) params.sort = toApiSort(query.sort);
  if (query.page) params.page = query.page;
  if (query.limit) params.limit = query.limit;

  if (query.categorySlug) {
    const category = (await fetchCategories()).find((c) => c.slug === query.categorySlug);
    // Danh mục không tồn tại: trả danh sách rỗng thay vì bỏ lọc (tránh hiện nhầm toàn bộ sản phẩm)
    if (!category) return { items: [], total: 0, page: query.page ?? 1, limit: query.limit ?? 12, totalPages: 0 };
    params.category = category._id;
  }

  const [res, slugs] = await Promise.all([apiClient.get<Paginated<ApiProduct>>("/products", { params }), categorySlugMap()]);
  return { ...res.data, items: res.data.items.map((p) => mapProduct(p, slugs)) };
}

/** GET /products/new?limit= */
export async function fetchNewProducts(limit = 8): Promise<Product[]> {
  const [res, slugs] = await Promise.all([apiClient.get<{ items: ApiProduct[] }>("/products/new", { params: { limit } }), categorySlugMap()]);
  return res.data.items.map((p) => mapProduct(p, slugs));
}

/** GET /products/best-sellers?limit= */
export async function fetchBestSellers(limit = 8): Promise<Product[]> {
  const [res, slugs] = await Promise.all([apiClient.get<{ items: ApiProduct[] }>("/products/best-sellers", { params: { limit } }), categorySlugMap()]);
  return res.data.items.map((p) => mapProduct(p, slugs));
}

/**
 * Lấy chi tiết sản phẩm. Nhận Mongo ID (GET /products/:id) hoặc slug.
 * Backend chưa có endpoint theo slug nên tạm duyệt danh sách để tìm slug (tối đa 5 trang x 100).
 * Khi A thêm GET /products/slug/:slug, chỉ cần sửa nhánh slug bên dưới.
 * Trả null nếu không tìm thấy.
 */
export async function fetchProduct(idOrSlug: string): Promise<Product | null> {
  const slugs = await categorySlugMap();
  if (MONGO_ID.test(idOrSlug)) {
    try {
      return mapProduct((await apiClient.get<ApiProduct>(`/products/${idOrSlug}`)).data, slugs);
    } catch (error) {
      if (error instanceof ApiError && (error.status === 404 || error.status === 400)) return null;
      throw error;
    }
  }
  for (let page = 1; page <= 5; page += 1) {
    const { data } = await apiClient.get<Paginated<ApiProduct>>("/products", { params: { page, limit: 100 } });
    const hit = data.items.find((p) => p.slug === idOrSlug);
    if (hit) return mapProduct(hit, slugs);
    if (page >= data.totalPages) break;
  }
  return null;
}
