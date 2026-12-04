"use client";

import { useEffect, useState } from "react";
import { adminFetch } from "@/lib/admin-auth";
import { Plus, Trash2 } from "lucide-react";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost/api";

interface Coupon {
  _id: string;
  code: string;
  discount_percent: number;
  max_usage: number;
  used_count: number;
  created_at: string;
}

const EMPTY = { code: "", discount_percent: 10, max_usage: 10 };

export default function CouponsPage() {
  const [coupons, setCoupons]   = useState<Coupon[]>([]);
  const [loading, setLoading]   = useState(true);
  const [form, setForm]         = useState(EMPTY);
  const [saving, setSaving]     = useState(false);
  const [error, setError]       = useState("");
  const [deleting, setDeleting] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    const r = await adminFetch(`${API}/admin/coupons`);
    const d = await r.json();
    setCoupons(Array.isArray(d) ? d : (d.data ?? []));
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (form.code.length !== 5) {
      setError("Mã phải đúng 5 ký tự chữ-số");
      return;
    }
    setSaving(true);
    const r = await adminFetch(`${API}/admin/coupons`, {
      method: "POST",
      body: JSON.stringify(form),
    });
    if (!r.ok) {
      const d = await r.json().catch(() => ({}));
      setError(d?.message ?? "Lỗi tạo coupon");
    } else {
      setForm(EMPTY);
      load();
    }
    setSaving(false);
  }

  async function handleDelete(id: string, code: string) {
    if (!confirm(`Xoá coupon "${code}"?`)) return;
    setDeleting(id);
    await adminFetch(`${API}/admin/coupons/${id}`, { method: "DELETE" });
    setDeleting(null);
    load();
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-secondary">Mã giảm giá</h1>

      {/* Form tạo mới */}
      <div className="surface-card p-5">
        <h2 className="font-semibold text-secondary mb-4">Tạo mã mới</h2>
        <form onSubmit={handleCreate} className="flex flex-wrap gap-3 items-end">
          <div>
            <label htmlFor="coupon-code" className="field-label">Mã (5 ký tự)</label>
            <input
              id="coupon-code"
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
              maxLength={5}
              required
              placeholder="ABCD1"
              className="border border-border rounded-control px-3 py-2 text-sm w-32 bg-white
                         uppercase placeholder:text-text-muted text-secondary
                         hover:border-slate-300 focus:border-primary focus:outline-none
                         focus:ring-2 focus:ring-primary/10 transition"
            />
          </div>
          <div>
            <label htmlFor="coupon-discount" className="field-label">Giảm (%)</label>
            <input
              id="coupon-discount"
              type="number"
              min={1}
              max={100}
              value={form.discount_percent}
              onChange={(e) => setForm({ ...form, discount_percent: Number(e.target.value) })}
              className="border border-border rounded-control px-3 py-2 text-sm w-24 bg-white
                         text-secondary hover:border-slate-300 focus:border-primary
                         focus:outline-none focus:ring-2 focus:ring-primary/10 transition"
            />
          </div>
          <div>
            <label htmlFor="coupon-limit" className="field-label">Giới hạn dùng</label>
            <input
              id="coupon-limit"
              type="number"
              min={1}
              max={10}
              value={form.max_usage}
              onChange={(e) => setForm({ ...form, max_usage: Number(e.target.value) })}
              className="border border-border rounded-control px-3 py-2 text-sm w-24 bg-white
                         text-secondary hover:border-slate-300 focus:border-primary
                         focus:outline-none focus:ring-2 focus:ring-primary/10 transition"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 bg-primary hover:bg-primary-hover
                       disabled:opacity-60 text-white text-sm font-semibold
                       px-4 py-2 rounded-control transition-colors"
          >
            <Plus size={15} aria-hidden="true" />
            {saving ? "Đang lưu…" : "Tạo mã"}
          </button>
        </form>

        {error && (
          <p className="mt-3 text-sm text-danger" role="alert">{error}</p>
        )}
      </div>

      {/* Danh sách */}
      <div className="surface-card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-surface-muted text-text-secondary text-left border-b border-border">
            <tr>
              <th className="px-4 py-3 font-semibold">Mã</th>
              <th className="px-4 py-3 font-semibold">Giảm</th>
              <th className="px-4 py-3 font-semibold">Đã dùng / Giới hạn</th>
              <th className="px-4 py-3 font-semibold">Ngày tạo</th>
              <th className="px-4 py-3 font-semibold text-right">Xoá</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {loading ? (
              <tr>
                <td colSpan={5} className="text-center py-10 text-text-muted">Đang tải…</td>
              </tr>
            ) : coupons.length === 0 ? (
              <tr>
                <td colSpan={5} className="text-center py-10 text-text-muted">Chưa có mã giảm giá</td>
              </tr>
            ) : (
              coupons.map((c) => (
                <tr key={c._id} className="hover:bg-surface-muted transition-colors">
                  <td className="px-4 py-3 font-mono font-bold text-secondary tracking-widest">
                    {c.code}
                  </td>
                  <td className="px-4 py-3 text-success font-semibold tabular-nums">
                    {c.discount_percent}%
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      {/* Progress bar — dùng bg-primary */}
                      <div className="flex-1 bg-border rounded-full h-1.5" role="progressbar"
                           aria-valuenow={c.used_count} aria-valuemax={c.max_usage}>
                        <div
                          className="bg-primary h-1.5 rounded-full transition-all"
                          style={{ width: `${(c.used_count / c.max_usage) * 100}%` }}
                        />
                      </div>
                      <span className="text-text-muted text-xs whitespace-nowrap tabular-nums">
                        {c.used_count}/{c.max_usage}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-text-muted text-xs tabular-nums">
                    {new Date(c.created_at).toLocaleDateString("vi-VN")}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => handleDelete(c._id, c.code)}
                      disabled={deleting === c._id}
                      className="p-1.5 rounded-lg hover:bg-danger/10 text-text-muted
                                 hover:text-danger disabled:opacity-40 transition-colors"
                      aria-label={`Xoá mã ${c.code}`}
                    >
                      <Trash2 size={15} />
                    </button>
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
