"use client";

import { use } from "react";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { PageHeading } from "@/components/page-heading";
import { ProductsBrowser } from "@/components/product/products-browser";

// Next.js 15: searchParams is a Promise in Server Components,
// but since ProductsBrowser is client-only we make this page client too.
export default function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; sort?: string; category?: string }> | { q?: string; sort?: string; category?: string };
}) {
  const params =
    typeof (searchParams as Promise<Record<string, string>>).then === "function"
      ? use(searchParams as Promise<{ q?: string; sort?: string; category?: string }>)
      : (searchParams as { q?: string; sort?: string; category?: string });

  return (
    <div className="page-shell py-8">
      <Breadcrumbs
        items={[
          { label: "Trang chủ", href: "/" },
          { label: "Tất cả sản phẩm" },
        ]}
      />
      <PageHeading
        eyebrow="Danh mục sản phẩm"
        title="Tất cả sản phẩm"
        description="Tìm kiếm, lọc và so sánh sản phẩm theo nhu cầu của bạn."
      />
      <ProductsBrowser
        initialQuery={params.q ?? ""}
        initialCategory={params.category}
        initialSort={params.sort}
      />
    </div>
  );
}
