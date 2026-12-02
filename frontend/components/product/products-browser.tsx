"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ProductGrid } from "@/components/product/product-grid";
import { products, categories } from "@/lib/products";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { SafeImage } from "@/components/ui/safe-image";
import { formatPrice } from "@/lib/utils";

export function ProductsBrowser({ initialCategory, initialQuery = "", initialSort }: { initialCategory?: string; initialQuery?: string; initialSort?: string }) {
  const [query, setQuery] = useState(initialQuery);
  const [brand, setBrand] = useState("all");
  const [category, setCategory] = useState(initialCategory || "all");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [minRating, setMinRating] = useState("all");
  const [sort, setSort] = useState(["name-asc", "name-desc", "price-asc", "price-desc"].includes(initialSort || "") ? (initialSort as string) : "name-asc");
  const [page, setPage] = useState(1);
  const [view, setView] = useState<"grid" | "list">("grid");
  const pageSize = 4;
  const brands = Array.from(new Set(products.map((product) => product.brand))).sort();

  const filtered = useMemo(() => {
    const result = products.filter((product) => {
      const text = `${product.name} ${product.brand} ${product.categoryLabel}`.toLowerCase();
      const matchesQuery = !query.trim() || text.includes(query.toLowerCase().trim());
      const matchesBrand = brand === "all" || product.brand === brand;
      const matchesCategory = category === "all" || product.category === category;
      const matchesMin = !minPrice || product.price >= Number(minPrice);
      const matchesMax = !maxPrice || product.price <= Number(maxPrice);
      const matchesRating = minRating === "all" || product.rating >= Number(minRating);
      return matchesQuery && matchesBrand && matchesCategory && matchesMin && matchesMax && matchesRating;
    });
    result.sort((a, b) => {
      if (sort === "name-asc") return a.name.localeCompare(b.name, "vi");
      if (sort === "name-desc") return b.name.localeCompare(a.name, "vi");
      if (sort === "price-asc") return a.price - b.price;
      return b.price - a.price;
    });
    return result;
  }, [query, brand, category, minPrice, maxPrice, minRating, sort]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const visible = filtered.slice((page - 1) * pageSize, page * pageSize);
  const changeFilter = (setter: (value: string) => void, value: string) => { setter(value); setPage(1); };
  const reset = () => { setQuery(""); setBrand("all"); setCategory(initialCategory || "all"); setMinPrice(""); setMaxPrice(""); setMinRating("all"); setSort("name-asc"); setPage(1); };
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const filterPanel = <div className="space-y-5">
    <div><h3 className="mb-3 text-[13px] font-semibold text-secondary">Danh mục</h3><div className="space-y-2">{categories.map((item) => <label key={item.slug} className="flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-sm text-text-secondary transition hover:bg-surface-muted"><span className="flex items-center gap-2"><input type="radio" name="category" checked={category === item.slug} onChange={() => changeFilter(setCategory, item.slug)} className="accent-primary"/>{item.name}</span><span className="text-xs text-text-muted">{products.filter((product) => product.category === item.slug).length}</span></label>)}<label className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-text-secondary transition hover:bg-surface-muted"><input type="radio" name="category" checked={category === "all"} onChange={() => changeFilter(setCategory, "all")} className="accent-primary"/>Tất cả danh mục</label></div></div>
    <div className="border-t border-border pt-4"><label className="field-label" htmlFor="brand">Thương hiệu</label><select id="brand" value={brand} onChange={(event) => changeFilter(setBrand, event.target.value)} className="select-control"><option value="all">Tất cả thương hiệu</option>{brands.map((item) => <option key={item} value={item}>{item}</option>)}</select></div>
    <div className="border-t border-border pt-4"><h3 className="field-label">Khoảng giá (VNĐ)</h3><div className="grid grid-cols-2 gap-2"><Input aria-label="Giá thấp nhất" type="number" min="0" placeholder="Từ" value={minPrice} onChange={(event) => changeFilter(setMinPrice, event.target.value)}/><Input aria-label="Giá cao nhất" type="number" min="0" placeholder="Đến" value={maxPrice} onChange={(event) => changeFilter(setMaxPrice, event.target.value)}/></div></div>
    <div className="border-t border-border pt-4"><label className="field-label" htmlFor="rating-filter">Đánh giá tối thiểu</label><select id="rating-filter" value={minRating} onChange={(event) => changeFilter(setMinRating, event.target.value)} className="select-control"><option value="all">Tất cả đánh giá</option><option value="4">Từ 4 sao</option><option value="4.5">Từ 4.5 sao</option></select></div>
    <Button variant="outline" className="w-full" onClick={reset}>Xóa bộ lọc</Button>
  </div>;

  return <div>
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm"><span className="font-semibold text-secondary">{filtered.length} sản phẩm</span> <span className="text-text-muted">được tìm thấy</span></p>
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-2"><label htmlFor="sort" className="whitespace-nowrap text-xs text-text-muted">Sắp xếp:</label><select id="sort" value={sort} onChange={(event) => changeFilter(setSort, event.target.value)} className="h-9 rounded-lg border border-border bg-white px-3 text-xs font-medium text-secondary transition hover:border-slate-300"><option value="name-asc">Tên A – Z</option><option value="name-desc">Tên Z – A</option><option value="price-asc">Giá tăng dần</option><option value="price-desc">Giá giảm dần</option></select></div>
        <div className="hidden rounded-lg border border-border bg-white p-0.5 text-xs font-medium sm:flex"><button onClick={() => setView("grid")} aria-pressed={view === "grid"} className={`rounded-md px-3 py-1.5 transition ${view === "grid" ? "bg-secondary text-white" : "text-text-secondary hover:text-secondary"}`}>Lưới</button><button onClick={() => setView("list")} aria-pressed={view === "list"} className={`rounded-md px-3 py-1.5 transition ${view === "list" ? "bg-secondary text-white" : "text-text-secondary hover:text-secondary"}`}>Danh sách</button></div>
        <Button variant="outline" size="sm" className="lg:hidden" onClick={() => setMobileFiltersOpen(!mobileFiltersOpen)}>Bộ lọc</Button>
      </div>
    </div>
    <div className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
      <aside className="hidden self-start rounded-card border border-border bg-white p-5 lg:sticky lg:top-36 lg:block"><div className="mb-4 flex items-center justify-between"><h2 className="text-sm font-semibold text-secondary">Bộ lọc</h2><Badge variant="secondary">3+ tiêu chí</Badge></div>{filterPanel}</aside>
      <div>
        {mobileFiltersOpen && <div className="mb-5 rounded-card border border-border bg-white p-4 lg:hidden"><div className="mb-4 flex items-center justify-between"><h2 className="text-sm font-semibold">Bộ lọc sản phẩm</h2><button onClick={() => setMobileFiltersOpen(false)} className="text-xs font-medium text-text-secondary">Đóng</button></div>{filterPanel}</div>}
        {query && <div className="mb-3 flex items-center gap-2 text-sm">Từ khóa: <Badge>{query}</Badge><button className="text-primary" onClick={() => changeFilter(setQuery, "")}>Xóa</button></div>}
        {view === "grid" ? <ProductGrid items={visible}/> : <div className="space-y-3">{visible.map((product) => <div key={product.id} className="flex gap-4 rounded-card border border-border bg-white p-3 transition hover:border-slate-300"><div className="relative aspect-square w-28 shrink-0 overflow-hidden rounded-lg bg-surface-muted"><SafeImage src={product.image} alt={product.name} sizes="112px" className="p-3"/></div><div className="min-w-0 flex-1"><Link href={`/products/${product.slug}`} className="font-semibold text-secondary transition hover:text-primary">{product.name}</Link><p className="mt-1 text-xs text-text-muted">{product.brand} · {product.categoryLabel}</p><p className="price mt-2 text-primary">{formatPrice(product.price)}</p><p className="mt-1 line-clamp-2 text-xs text-text-secondary">{product.shortDescription}</p></div></div>)}</div>}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-6"><p className="text-xs text-text-muted">Trang {page}/{pageCount} · Hiển thị {visible.length} sản phẩm</p><nav aria-label="Phân trang" className="flex items-center gap-1"><Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage((value) => Math.max(1, value - 1))}>Trước</Button>{Array.from({ length: pageCount }, (_, index) => index + 1).map((number) => <button key={number} onClick={() => setPage(number)} aria-current={page === number ? "page" : undefined} className={`h-9 min-w-9 rounded-lg px-2 text-sm font-semibold transition ${page === number ? "bg-secondary text-white" : "border border-border bg-white text-secondary hover:border-slate-300"}`}>{number}</button>)}<Button variant="outline" size="sm" disabled={page === pageCount} onClick={() => setPage((value) => Math.min(pageCount, value + 1))}>Sau</Button></nav></div>
      </div>
    </div>
  </div>;
}
