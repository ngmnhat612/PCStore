export type ProductVariant = {
  id: string;
  label: string;
  price: number;
  stock: number;
};

export type Product = {
  id: string;
  slug: string;
  name: string;
  brand: string;
  category: string;
  categoryLabel: string;
  price: number;
  originalPrice?: number;
  rating: number;
  reviewCount: number;
  image: string;
  images: string[];
  badge?: string;
  tags?: string[];
  shortDescription: string;
  description: string[];
  specs: { label: string; value: string }[];
  variants: ProductVariant[];
  isNew?: boolean;
  isBestSeller?: boolean;
};

export type CartItem = {
  productId: string;
  slug: string;
  name: string;
  brand: string;
  image: string;
  variantId: string;
  variantLabel: string;
  price: number;
  quantity: number;
  stock: number;
};

export type Customer = { name: string; email: string; points: number; address?: string; phone?: string };

export type Paginated<T> = {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

// ---------------------------------------------------------------------------
// Backend (API) raw types
// ---------------------------------------------------------------------------

export type ApiVariant = {
  _id: string;
  sku?: string;
  variant_name: string;
  color?: string;
  size?: string;
  selling_price: number;
  discount_price?: number | null;
  stock_quantity: number;
  status?: boolean;
};

export type ApiImage = {
  image_path: string;
  sort_order: number;
  variant_id?: string | null;
};

export type ApiProduct = {
  _id: string;
  slug: string;
  name: string;
  brand_name: string;
  category_id: string;
  category_name: string;
  short_description: string;
  min_price?: number;
  avg_rating?: number;
  review_count?: number;
  is_new?: boolean;
  is_best_seller?: boolean;
  tags?: string[];
  variants: ApiVariant[];
  images: ApiImage[];
};

export type ApiCategory = {
  _id: string;
  slug: string;
  name: string;
  description?: string;
};

export type ApiBrand = {
  _id: string;
  slug: string;
  name: string;
};
