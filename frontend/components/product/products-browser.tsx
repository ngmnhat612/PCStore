"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useProducts, useBrands } from "@/lib/api/hooks";
import { ProductGrid } from "@/components/product/product-grid";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { SafeImage } from "@/components/ui/safe-image";
import { Pagination } from "@/components/ui/pagination";
import { formatPrice } from "@/lib/utils";
import type { UiSort } from "@/lib/api/mappers";

// ---------------------------------------------------------------------------
// Debounce hook
// ---------------------------------------------------------------------------

function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

// ---------------------------------------------------------------------------
// Skeleton
// ---------------------------------------------------------------------------

function GridSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="animate-pulse rounded-card border border-border bg-white p-4">
          <div className="aspect-square rounded-xl bg-slate-100" />
          <div className="mt-4 space-y-2">
            <div className="h-3 w-1/2 rounded bg-slate-100" />
            <div className="h-4 w-3/4 rounded bg-slate-100" />
            <div className="h-5 w-1/2 rounded bg-slate-100" />
          </div>
        </div>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Sort options
// ---------------------------------------------------------------------------

const SORT_OPTIONS: { value: UiSort; label: string }[] = [
  { value: "name-asc", label: "Tên A – Z" },
  { value: "name-desc", label: "Tên Z – A" },
  { value: "price-asc", label: "Giá tăng dần" },
  { value: "price-desc", label: "Giá giảm dần" },
];

const PAGE_SIZE = 12;

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

export function ProductsBrowser({
  initialCategory,
  initialQuery = "",
  initialSort,
}: {
  initialCategory?: string;
  initialQuery?: string;
  initialSort?: string;
}) {
  // ---- raw input state (not yet sent to API) ----
  const [queryInput, setQueryInput] = useState(initialQuery);
  const [minPriceInput, setMinPriceInput] = useState("");
  const [maxPriceInput, setMaxPriceInput] = useState("");

  // ---- active filter state (sent to API) ----
  const [brand, setBrand] = useState("all");
  const [minPrice, setMinPrice] = useState<number | undefined>();
  const [maxPrice, setMaxPrice] = useState<number | undefined>();
  const [minRating, setMinRating] = useState<number | undefined>();
  const [sort, setSort] = useState<UiSort>(
    SORT_OPTIONS.some((o) => o.value === initialSort)
      ? (initialSort as UiSort)
      : "name-asc"
  );
  const [page, setPage] = useState(1);
  const [view, setView] = useState<"grid" | "list">("grid");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // ---- price input validation ----
  const [priceError, setPriceError] = useState("");

  // ---- debounced search query ----
  const debouncedQuery = useDebounce(queryInput.trim(), 400);

  // Reset page on filter change
  const isFirstRender = useRef(true);
  useEffect(() => {
    if (isFirstRender.current) { isFirstRender.current = false; return; }
    setPage(1);
  }, [debouncedQuery, brand, minPrice, maxPrice, minRating, sort, initialCategory]);

  // ---- API calls ----
  const { data, isLoading, isError } = useProducts({
    search: debouncedQuery || undefined,
    categorySlug: initialCategory,
    brand: brand !== "all" ? brand : undefined,
    priceMin: minPrice,
    priceMax: maxPrice,
    rating: minRating,
    sort,
    page,
    limit: PAGE_SIZE,
  });

  const { data: brandsData = [] } = useBrands();

  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = data?.totalPages ?? 1;

  // ---- helpers ----
  function applyPriceFilter() {
    const min = minPriceInput ? Number(minPriceInput) : undefined;
    const max = maxPriceInput ? Number(maxPriceInput) : undefined;
    if (min !== undefined && max !== undefined && min > max) {
      setPriceError("Giá tối thiểu không được lớn hơn giá tối đa.");
      return;
    }
    setPriceError("");
    setMinPrice(min);
    setMaxPrice(max);
    setPage(1);
  }

  function clearPriceFilter() {
    setMinPriceInput("");
    setMaxPriceInput("");
    setMinPrice(undefined);
    setMaxPrice(undefined);
    setPriceError("");
  }

  function reset() {
    setQueryInput("");
    setBrand("all");
    setMinPriceInput("");
    setMaxPriceInput("");
    setMinPrice(undefined);
    setMaxPrice(undefined);
    setMinRating(undefined);
    setPriceError("");
    setSort("name-asc");
    setPage(1);
  }

  const hasActiveFilters =
    queryInput.trim() ||
    brand !== "all" ||
    minPrice !== undefined ||
    maxPrice !== undefined ||
    minRating !== undefined;

  // ---- filter panel (shared between desktop sidebar & mobile drawer) ----
  const filterPanel = (
    <div className="space-y-5">
      {/* Brand */}
      <div>
        <label className="field-label" htmlFor="brand-filter">
          Thương hiệu
        </label>
        <select
          id="brand-filter"
          value={brand}
          onChange={(e) => { setBrand(e.target.value); setPage(1); }}
          className="select-control"
        >
          <option value="all">Tất cả thương hiệu</option>
          {brandsData.map((b) => (
            <option key={b._id} value={b.name}>
              {b.name}
            </option>
          ))}
        </select>
      </div>

      {/* Price range */}
      <div className="border-t border-border pt-4">
        <h3 className="field-label">Khoảng giá (VNĐ)</h3>
        <div className="grid grid-cols-2 gap-2">
          <Input
            aria-label="Giá tối thiểu"
            type="number"
            min="0"
            placeholder="Từ"
            value={minPriceInput}
            onChange={(e) => setMinPriceInput(e.target.value)}
          />
          <Input
            aria-label="Giá tối đa"
            type="number"
            min="0"
            placeholder="Đến"
            value={maxPriceInput}
            onChange={(e) => setMaxPriceInput(e.target.value)}
          />
        </div>
        {priceError && (
          <p className="mt-1 text-xs text-red-500">{priceError}</p>
        )}
        <div className="mt-2 flex gap-2">
          <Button size="sm" variant="outline" className="flex-1" onClick={applyPriceFilter}>
            Áp dụng
          </Button>
          {(minPrice !== undefined || maxPrice !== undefined) && (
            <Button size="sm" variant="outline" onClick={clearPriceFilter}>
              Xóa
            </Button>
          )}
        </div>
      </div>

      {/* Rating */}
      <div className="border-t border-border pt-4">
        <label className="field-label" htmlFor="rating-filter">
          Đánh giá tối thiểu
        </label>
        <select
          id="rating-filter"
          value={minRating ?? "all"}
          onChange={(e) => {
            setMinRating(e.target.value === "all" ? undefined : Number(e.target.value));
            setPage(1);
          }}
          className="select-control"
        >
          <option value="all">Tất cả đánh giá</option>
          <option value="3">Từ 3 sao trở lên</option>
          <option value="4">Từ 4 sao trở lên</option>
          <option value="4.5">Từ 4.5 sao trở lên</option>
        </select>
      </div>

      <Button variant="outline" className="w-full" onClick={reset}>
        Xóa tất cả bộ lọc
      </Button>
    </div>
  );

  return (
    <div>
      {/* Top bar: result count + sort + view toggle */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          {isLoading ? (
            <span className="h-4 w-32 animate-pulse rounded bg-slate-100" />
          ) : (
            <p className="text-sm">
              <span className="font-semibold text-secondary">{total} sản phẩm</span>{" "}
              <span className="text-text-muted">được tìm thấy</span>
            </p>
          )}
          {hasActiveFilters && (
            <button
              onClick={reset}
              className="text-xs font-medium text-primary underline-offset-4 hover:underline"
            >
              Xóa bộ lọc
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Sort */}
          <div className="flex items-center gap-2">
            <label htmlFor="sort-select" className="whitespace-nowrap text-xs text-text-muted">
              Sắp xếp:
            </label>
            <select
              id="sort-select"
              value={sort}
              onChange={(e) => { setSort(e.target.value as UiSort); setPage(1); }}
              className="h-9 rounded-lg border border-border bg-white px-3 text-xs font-medium text-secondary transition hover:border-slate-300"
            >
              {SORT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>

          {/* Grid / list view toggle */}
          <div className="hidden rounded-lg border border-border bg-white p-0.5 text-xs font-medium sm:flex">
            <button
              onClick={() => setView("grid")}
              aria-pressed={view === "grid"}
              className={`rounded-md px-3 py-1.5 transition ${view === "grid" ? "bg-secondary text-white" : "text-text-secondary hover:text-secondary"}`}
            >
              Lưới
            </button>
            <button
              onClick={() => setView("list")}
              aria-pressed={view === "list"}
              className={`rounded-md px-3 py-1.5 transition ${view === "list" ? "bg-secondary text-white" : "text-text-secondary hover:text-secondary"}`}
            >
              Danh sách
            </button>
          </div>

          {/* Mobile filter toggle */}
          <Button
            variant="outline"
            size="sm"
            className="lg:hidden"
            onClick={() => setMobileFiltersOpen(!mobileFiltersOpen)}
          >
            Bộ lọc
          </Button>
        </div>
      </div>

      {/* Search bar */}
      <div className="mb-5 flex gap-2">
        <div className="relative min-w-0 flex-1">
          <Input
            value={queryInput}
            onChange={(e) => setQueryInput(e.target.value)}
            placeholder="Tìm theo tên sản phẩm..."
            aria-label="Tìm kiếm sản phẩm"
            className="pr-8"
          />
          {queryInput && (
            <button
              onClick={() => setQueryInput("")}
              aria-label="Xóa từ khóa"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-muted transition hover:text-secondary"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* Active filter badges */}
      {hasActiveFilters && (
        <div className="mb-4 flex flex-wrap items-center gap-2">
          {debouncedQuery && (
            <Badge className="gap-1">
              Từ khóa: {debouncedQuery}
              <button onClick={() => setQueryInput("")} aria-label="Xóa từ khóa" className="ml-1">✕</button>
            </Badge>
          )}
          {brand !== "all" && (
            <Badge className="gap-1">
              Thương hiệu: {brand}
              <button onClick={() => { setBrand("all"); setPage(1); }} aria-label="Xóa brand" className="ml-1">✕</button>
            </Badge>
          )}
          {(minPrice !== undefined || maxPrice !== undefined) && (
            <Badge className="gap-1">
              Giá:{" "}
              {minPrice !== undefined ? formatPrice(minPrice) : "0"}
              {" – "}
              {maxPrice !== undefined ? formatPrice(maxPrice) : "∞"}
              <button onClick={clearPriceFilter} aria-label="Xóa giá" className="ml-1">✕</button>
            </Badge>
          )}
          {minRating !== undefined && (
            <Badge className="gap-1">
              Từ {minRating}★
              <button onClick={() => { setMinRating(undefined); setPage(1); }} aria-label="Xóa đánh giá" className="ml-1">✕</button>
            </Badge>
          )}
        </div>
      )}

      {/* Layout: sidebar + content */}
      <div className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
        {/* Desktop sidebar */}
        <aside className="hidden self-start rounded-card border border-border bg-white p-5 lg:sticky lg:top-36 lg:block">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-secondary">Bộ lọc</h2>
            <Badge variant="secondary">3 tiêu chí</Badge>
          </div>
          {filterPanel}
        </aside>

        <div>
          {/* Mobile filter drawer */}
          {mobileFiltersOpen && (
            <div className="mb-5 rounded-card border border-border bg-white p-4 lg:hidden">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-sm font-semibold">Bộ lọc sản phẩm</h2>
                <button
                  onClick={() => setMobileFiltersOpen(false)}
                  className="text-xs font-medium text-text-secondary"
                >
                  Đóng
                </button>
              </div>
              {filterPanel}
            </div>
          )}

          {/* Product list */}
          {isLoading ? (
            <GridSkeleton />
          ) : isError ? (
            <div className="rounded-card border border-dashed border-red-200 bg-red-50 px-6 py-16 text-center">
              <p className="font-semibold text-red-700">Không thể tải sản phẩm</p>
              <p className="mt-1 text-sm text-red-500">Vui lòng thử lại sau.</p>
            </div>
          ) : view === "grid" ? (
            <ProductGrid items={items} />
          ) : (
            <div className="space-y-3">
              {items.length === 0 ? (
                <div className="rounded-card border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
                  <p className="font-semibold text-secondary">Không tìm thấy sản phẩm phù hợp</p>
                  <p className="mt-1 text-sm text-text-muted">Thử thay đổi từ khóa hoặc điều chỉnh bộ lọc.</p>
                </div>
              ) : (
                items.map((product) => (
                  <div
                    key={product.id}
                    className="flex gap-4 rounded-card border border-border bg-white p-3 transition hover:border-slate-300"
                  >
                    <div className="relative aspect-square w-28 shrink-0 overflow-hidden rounded-lg bg-surface-muted">
                      <SafeImage src={product.image} alt={product.name} sizes="112px" className="p-3" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/products/${product.slug}`}
                        className="font-semibold text-secondary transition hover:text-primary"
                      >
                        {product.name}
                      </Link>
                      <p className="mt-1 text-xs text-text-muted">
                        {product.brand} · {product.categoryLabel}
                      </p>
                      <p className="price mt-2 text-primary">{formatPrice(product.price)}</p>
                      <p className="mt-1 line-clamp-2 text-xs text-text-secondary">{product.shortDescription}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* Pagination — hiển thị kể cả khi chỉ có 1 trang, ẩn khi totalPages === 0 */}
          {!isLoading && !isError && (
            <Pagination
              page={page}
              totalPages={totalPages}
              total={total}
              onPageChange={setPage}
            />
          )}
        </div>
      </div>
    </div>
  );
}
