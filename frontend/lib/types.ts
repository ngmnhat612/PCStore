export type ProductVariant = {
  id: string;
  label: string;
  price: number;
  originalPrice?: number;
  stock: number;
  color?: string;
  size?: string;
  sku?: string;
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
  /** variantId → danh sách ảnh riêng của variant đó (nếu backend có gắn ảnh theo variant) */
  variantImages?: Record<string, string[]>;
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
