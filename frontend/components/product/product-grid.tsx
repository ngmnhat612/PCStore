import type { Product } from "@/lib/types";
import { ProductCard } from "@/components/product/product-card";
import { EmptyState } from "@/components/ui/empty-state";

interface ProductGridProps {
  items: Product[];
  emptyTitle?: string;
  emptyDescription?: string;
}

export function ProductGrid({
  items,
  emptyTitle = "Không tìm thấy sản phẩm phù hợp",
  emptyDescription = "Thử thay đổi từ khóa hoặc điều chỉnh bộ lọc.",
}: ProductGridProps) {
  if (!items.length) {
    return (
      <EmptyState
        icon="📦"
        title={emptyTitle}
        description={emptyDescription}
      />
    );
  }
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">
      {items.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}
