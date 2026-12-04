"use client";

import { use, useState } from "react";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { PageHeading } from "@/components/page-heading";
import { ProductGrid } from "@/components/product/product-grid";
import { Pagination } from "@/components/ui/pagination";
import { useCategories, useProducts } from "@/lib/api/hooks";

const PAGE_SIZE = 24;

// ---------------------------------------------------------------------------
// Skeleton for product grid
// ---------------------------------------------------------------------------

function ProductGridSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="animate-pulse rounded-card border border-border bg-white p-4">
          <div className="aspect-square rounded-xl bg-slate-100" />
          <div className="mt-4 space-y-2">
            <div className="h-3 w-1/2 rounded bg-slate-100" />
            <div className="h-4 w-3/4 rounded bg-slate-100" />
            <div className="h-3 w-1/3 rounded bg-slate-100" />
            <div className="h-5 w-1/2 rounded bg-slate-100" />
          </div>
        </div>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Inner component: has access to resolved slug and category info
// ---------------------------------------------------------------------------

function CategoryContent({ slug }: { slug: string }) {
  const [page, setPage] = useState(1);

  const { data: categories, isLoading: catLoading, isError: catError } = useCategories();
  const { data, isLoading: prodLoading, isError: prodError } = useProducts({
    categorySlug: slug,
    page,
    limit: PAGE_SIZE,
  });

  const items      = data?.items ?? [];
  const total      = data?.total ?? 0;
  const totalPages = data?.totalPages ?? 0;

  // Waiting for categories to resolve
  if (catLoading) {
    return (
      <div className="page-shell py-8">
        <div className="mb-6 h-4 w-48 animate-pulse rounded bg-slate-100" />
        <div className="mb-8 space-y-2">
          <div className="h-5 w-32 animate-pulse rounded bg-slate-100" />
          <div className="h-9 w-64 animate-pulse rounded bg-slate-100" />
        </div>
        <ProductGridSkeleton />
      </div>
    );
  }

  if (catError) {
    return (
      <div className="page-shell py-8">
        <div className="rounded-card border border-dashed border-red-200 bg-red-50 px-6 py-16 text-center">
          <p className="font-semibold text-red-700">Không thể tải danh mục</p>
          <p className="mt-1 text-sm text-red-500">Vui lòng thử lại sau.</p>
        </div>
      </div>
    );
  }

  const category = (categories ?? []).find((c) => c.slug === slug);

  // Slug không tồn tại trong danh sách danh mục từ API
  if (!category) {
    notFound();
  }

  function handlePageChange(newPage: number) {
    setPage(newPage);
    // Scroll lên đầu danh sách khi chuyển trang
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="page-shell py-8">
      <Breadcrumbs
        items={[
          { label: "Trang chủ", href: "/" },
          { label: "Danh mục", href: "/products" },
          { label: category.name },
        ]}
      />
      <PageHeading
        eyebrow="Danh mục sản phẩm"
        title={category.name}
        description={category.description}
      />

      {prodLoading ? (
        <ProductGridSkeleton />
      ) : prodError ? (
        <div className="rounded-card border border-dashed border-red-200 bg-red-50 px-6 py-16 text-center">
          <p className="font-semibold text-red-700">Không thể tải sản phẩm</p>
          <p className="mt-1 text-sm text-red-500">Vui lòng thử lại sau.</p>
        </div>
      ) : (
        <>
          <ProductGrid items={items} />
          {/* Pagination — hiển thị kể cả khi chỉ có 1 trang */}
          <Pagination
            page={page}
            totalPages={totalPages}
            total={total}
            onPageChange={handlePageChange}
          />
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Page component
// ---------------------------------------------------------------------------

export default function CategoryPage({ params }: { params: Promise<{ slug: string }> | { slug: string } }) {
  // Next.js 15 makes params a Promise; support both for compatibility
  const resolvedParams = typeof (params as Promise<{ slug: string }>).then === "function"
    ? use(params as Promise<{ slug: string }>)
    : (params as { slug: string });

  return <CategoryContent slug={resolvedParams.slug} />;
}
