"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { adminFetch } from "@/lib/admin-auth";
import { Plus, Pencil, Trash2, Search } from "lucide-react";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost/api";

interface Product {
  _id: string;
  name: string;
  brand_name: string;
  category_name: string;
  status: boolean;
  avg_rating: number;
  review_count: number;
  variants: { selling_price: number; discount_price: number | null }[];
}

function minPrice(p: Product) {
  const prices = p.variants.map((v) => v.discount_price ?? v.selling_price);
  return Math.min(...prices);
}

function fmt(n: number) {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency", currency: "VND", maximumFractionDigits: 0,
  }).format(n);
}

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading]   = useState(true);
  const [search, setSearch]     = useState("");
  const [deleting, setDeleting] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    const r = await adminFetch(`${API}/admin/products?limit=100`);
    const d = await r.json();
    setProducts(Array.isArray(d) ? d : (d.data ?? []));
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  async function handleDelete(id: string, name: string) {
    if (!confirm(`Xoá sản phẩm "${name}"?`)) return;
    setDeleting(id);
    await adminFetch(`${API}/admin/products/${id}`, { method: "DELETE" });
    setDeleting(null);
    load();
  }

  const filtered = products.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.brand_name.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-secondary">Sản phẩm</h1>
        <Link
          href="/admin/products/new"
          className="flex items-center gap-2 bg-primary hover:bg-primary-hover
                     text-white text-sm font-semibold px-4 py-2 rounded-control
                     transition-colors"
        >
          <Plus size={16} aria-hidden="true" /> Thêm sản phẩm
        </Link>
      </div>

      {/* Search — dùng select-control cho nhất quán với toàn site */}
      <div className="relative">
        <Search
          size={16}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none"
          aria-hidden="true"
        />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Tìm theo tên, thương hiệu…"
          aria-label="Tìm kiếm sản phẩm"
          className="select-control pl-9"
        />
      </div>

      {/* Table */}
      <div className="surface-card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-surface-muted text-text-secondary text-left border-b border-border">
            <tr>
              <th className="px-4 py-3 font-semibold">Tên sản phẩm</th>
              <th className="px-4 py-3 font-semibold">Thương hiệu</th>
              <th className="px-4 py-3 font-semibold">Danh mục</th>
              <th className="px-4 py-3 font-semibold">Giá từ</th>
              <th className="px-4 py-3 font-semibold">Trạng thái</th>
              <th className="px-4 py-3 font-semibold text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {loading ? (
              <tr>
                <td colSpan={6} className="text-center py-10 text-text-muted">
                  Đang tải…
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="text-center py-10 text-text-muted">
                  Không tìm thấy sản phẩm
                </td>
              </tr>
            ) : (
              filtered.map((p) => (
                <tr key={p._id} className="hover:bg-surface-muted transition-colors">
                  <td className="px-4 py-3 font-medium text-secondary max-w-xs truncate">
                    {p.name}
                  </td>
                  <td className="px-4 py-3 text-text-secondary">{p.brand_name}</td>
                  <td className="px-4 py-3 text-text-secondary">{p.category_name}</td>
                  <td className="px-4 py-3 text-primary font-semibold price">
                    {fmt(minPrice(p))}
                  </td>
                  <td className="px-4 py-3">
                    {/* Badge — đồng bộ màu success/danger của design system */}
                    <span
                      className={`inline-block px-2 py-0.5 rounded-full text-xs font-semibold
                        ${p.status
                          ? "bg-success/10 text-success"
                          : "bg-danger/10 text-danger"}`}
                    >
                      {p.status ? "Đang bán" : "Ẩn"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Link
                        href={`/admin/products/${p._id}`}
                        className="p-1.5 rounded-lg hover:bg-primary-soft text-text-muted
                                   hover:text-primary transition-colors"
                        aria-label={`Sửa ${p.name}`}
                      >
                        <Pencil size={15} />
                      </Link>
                      <button
                        onClick={() => handleDelete(p._id, p.name)}
                        disabled={deleting === p._id}
                        className="p-1.5 rounded-lg hover:bg-danger/10 text-text-muted
                                   hover:text-danger disabled:opacity-40 transition-colors"
                        aria-label={`Xoá ${p.name}`}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
