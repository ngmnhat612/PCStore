"use client";

import { use } from "react";
import { useProduct } from "@/lib/api/hooks";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { ProductDetailClient } from "@/components/product/product-detail-client";
import { ProductDetailSkeleton } from "@/components/product/product-detail-skeleton";

export default function ProductDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: product, isLoading, isError, error, refetch } = useProduct(id);

  if (isLoading) {
    return (
      <div className="page-shell py-8">
        <ProductDetailSkeleton />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="page-shell py-8">
        <div className="rounded-2xl border border-danger/30 bg-danger/5 p-10 text-center">
          <p className="text-lg font-semibold text-danger">Không tải được sản phẩm</p>
          <p className="mt-2 text-sm text-text-secondary">
            {error instanceof Error ? error.message : "Đã xảy ra lỗi khi kết nối với máy chủ."}
          </p>
          <button
            onClick={() => refetch()}
            className="mt-6 rounded-lg bg-primary px-6 py-2 text-sm font-semibold text-white transition hover:bg-primary/90"
          >
            Thử lại
          </button>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="page-shell py-8">
        <div className="rounded-2xl border border-border bg-surface-muted p-10 text-center">
          <p className="text-lg font-semibold text-secondary">Không tìm thấy sản phẩm</p>
          <p className="mt-2 text-sm text-text-secondary">
            Sản phẩm không tồn tại hoặc đã bị gỡ khỏi hệ thống.
          </p>
          <a
            href="/products"
            className="mt-6 inline-block rounded-lg bg-primary px-6 py-2 text-sm font-semibold text-white transition hover:bg-primary/90"
          >
            Quay lại danh sách sản phẩm
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="page-shell py-8">
      <Breadcrumbs
        items={[
          { label: "Trang chủ", href: "/" },
          { label: "Sản phẩm", href: "/products" },
          { label: product.categoryLabel, href: `/categories/${product.category}` },
          { label: product.name },
        ]}
      />
      <ProductDetailClient product={product} />
    </div>
  );
}
