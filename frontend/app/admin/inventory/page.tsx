"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { adminFetch } from "@/lib/admin-auth";
import { Pagination } from "@/components/ui/pagination";
import { AlertTriangle, PackageX, RefreshCw, Save, Search, Boxes } from "lucide-react";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001/api";
/** Variant có tồn kho <= ngưỡng này (và > 0) được coi là sắp hết hàng. */
const LOW_STOCK_THRESHOLD = 5;
const PAGE_SIZE = 20;

type ApiVariant = {
  _id: string;
  sku: string;
  variant_name: string;
  stock_quantity: number;
  status: boolean;
};

type ApiProduct = {
  _id: string;
  name: string;
  category_name?: string;
  status: boolean;
  variants: ApiVariant[];
};

type Row = {
  key: string;
  productId: string;
  productName: string;
  category: string;
  productActive: boolean;
  variantId: string;
  sku: string;
  variantName: string;
  variantActive: boolean;
  stock: number;
};

type Filter = "all" | "low" | "out";

function readMessage(data: unknown, fallback: string): string {
  if (data && typeof data === "object" && "message" in data) {
    const message = (data as { message?: string | string[] }).message;
    if (Array.isArray(message)) return message.join("; ");
    if (typeof message === "string" && message.trim()) return message;
  }
  return fallback;
}

export default function InventoryPage() {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [page, setPage] = useState(1);
  /** Giá trị đang gõ, key = variantId; chỉ có khi khác tồn kho đã lưu. */
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [savingKey, setSavingKey] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const products: ApiProduct[] = [];
      let page = 1;
      let totalPages = 1;
      do {
        const response = await adminFetch(`${API}/admin/products?limit=100&page=${page}`);
        const data: unknown = await response.json().catch(() => null);
        if (!response.ok) throw new Error(readMessage(data, "Không thể tải dữ liệu tồn kho."));
        const body = data as { items?: ApiProduct[]; totalPages?: number } | null;
        products.push(...(body?.items ?? []));
        totalPages = body?.totalPages ?? 1;
        page += 1;
      } while (page <= totalPages);

      setRows(
        products.flatMap((product) =>
          (product.variants ?? []).map((variant) => ({
            key: `${product._id}:${variant._id}`,
            productId: product._id,
            productName: product.name,
            category: product.category_name ?? "—",
            productActive: product.status !== false,
            variantId: variant._id,
            sku: variant.sku,
            variantName: variant.variant_name,
            variantActive: variant.status !== false,
            stock: Number(variant.stock_quantity) || 0,
          })),
        ),
      );
      setDrafts({});
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Không thể tải dữ liệu tồn kho.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const stats = useMemo(() => {
    const selling = rows.filter((row) => row.productActive && row.variantActive);
    return {
      totalUnits: selling.reduce((sum, row) => sum + row.stock, 0),
      low: selling.filter((row) => row.stock > 0 && row.stock <= LOW_STOCK_THRESHOLD).length,
      out: selling.filter((row) => row.stock === 0).length,
      variants: selling.length,
    };
  }, [rows]);

  const visible = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return rows
      .filter((row) => {
        if (filter === "out" && row.stock !== 0) return false;
        if (filter === "low" && !(row.stock > 0 && row.stock <= LOW_STOCK_THRESHOLD)) return false;
        if (!keyword) return true;
        return [row.productName, row.sku, row.variantName, row.category].some((value) =>
          value.toLowerCase().includes(keyword),
        );
      })
      .sort((a, b) => a.stock - b.stock || a.productName.localeCompare(b.productName, "vi"));
  }, [rows, search, filter]);

  const totalPages = Math.ceil(visible.length / PAGE_SIZE);
  const currentPage = Math.min(page, Math.max(totalPages, 1));
  const pageRows = visible.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  async function save(row: Row) {
    const raw = drafts[row.variantId];
    if (raw === undefined) return;
    const next = Number(raw);
    if (raw.trim() === "" || !Number.isInteger(next) || next < 0) {
      setActionError("Tồn kho phải là số nguyên không âm.");
      return;
    }
    setActionError("");
    setSavingKey(row.key);
    try {
      const response = await adminFetch(
        `${API}/admin/products/${row.productId}/variants/${row.variantId}/stock`,
        { method: "PATCH", body: JSON.stringify({ stock_quantity: next }) },
      );
      const data: unknown = await response.json().catch(() => null);
      if (!response.ok) throw new Error(readMessage(data, "Không thể cập nhật tồn kho."));
      setRows((current) => current.map((item) => (item.key === row.key ? { ...item, stock: next } : item)));
      setDrafts((current) => {
        const copy = { ...current };
        delete copy[row.variantId];
        return copy;
      });
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Không thể cập nhật tồn kho.");
    } finally {
      setSavingKey(null);
    }
  }

  const FILTERS: { id: Filter; label: string }[] = [
    { id: "all", label: "Tất cả" },
    { id: "low", label: `Sắp hết (≤ ${LOW_STOCK_THRESHOLD})` },
    { id: "out", label: "Hết hàng" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-secondary">Quản lý tồn kho</h1>
          <p className="mt-1 text-sm text-text-muted">Tồn kho theo từng variant. Nhập số lượng mới rồi bấm lưu.</p>
        </div>
        <button onClick={() => void load()} className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium text-secondary hover:bg-surface-muted">
          <RefreshCw size={14} /> Tải lại
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="surface-card flex items-center gap-3 p-4">
          <Boxes className="text-primary" size={22} aria-hidden="true" />
          <div>
            <p className="text-xs text-text-muted">Tổng tồn ({stats.variants} variant đang bán)</p>
            <p className="text-xl font-bold text-secondary">{stats.totalUnits.toLocaleString("vi-VN")}</p>
          </div>
        </div>
        <div className="surface-card flex items-center gap-3 p-4">
          <AlertTriangle className="text-amber-500" size={22} aria-hidden="true" />
          <div>
            <p className="text-xs text-text-muted">Sắp hết hàng</p>
            <p className="text-xl font-bold text-secondary">{stats.low}</p>
          </div>
        </div>
        <div className="surface-card flex items-center gap-3 p-4">
          <PackageX className="text-danger" size={22} aria-hidden="true" />
          <div>
            <p className="text-xs text-text-muted">Hết hàng</p>
            <p className="text-xl font-bold text-secondary">{stats.out}</p>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[240px] flex-1">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" aria-hidden="true" />
          <input
            value={search}
            onChange={(event) => { setSearch(event.target.value); setPage(1); }}
            placeholder="Tìm theo sản phẩm, SKU, variant, danh mục…"
            aria-label="Tìm kiếm tồn kho"
            className="select-control pl-9"
          />
        </div>
        <div className="flex gap-1">
          {FILTERS.map((item) => (
            <button
              key={item.id}
              onClick={() => { setFilter(item.id); setPage(1); }}
              className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors ${filter === item.id ? "bg-primary text-white" : "bg-surface-muted text-text-secondary hover:bg-border"}`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {actionError && (
        <div className="rounded-lg border border-danger/20 bg-danger/5 px-4 py-3 text-sm text-danger" role="alert">{actionError}</div>
      )}

      <div className="surface-card overflow-x-auto">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="border-b border-border bg-surface-muted text-text-secondary">
            <tr>
              <th className="px-4 py-3 font-semibold">Sản phẩm</th>
              <th className="px-4 py-3 font-semibold">Variant</th>
              <th className="px-4 py-3 font-semibold">SKU</th>
              <th className="px-4 py-3 font-semibold">Tình trạng</th>
              <th className="px-4 py-3 font-semibold">Tồn kho</th>
              <th className="px-4 py-3 text-right font-semibold">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {loading ? (
              <tr><td colSpan={6} className="py-12 text-center text-text-muted">Đang tải dữ liệu tồn kho…</td></tr>
            ) : loadError ? (
              <tr><td colSpan={6} className="py-10 text-center text-sm text-danger" role="alert">{loadError}</td></tr>
            ) : visible.length === 0 ? (
              <tr><td colSpan={6} className="py-12 text-center text-text-muted">Không có variant phù hợp.</td></tr>
            ) : pageRows.map((row) => {
              const draft = drafts[row.variantId];
              const dirty = draft !== undefined && draft !== String(row.stock);
              const badge =
                row.stock === 0
                  ? { text: "Hết hàng", cls: "bg-danger/10 text-danger" }
                  : row.stock <= LOW_STOCK_THRESHOLD
                    ? { text: "Sắp hết", cls: "bg-amber-100 text-amber-700" }
                    : { text: "Còn hàng", cls: "bg-success/10 text-success" };
              return (
                <tr key={row.key} className={`transition-colors hover:bg-surface-muted ${row.productActive && row.variantActive ? "" : "opacity-60"}`}>
                  <td className="max-w-xs px-4 py-3">
                    <Link href={`/admin/products/${row.productId}`} className="block truncate font-medium text-secondary hover:text-primary">{row.productName}</Link>
                    <span className="text-xs text-text-muted">{row.category}{!row.productActive ? " · Sản phẩm đã ẩn" : ""}</span>
                  </td>
                  <td className="max-w-xs truncate px-4 py-3 text-text-secondary">{row.variantName}{!row.variantActive ? " (ngừng bán)" : ""}</td>
                  <td className="px-4 py-3 font-mono text-xs text-text-secondary">{row.sku}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${badge.cls}`}>{badge.text}</span>
                  </td>
                  <td className="px-4 py-3">
                    <input
                      type="number"
                      min={0}
                      step={1}
                      value={draft ?? String(row.stock)}
                      onChange={(event) => setDrafts((current) => ({ ...current, [row.variantId]: event.target.value }))}
                      onKeyDown={(event) => { if (event.key === "Enter") void save(row); }}
                      aria-label={`Tồn kho ${row.productName} ${row.variantName}`}
                      className="h-9 w-24 rounded-lg border border-border bg-white px-2 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/10"
                    />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => void save(row)}
                      disabled={!dirty || savingKey === row.key}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Save size={13} /> {savingKey === row.key ? "Đang lưu…" : "Lưu"}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <Pagination
        page={currentPage}
        totalPages={totalPages}
        total={visible.length}
        itemLabel="variant"
        className="mt-0"
        onPageChange={setPage}
      />
      <p className="text-xs text-text-muted">Sắp xếp theo tồn kho tăng dần để thấy hàng sắp hết trước. Thống kê chỉ tính variant đang bán của sản phẩm đang hiển thị.</p>
    </div>
  );
}
