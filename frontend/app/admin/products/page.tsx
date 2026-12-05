"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { adminFetch } from "@/lib/admin-auth";
import { Pagination } from "@/components/ui/pagination";
import { Plus, Pencil, Trash2, Search, RefreshCw } from "lucide-react";

const PAGE_SIZE = 10;
const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001/api";

type ProductVariant = {
  selling_price: number;
  discount_price: number | null;
  stock_quantity: number;
  status: boolean;
};

type Product = {
  _id: string;
  name: string;
  brand_name?: string;
  category_name?: string;
  status: boolean;
  variants: ProductVariant[];
};

function formatCurrency(value: number) {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(value);
}

function readMessage(data: unknown, fallback: string): string {
  if (data && typeof data === "object" && "message" in data) {
    const message = (data as { message?: string | string[] }).message;
    if (Array.isArray(message)) return message.join("; ");
    if (typeof message === "string" && message.trim()) return message;
  }
  return fallback;
}

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [totalItems, setTotalItems] = useState(0);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const params = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) });
      if (debouncedSearch) params.set("search", debouncedSearch);
      const response = await adminFetch(`${API}/admin/products?${params}`);
      const data: unknown = await response.json().catch(() => null);
      if (!response.ok) throw new Error(readMessage(data, "Không thể tải danh sách sản phẩm."));

      const body = data as { items?: Product[]; data?: Product[] | { items?: Product[] } } | Product[] | null;
      const items = Array.isArray(body)
        ? body
        : Array.isArray(body?.items)
          ? body.items
          : Array.isArray(body?.data)
            ? body.data
            : body?.data && !Array.isArray(body.data)
              ? body.data.items ?? []
              : [];
      setProducts(items);
      const meta = body && !Array.isArray(body) ? (body as { total?: number; totalPages?: number }) : {};
      setTotalItems(meta.total ?? items.length);
      setTotalPages(meta.totalPages ?? (items.length ? 1 : 0));
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Không thể tải danh sách sản phẩm.");
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch]);

  // Tìm kiếm phía server, chờ 400ms sau khi ngừng gõ rồi quay về trang 1
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  const filtered = products;

  async function handleDelete(product: Product) {
    const accepted = window.confirm(
      `Ẩn sản phẩm "${product.name}" khỏi cửa hàng? Dữ liệu vẫn được giữ để bảo toàn lịch sử đơn hàng.`,
    );
    if (!accepted) return;

    setDeleting(product._id);
    setActionError("");
    try {
      const response = await adminFetch(`${API}/admin/products/${product._id}`, { method: "DELETE" });
      const data: unknown = await response.json().catch(() => null);
      if (!response.ok) throw new Error(readMessage(data, "Không thể ẩn sản phẩm."));
      await loadProducts();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Không thể ẩn sản phẩm.");
    } finally {
      setDeleting(null);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-secondary">Sản phẩm</h1>
          <p className="mt-1 text-sm text-text-muted">Quản lý sản phẩm, biến thể, tồn kho và hình ảnh.</p>
        </div>
        <Link
          href="/admin/products/new"
          className="flex items-center gap-2 rounded-control bg-primary px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-primary-hover"
        >
          <Plus size={16} aria-hidden="true" /> Thêm sản phẩm
        </Link>
      </div>

      <div className="relative">
        <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" aria-hidden="true" />
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Tìm theo tên sản phẩm hoặc thương hiệu…"
          aria-label="Tìm kiếm sản phẩm"
          className="select-control pl-9"
        />
      </div>

      {actionError && (
        <div className="rounded-lg border border-danger/20 bg-danger/5 px-4 py-3 text-sm text-danger" role="alert">
          {actionError}
        </div>
      )}

      <div className="surface-card overflow-x-auto">
        <table className="w-full min-w-[980px] text-left text-sm">
          <thead className="border-b border-border bg-surface-muted text-text-secondary">
            <tr>
              <th className="px-4 py-3 font-semibold">Tên sản phẩm</th>
              <th className="px-4 py-3 font-semibold">Thương hiệu</th>
              <th className="px-4 py-3 font-semibold">Danh mục</th>
              <th className="px-4 py-3 font-semibold">Giá từ</th>
              <th className="px-4 py-3 font-semibold">Variants</th>
              <th className="px-4 py-3 font-semibold">Tồn kho</th>
              <th className="px-4 py-3 font-semibold">Trạng thái</th>
              <th className="px-4 py-3 text-right font-semibold">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {loading ? (
              <tr><td colSpan={8} className="py-12 text-center text-text-muted">Đang tải danh sách sản phẩm…</td></tr>
            ) : loadError ? (
              <tr>
                <td colSpan={8} className="py-10 text-center">
                  <p className="mb-3 text-sm text-danger" role="alert">{loadError}</p>
                  <button onClick={() => void loadProducts()} className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium text-secondary hover:bg-surface-muted">
                    <RefreshCw size={14} /> Thử tải lại
                  </button>
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={8} className="py-12 text-center text-text-muted">
                {debouncedSearch ? "Không tìm thấy sản phẩm phù hợp." : "Chưa có sản phẩm nào."}
              </td></tr>
            ) : filtered.map((product) => {
              const variants = product.variants ?? [];
              const activeVariants = variants.filter((variant) => variant.status !== false);
              const prices = (activeVariants.length ? activeVariants : variants)
                .map((variant) => variant.discount_price ?? variant.selling_price)
                .filter((price) => Number.isFinite(price));
              const minPrice = prices.length ? Math.min(...prices) : null;
              const stock = activeVariants.reduce((sum, variant) => sum + (Number(variant.stock_quantity) || 0), 0);

              return (
                <tr key={product._id} className="transition-colors hover:bg-surface-muted">
                  <td className="max-w-xs truncate px-4 py-3 font-medium text-secondary">{product.name}</td>
                  <td className="px-4 py-3 text-text-secondary">{product.brand_name || "—"}</td>
                  <td className="px-4 py-3 text-text-secondary">{product.category_name || "—"}</td>
                  <td className="px-4 py-3 font-semibold text-primary">{minPrice === null ? "—" : formatCurrency(minPrice)}</td>
                  <td className="px-4 py-3 text-text-secondary">{activeVariants.length} đang bán / {variants.length} tổng</td>
                  <td className="px-4 py-3 text-text-secondary">{stock.toLocaleString("vi-VN")}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${product.status ? "bg-success/10 text-success" : "bg-danger/10 text-danger"}`}>
                      {product.status ? "Đang bán" : "Đã ẩn"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Link href={`/admin/products/${product._id}`} className="rounded-lg p-1.5 text-text-muted transition-colors hover:bg-primary-soft hover:text-primary" aria-label={`Sửa ${product.name}`}>
                        <Pencil size={15} />
                      </Link>
                      <button
                        onClick={() => void handleDelete(product)}
                        disabled={deleting === product._id || !product.status}
                        className="rounded-lg p-1.5 text-text-muted transition-colors hover:bg-danger/10 hover:text-danger disabled:cursor-not-allowed disabled:opacity-40"
                        aria-label={`Ẩn ${product.name}`}
                        title={product.status ? "Ẩn sản phẩm" : "Sản phẩm đã ẩn"}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <Pagination
        page={page}
        totalPages={totalPages}
        total={totalItems}
        itemLabel="sản phẩm"
        className="mt-0"
        onPageChange={setPage}
      />
      <p className="text-xs text-text-muted">Tổng tồn kho được tính trên các variant đang bán.</p>
    </div>
  );
}
