import type { Product } from "@/lib/types";
import type { ApiProduct } from "@/lib/api/types";

/** Sắp xếp phía giao diện (dấu "-") -> giá trị backend (dấu "_"). */
export type UiSort = "name-asc" | "name-desc" | "price-asc" | "price-desc" | "newest" | "bestseller";
export const toApiSort = (sort: UiSort) => sort.replace("-", "_");

/**
 * Backend trả đường dẫn ảnh tương đối (/images/products/x-1.jpg) nhưng không phục vụ file.
 * Đặt ảnh trong public/images/products của frontend, hoặc đặt NEXT_PUBLIC_IMAGE_BASE_URL để trỏ sang nơi khác.
 * Thiếu ảnh thì SafeImage tự hiện khung trống.
 */
export function resolveImage(path: string | null | undefined): string {
  if (!path) return "";
  if (/^https?:\/\//.test(path)) return path;
  const base = process.env.NEXT_PUBLIC_IMAGE_BASE_URL || "";
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return base ? `${base.replace(/\/$/, "")}${normalized}` : normalized;
}

/**
 * Chuyển sản phẩm backend sang kiểu Product của giao diện.
 * categorySlugById: tra slug danh mục từ category_id (backend không trả slug trong sản phẩm).
 * Backend KHÔNG có `specs` và `description` riêng: mô tả >= 5 dòng nằm trong short_description, ngăn cách bằng \n.
 */
export function mapProduct(api: ApiProduct, categorySlugById?: Map<string, string>): Product {
  const activeApiVariants = (api.variants || []).filter((v) => v.status !== false);

  const variants = activeApiVariants.map((v) => ({
    id: v._id,
    label: v.variant_name,
    price: v.discount_price ?? v.selling_price,
    originalPrice: v.discount_price != null && v.discount_price < v.selling_price ? v.selling_price : undefined,
    stock: v.stock_quantity,
    color: v.color || undefined,
    size: v.size || undefined,
    sku: v.sku || undefined,
  }));

  const cheapest = [...activeApiVariants].sort((a, b) => (a.discount_price ?? a.selling_price) - (b.discount_price ?? b.selling_price))[0];
  const price = api.min_price ?? (cheapest ? cheapest.discount_price ?? cheapest.selling_price : 0);
  const originalPrice = cheapest && cheapest.discount_price != null && cheapest.discount_price < cheapest.selling_price ? cheapest.selling_price : undefined;

  const sorted = [...(api.images || [])].sort((a, b) => a.sort_order - b.sort_order);
  const shared = sorted.filter((img) => !img.variant_id);
  const images = (shared.length ? shared : sorted).map((img) => resolveImage(img.image_path));

  // Ảnh riêng theo variant (variant_id != null)
  const variantImages: Record<string, string[]> = {};
  sorted.filter((img) => img.variant_id).forEach((img) => {
    const vid = String(img.variant_id);
    if (!variantImages[vid]) variantImages[vid] = [];
    variantImages[vid].push(resolveImage(img.image_path));
  });

  const lines = (api.short_description || "").split(/\r?\n/).map((line) => line.trim()).filter(Boolean);

  // Thông số kỹ thuật: lấy từ dữ liệu thực tế, chỉ hiển thị nếu có giá trị
  const specs: { label: string; value: string }[] = [];
  if (api.brand_name) specs.push({ label: "Thương hiệu", value: api.brand_name });
  if (api.category_name) specs.push({ label: "Danh mục", value: api.category_name });
  if (api.tags && api.tags.length > 0) specs.push({ label: "Tags", value: api.tags.join(", ") });
  // Lấy màu sắc từ các variant (nếu có)
  const colorRaw = activeApiVariants.map((v) => v.color).filter((c): c is string => Boolean(c));
  const colors = colorRaw.filter((c, i) => colorRaw.indexOf(c) === i);
  if (colors.length > 0) specs.push({ label: "Màu sắc", value: colors.join(", ") });
  // Lấy kích thước/dung lượng từ các variant (nếu có)
  const sizeRaw = activeApiVariants.map((v) => v.size).filter((s): s is string => Boolean(s));
  const sizes = sizeRaw.filter((s, i) => sizeRaw.indexOf(s) === i);
  if (sizes.length > 0) specs.push({ label: "Phiên bản", value: sizes.join(", ") });
  // Thêm thông tin mô tả dòng cuối nếu chưa đủ 5 dòng specs và có nhiều dòng description
  if (specs.length < 5 && lines.length > 1) {
    specs.push({ label: "Mô tả ngắn", value: lines[0] ?? "" });
  }
  if (specs.length < 5 && api.is_new !== undefined) {
    specs.push({ label: "Trạng thái", value: api.is_new ? "Hàng mới" : api.is_best_seller ? "Bán chạy" : "Đang bán" });
  }
  if (specs.length < 5) {
    specs.push({ label: "Số phiên bản", value: String(activeApiVariants.length) });
  }

  return {
    id: api._id,
    slug: api.slug,
    name: api.name,
    brand: api.brand_name,
    category: categorySlugById?.get(api.category_id) ?? api.category_id,
    categoryLabel: api.category_name,
    price,
    originalPrice,
    rating: api.avg_rating ?? 0,
    reviewCount: api.review_count ?? 0,
    image: images[0] ?? "",
    images,
    badge: api.is_new ? "Mới" : api.is_best_seller ? "Bán chạy" : undefined,
    tags: api.tags,
    shortDescription: lines[0] ?? "",
    description: lines,
    specs,
    variants,
    isNew: api.is_new,
    isBestSeller: api.is_best_seller,
    variantImages: Object.keys(variantImages).length > 0 ? variantImages : undefined,
  };
}
