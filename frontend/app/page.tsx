"use client";

import Link from "next/link";
import { useNewProducts, useBestSellers, useCategories, useProducts } from "@/lib/api/hooks";
import { ProductGrid } from "@/components/product/product-grid";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/error-state";
import { EmptyState } from "@/components/ui/empty-state";
import { SafeImage } from "@/components/ui/safe-image";
import { resolveImage } from "@/lib/api/mappers";
import type { Product } from "@/lib/types";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function SectionHeader({
  eyebrow,
  title,
  description,
  href,
  linkLabel = "Xem tất cả",
}: {
  eyebrow: string;
  title: string;
  description?: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <div className="mb-8 flex items-end justify-between gap-4">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h2 className="mt-2 text-2xl font-bold tracking-tight text-secondary sm:text-3xl">{title}</h2>
        {description && (
          <p className="mt-2 max-w-xl text-sm leading-6 text-text-secondary">{description}</p>
        )}
      </div>
      {href && (
        <Link
          href={href}
          className="shrink-0 text-sm font-semibold text-primary underline-offset-4 hover:underline"
        >
          {linkLabel}
        </Link>
      )}
    </div>
  );
}

// Skeleton loader for product grids
function ProductGridSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">
      {Array.from({ length: 4 }).map((_, i) => (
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

function ProductSectionError({ onRetry }: { onRetry?: () => void }) {
  return (
    <ErrorState
      title="Không thể tải sản phẩm"
      message="Vui lòng thử lại sau."
      onRetry={onRetry}
      compact
    />
  );
}

// ---------------------------------------------------------------------------
// New Products section
// ---------------------------------------------------------------------------

function NewProductsSection() {
  const { data, isLoading, isError, refetch } = useNewProducts(4);
  return (
    <section className="page-shell section-space border-t border-border">
      <SectionHeader
        eyebrow="New Products"
        title="Sản phẩm mới"
        description="Những lựa chọn công nghệ mới được cập nhật."
        href="/products"
      />
      {isLoading ? (
        <ProductGridSkeleton />
      ) : isError ? (
        <ProductSectionError onRetry={() => refetch()} />
      ) : (
        <ProductGrid items={data ?? []} />
      )}
    </section>
  );
}

// ---------------------------------------------------------------------------
// Best Sellers section
// ---------------------------------------------------------------------------

function BestSellersSection() {
  const { data, isLoading, isError, refetch } = useBestSellers(4);
  return (
    <section className="page-shell section-space border-t border-border">
      <SectionHeader
        eyebrow="Best Sellers"
        title="Sản phẩm bán chạy"
        description="Các sản phẩm được khách hàng quan tâm nhiều nhất."
        href="/products"
      />
      {isLoading ? (
        <ProductGridSkeleton />
      ) : isError ? (
        <ProductSectionError onRetry={() => refetch()} />
      ) : (
        <ProductGrid items={data ?? []} />
      )}
    </section>
  );
}

// ---------------------------------------------------------------------------
// Per-category section
// ---------------------------------------------------------------------------

function CategorySection({ slug, name, description }: { slug: string; name: string; description?: string }) {
  const { data, isLoading, isError, refetch } = useProducts({ categorySlug: slug, limit: 4 });
  const items: Product[] = data?.items ?? [];
  return (
    <section className="page-shell section-space border-t border-border">
      <SectionHeader
        eyebrow="Danh mục"
        title={name}
        description={description}
        href={`/categories/${slug}`}
        linkLabel="Xem danh mục"
      />
      {isLoading ? (
        <ProductGridSkeleton />
      ) : isError ? (
        <ProductSectionError onRetry={() => refetch()} />
      ) : (
        <ProductGrid items={items} />
      )}
    </section>
  );
}

// ---------------------------------------------------------------------------
// Category grid (uses useCategories)
// ---------------------------------------------------------------------------

// Ảnh đại diện từng danh mục (đặt trong public/images/products). Slug không có trong bảng thì hiện khung trống.
const CATEGORY_IMAGES: Record<string, string> = {
  "bo-mach-chu": "/images/products/mainboard.svg",
  "bo-vi-xu-ly": "/images/products/cpu.svg",
  "card-do-hoa": "/images/products/gpu.svg",
  laptop: "/images/products/laptop.svg",
  "man-hinh": "/images/products/monitor.svg",
  "o-cung-ssd": "/images/products/ssd.svg",
  ram: "/images/products/ram.svg",
};

function CategoryGrid() {
  const { data: categories, isLoading, isError, refetch } = useCategories();

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
        {Array.from({ length: 7 }).map((_, i) => (
          <div
            key={i}
            className="animate-pulse flex min-h-32 flex-col justify-between rounded-card border border-border bg-white p-4"
            aria-hidden="true"
          >
            <div className="h-3 w-1/3 rounded bg-slate-100" />
            <div className="space-y-1 mt-4">
              <div className="h-4 w-2/3 rounded bg-slate-100" />
              <div className="h-3 w-full rounded bg-slate-100" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <ErrorState
        title="Không thể tải danh mục"
        message="Vui lòng thử lại sau."
        onRetry={() => refetch()}
        compact
      />
    );
  }

  if (!categories?.length) {
    return (
      <EmptyState
        title="Chưa có danh mục sản phẩm"
        description="Danh mục sẽ được cập nhật sớm."
        compact
      />
    );
  }

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
      {categories.map((category) => (
        <Link
          key={category.slug}
          href={`/categories/${category.slug}`}
          className="group flex flex-col gap-3 rounded-card border border-border bg-white p-4 transition hover:border-primary/40 hover:bg-primary-soft"
        >
          <div className="relative aspect-[20/9] w-full overflow-hidden rounded-lg">
            <SafeImage
              src={resolveImage(CATEGORY_IMAGES[category.slug])}
              alt={category.name}
              sizes="(min-width: 1280px) 160px, (min-width: 640px) 25vw, 50vw"
            />
          </div>
          <div>
            <p className="text-[15px] font-semibold text-secondary transition group-hover:text-primary">
              {category.name}
            </p>
            {category.description && (
              <p className="mt-1 line-clamp-2 text-xs leading-5 text-text-muted">
                {category.description}
              </p>
            )}
          </div>
        </Link>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Featured category sections (first 3 real categories from API)
// ---------------------------------------------------------------------------

function FeaturedCategorySections() {
  const { data: categories, isLoading } = useCategories();

  if (isLoading) {
    return (
      <>
        {Array.from({ length: 3 }).map((_, i) => (
          <section key={i} className="page-shell section-space border-t border-border">
            <div className="mb-8 h-20 animate-pulse rounded-xl bg-slate-100" />
            <ProductGridSkeleton />
          </section>
        ))}
      </>
    );
  }

  const featured = (categories ?? []).slice(0, 3);

  return (
    <>
      {featured.map((cat) => (
        <CategorySection
          key={cat.slug}
          slug={cat.slug}
          name={cat.name}
          description={cat.description}
        />
      ))}
    </>
  );
}

// ---------------------------------------------------------------------------
// Main page
// ---------------------------------------------------------------------------

export default function HomePage() {
  return (
    <>
      {/* Hero */}
      <section className="page-shell pt-6 md:pt-8">
        <div className="relative overflow-hidden rounded-3xl border border-border bg-white">
          <div
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_80%_at_85%_0%,rgba(37,99,235,0.12),transparent),radial-gradient(40%_60%_at_0%_100%,rgba(12,133,153,0.08),transparent)]"
            aria-hidden="true"
          />
          <div className="relative px-6 py-12 sm:px-10 md:px-14 md:py-20">
            <p className="inline-flex rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-primary">
              PCStore Technology
            </p>
            <h1 className="mt-5 max-w-xl text-4xl font-extrabold leading-[1.1] tracking-tight text-secondary sm:text-5xl md:text-[56px]">
              Nâng cấp trải nghiệm{" "}
              <span className="text-primary">công nghệ</span> của bạn.
            </h1>
            <p className="mt-5 max-w-lg text-base leading-7 text-text-secondary">
              Laptop, PC và linh kiện máy tính được tuyển chọn cho học tập, làm việc, gaming và sáng tạo.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link href="/products">Khám phá sản phẩm</Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link href="/products?sort=price-desc">Sản phẩm nổi bật</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Value props strip */}
      <section className="page-shell py-10">
        <div className="grid gap-px overflow-hidden rounded-card border border-border bg-border sm:grid-cols-3">
          {(
            [
              ["01", "Giao hàng thuận tiện", "Thông tin vận chuyển rõ ràng khi thanh toán."],
              ["02", "Thông tin minh bạch", "Giá và cấu hình hiển thị đầy đủ, dễ so sánh."],
              ["03", "Hỗ trợ khách hàng", "Đồng hành cùng bạn chọn cấu hình phù hợp."],
            ] as const
          ).map(([n, t, d]) => (
            <div key={n} className="bg-white p-5">
              <p className="text-xs font-semibold tabular-nums text-primary">{n}</p>
              <p className="mt-2 text-sm font-semibold text-secondary">{t}</p>
              <p className="mt-1 text-xs leading-5 text-text-muted">{d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Category grid */}
      <section className="page-shell section-space pt-6">
        <SectionHeader
          eyebrow="Danh mục sản phẩm"
          title="Khám phá theo nhu cầu"
          description="Tìm nhanh linh kiện và thiết bị phù hợp với cấu hình của bạn."
          href="/products"
          linkLabel="Tất cả sản phẩm"
        />
        <CategoryGrid />
      </section>

      {/* New Products */}
      <NewProductsSection />

      {/* Best Sellers */}
      <BestSellersSection />

      {/* Featured category sections (first 3 from API) */}
      <FeaturedCategorySections />
    </>
  );
}