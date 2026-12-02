import type { Product } from "@/lib/types";
import { ProductCard } from "@/components/product/product-card";

export function ProductGrid({ items }: { items: Product[] }) {
  if (!items.length) return <div className="rounded-card border border-dashed border-slate-300 bg-white px-6 py-16 text-center"><p className="font-semibold text-secondary">Không tìm thấy sản phẩm phù hợp</p><p className="mt-1 text-sm text-text-muted">Thử thay đổi từ khóa hoặc điều chỉnh bộ lọc.</p></div>;
  return <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">{items.map((product) => <ProductCard key={product.id} product={product}/>)}</div>;
}
