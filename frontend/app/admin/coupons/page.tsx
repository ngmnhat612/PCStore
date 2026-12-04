"use client";

import { useEffect, useState, useCallback } from "react";
import { adminFetch } from "@/lib/admin-auth";
import { Plus, Trash2, Pencil, List, X, Check, ChevronLeft, ChevronRight } from "lucide-react";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost/api";

/* ─── Types ─────────────────────────────────────────────────────────────── */
interface Coupon {
  _id: string;
  code: string;
  discount_percent: number;
  max_usage: number;
  used_count: number;
  remaining_usage: number;
  created_at: string;
}

interface CouponOrder {
  _id: string;
  guest_email: string;
  recipient_name: string;
  total: number;
  current_status: number;
  created_at: string;
  items: { product_name: string; quantity: number }[];
}

interface Pagination { total: number; page: number; limit: number; totalPages: number }

const STATUS_LABEL: Record<number, string> = { 1:"Chờ xác nhận", 2:"Đã xác nhận", 3:"Đang giao", 4:"Đã giao" };
const STATUS_COLOR: Record<number, string> = {
  1:"bg-warning/10 text-warning", 2:"bg-primary/10 text-primary",
  3:"bg-info/10 text-info", 4:"bg-success/10 text-success",
};

function fmt(n: number) {
  return new Intl.NumberFormat("vi-VN", { style:"currency", currency:"VND", maximumFractionDigits:0 }).format(n);
}

const EMPTY_FORM = { code: "", discount_percent: 10, max_usage: 10 };

/* ─── Component ──────────────────────────────────────────────────────────── */
export default function CouponsPage() {
  const [coupons, setCoupons]   = useState<Coupon[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ total:0, page:1, limit:10, totalPages:0 });
  const [loading, setLoading]   = useState(true);

  // Create form
  const [form, setForm]     = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [createErr, setCreateErr] = useState("");

  // Edit modal
  const [editCoupon, setEditCoupon] = useState<Coupon | null>(null);
  const [editPct, setEditPct]       = useState(10);
  const [editMax, setEditMax]       = useState(10);
  const [editLoading, setEditLoading] = useState(false);
  const [editErr, setEditErr]       = useState("");

  // Delete
  const [deleting, setDeleting] = useState<string | null>(null);

  // Orders modal
  const [ordersFor, setOrdersFor] = useState<Coupon | null>(null);
  const [orders, setOrders]       = useState<CouponOrder[]>([]);
  const [ordersPag, setOrdersPag] = useState<Pagination>({ total:0, page:1, limit:10, totalPages:0 });
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersErr, setOrdersErr] = useState("");

  // Toast
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  function showToast(msg: string, ok = true) {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3000);
  }

  /* ── Load list ── */
  const load = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const r = await adminFetch(`${API}/admin/discounts?page=${page}&limit=10`);
      if (!r.ok) { showToast("Không thể tải danh sách", false); return; }
      const d = await r.json();
      setCoupons(d.items ?? []);
      setPagination({ total: d.total??0, page: d.page??page, limit: d.limit??10, totalPages: d.totalPages??0 });
    } catch { showToast("Lỗi kết nối", false); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  /* ── Create ── */
  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setCreateErr("");
    const code = form.code.trim().toUpperCase();
    if (code && !/^[A-Z0-9]{5}$/.test(code)) {
      setCreateErr("Mã phải đúng 5 ký tự chữ-số (hoặc để trống để tự sinh)");
      return;
    }
    setSaving(true);
    try {
      const body: Record<string, unknown> = {
        discount_percent: form.discount_percent,
        max_usage: form.max_usage,
      };
      if (code) body.code = code;
      const r = await adminFetch(`${API}/admin/discounts`, { method:"POST", body: JSON.stringify(body) });
      if (!r.ok) { const d = await r.json(); setCreateErr(d.message ?? "Lỗi tạo mã"); return; }
      setForm(EMPTY_FORM);
      showToast("Tạo mã thành công");
      load();
    } catch { setCreateErr("Lỗi kết nối"); }
    finally { setSaving(false); }
  }

  /* ── Edit ── */
  function openEdit(c: Coupon) {
    setEditCoupon(c);
    setEditPct(c.discount_percent);
    setEditMax(c.max_usage);
    setEditErr("");
  }

  async function handleEdit() {
    if (!editCoupon) return;
    if (editMax < editCoupon.used_count) {
      setEditErr(`Giới hạn không thấp hơn ${editCoupon.used_count} (đã dùng)`);
      return;
    }
    setEditLoading(true); setEditErr("");
    try {
      const r = await adminFetch(`${API}/admin/discounts/${editCoupon._id}`, {
        method: "PATCH",
        body: JSON.stringify({ discount_percent: editPct, max_usage: editMax }),
      });
      if (!r.ok) { const d = await r.json(); setEditErr(d.message ?? "Cập nhật thất bại"); return; }
      setEditCoupon(null);
      showToast("Cập nhật thành công");
      load(pagination.page);
    } catch { setEditErr("Lỗi kết nối"); }
    finally { setEditLoading(false); }
  }

  /* ── Delete ── */
  async function handleDelete(c: Coupon) {
    if (!confirm(`Xóa mã "${c.code}"?`)) return;
    setDeleting(c._id);
    try {
      const r = await adminFetch(`${API}/admin/discounts/${c._id}`, { method:"DELETE" });
      if (!r.ok) { const d = await r.json(); showToast(d.message ?? "Không thể xóa", false); return; }
      showToast("Đã xóa mã");
      load(pagination.page);
    } catch { showToast("Lỗi kết nối", false); }
    finally { setDeleting(null); }
  }

  /* ── Orders for coupon ── */
  async function loadOrders(c: Coupon, page = 1) {
    setOrdersFor(c);
    setOrdersLoading(true); setOrdersErr("");
    try {
      const r = await adminFetch(`${API}/admin/discounts/${c._id}/orders?page=${page}&limit=10`);
      if (!r.ok) { setOrdersErr("Không thể tải đơn hàng"); return; }
      const d = await r.json();
      setOrders(d.items ?? []);
      setOrdersPag({ total:d.total??0, page:d.page??page, limit:d.limit??10, totalPages:d.totalPages??0 });
    } catch { setOrdersErr("Lỗi kết nối"); }
    finally { setOrdersLoading(false); }
  }

  /* ─── Render ─────────────────────────────────────────────────────────── */
  return (
    <div className="space-y-6">
      {/* Toast */}
      {toast && (
        <div className={`fixed top-4 right-4 z-50 px-4 py-2.5 rounded-lg text-white text-sm font-medium shadow-lg
          ${toast.ok ? "bg-success" : "bg-danger"}`}>{toast.msg}</div>
      )}

      <h1 className="text-2xl font-bold text-secondary">Mã giảm giá</h1>

      {/* ── Create form ── */}
      <div className="surface-card p-5">
        <h2 className="font-semibold text-secondary mb-4">Tạo mã mới</h2>
        <form onSubmit={handleCreate} className="flex flex-wrap gap-3 items-end">
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1">Mã (5 ký tự hoặc để trống)</label>
            <input
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
              maxLength={5}
              placeholder="Tự sinh"
              className="select-control w-32 uppercase placeholder:normal-case"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1">Giảm (%)</label>
            <input
              type="number" min={1} max={100}
              value={form.discount_percent}
              onChange={(e) => setForm({ ...form, discount_percent: Number(e.target.value) })}
              className="select-control w-24"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1">Giới hạn (1–10)</label>
            <input
              type="number" min={1} max={10}
              value={form.max_usage}
              onChange={(e) => setForm({ ...form, max_usage: Number(e.target.value) })}
              className="select-control w-24"
            />
          </div>
          <button
            type="submit" disabled={saving}
            className="flex items-center gap-2 bg-primary hover:bg-primary-hover disabled:opacity-60
                       text-white text-sm font-semibold px-4 py-2 rounded-control transition-colors"
          >
            <Plus size={15} /> {saving ? "Đang lưu…" : "Tạo mã"}
          </button>
        </form>
        {createErr && <p className="mt-2 text-sm text-danger">{createErr}</p>}
      </div>

      {/* ── List ── */}
      <div className="surface-card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-surface-muted text-text-secondary text-left border-b border-border">
            <tr>
              <th className="px-4 py-3 font-semibold">Mã</th>
              <th className="px-4 py-3 font-semibold">Giảm</th>
              <th className="px-4 py-3 font-semibold">Đã dùng / Giới hạn</th>
              <th className="px-4 py-3 font-semibold">Còn lại</th>
              <th className="px-4 py-3 font-semibold">Ngày tạo</th>
              <th className="px-4 py-3 font-semibold text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {loading ? (
              <tr><td colSpan={6} className="text-center py-10 text-text-muted">Đang tải…</td></tr>
            ) : coupons.length === 0 ? (
              <tr><td colSpan={6} className="text-center py-10 text-text-muted">Chưa có mã giảm giá</td></tr>
            ) : (
              coupons.map((c) => (
                <tr key={c._id} className="hover:bg-surface-muted transition-colors">
                  <td className="px-4 py-3 font-mono font-bold text-secondary tracking-widest">{c.code}</td>
                  <td className="px-4 py-3 text-success font-semibold tabular-nums">{c.discount_percent}%</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 bg-border rounded-full h-1.5" role="progressbar"
                           aria-valuenow={c.used_count} aria-valuemax={c.max_usage}>
                        <div className="bg-primary h-1.5 rounded-full transition-all"
                             style={{ width: `${(c.used_count / c.max_usage) * 100}%` }} />
                      </div>
                      <span className="text-text-muted text-xs tabular-nums">{c.used_count}/{c.max_usage}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 tabular-nums font-semibold text-secondary">{c.remaining_usage}</td>
                  <td className="px-4 py-3 text-text-muted text-xs tabular-nums">
                    {new Date(c.created_at).toLocaleDateString("vi-VN")}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => loadOrders(c)}
                        className="p-1.5 rounded-lg hover:bg-primary-soft text-text-muted hover:text-primary transition-colors"
                        aria-label={`Xem đơn dùng ${c.code}`}
                        title="Xem đơn đã dùng"
                      >
                        <List size={15} />
                      </button>
                      <button
                        onClick={() => openEdit(c)}
                        className="p-1.5 rounded-lg hover:bg-primary-soft text-text-muted hover:text-primary transition-colors"
                        aria-label={`Sửa ${c.code}`}
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        onClick={() => handleDelete(c)}
                        disabled={deleting === c._id}
                        className="p-1.5 rounded-lg hover:bg-danger/10 text-text-muted hover:text-danger disabled:opacity-40 transition-colors"
                        aria-label={`Xóa ${c.code}`}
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

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between text-sm">
          <span className="text-text-muted">Trang {pagination.page} / {pagination.totalPages}</span>
          <div className="flex gap-1">
            <button onClick={() => load(pagination.page - 1)} disabled={pagination.page <= 1}
              className="p-1.5 rounded-control border border-border hover:bg-surface-muted disabled:opacity-40">
              <ChevronLeft size={15} />
            </button>
            <button onClick={() => load(pagination.page + 1)} disabled={pagination.page >= pagination.totalPages}
              className="p-1.5 rounded-control border border-border hover:bg-surface-muted disabled:opacity-40">
              <ChevronRight size={15} />
            </button>
          </div>
        </div>
      )}

      {/* ── Edit modal ── */}
      {editCoupon && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40">
          <div className="bg-surface-card rounded-xl shadow-xl w-full max-w-sm p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-secondary">Sửa mã <span className="font-mono">{editCoupon.code}</span></h2>
              <button onClick={() => setEditCoupon(null)} className="text-text-muted hover:text-secondary"><X size={18}/></button>
            </div>
            <div className="text-xs text-text-muted bg-surface-muted rounded-lg px-3 py-2">
              Đã sử dụng: <strong>{editCoupon.used_count}</strong> lượt · Code không thể thay đổi
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-text-secondary mb-1">Giảm giá (%)</label>
                <input type="number" min={1} max={100} value={editPct}
                  onChange={(e) => setEditPct(Number(e.target.value))}
                  className="select-control w-full" />
              </div>
              <div>
                <label className="block text-xs font-medium text-text-secondary mb-1">
                  Giới hạn (tối thiểu {editCoupon.used_count}, tối đa 10)
                </label>
                <input type="number" min={editCoupon.used_count} max={10} value={editMax}
                  onChange={(e) => setEditMax(Number(e.target.value))}
                  className="select-control w-full" />
              </div>
              {editErr && <p className="text-danger text-xs">{editErr}</p>}
            </div>
            <div className="flex justify-end gap-2">
              <button onClick={() => setEditCoupon(null)}
                className="px-4 py-2 text-sm rounded-control border border-border hover:bg-surface-muted transition-colors">
                Hủy
              </button>
              <button onClick={handleEdit} disabled={editLoading}
                className="flex items-center gap-1.5 px-4 py-2 text-sm rounded-control bg-primary hover:bg-primary-hover
                           text-white font-semibold transition-colors disabled:opacity-50">
                <Check size={14}/> {editLoading ? "Đang lưu…" : "Lưu"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Orders modal ── */}
      {ordersFor && (
        <div className="fixed inset-0 z-40 flex items-start justify-center bg-black/40 overflow-y-auto py-8">
          <div className="bg-surface-card rounded-xl shadow-xl w-full max-w-2xl mx-4 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-secondary">
                Đơn đã dùng mã <span className="font-mono">{ordersFor.code}</span>
              </h2>
              <button onClick={() => setOrdersFor(null)} className="text-text-muted hover:text-secondary"><X size={18}/></button>
            </div>
            <p className="text-sm text-text-muted">{ordersPag.total} đơn hàng</p>

            {ordersLoading ? (
              <p className="text-center py-8 text-text-muted">Đang tải…</p>
            ) : ordersErr ? (
              <p className="text-center py-8 text-danger">{ordersErr}</p>
            ) : orders.length === 0 ? (
              <p className="text-center py-8 text-text-muted">Chưa có đơn nào sử dụng mã này</p>
            ) : (
              <div className="border border-border rounded-lg overflow-hidden">
                <table className="w-full text-xs">
                  <thead className="bg-surface-muted text-text-muted border-b border-border">
                    <tr>
                      <th className="px-3 py-2 text-left font-medium">Mã đơn</th>
                      <th className="px-3 py-2 text-left font-medium">Khách</th>
                      <th className="px-3 py-2 text-left font-medium">Sản phẩm</th>
                      <th className="px-3 py-2 text-right font-medium">Tổng tiền</th>
                      <th className="px-3 py-2 text-left font-medium">Trạng thái</th>
                      <th className="px-3 py-2 text-left font-medium">Ngày đặt</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {orders.map((o) => (
                      <tr key={o._id} className="hover:bg-surface-muted">
                        <td className="px-3 py-2 font-mono text-text-muted">{o._id.slice(-8).toUpperCase()}</td>
                        <td className="px-3 py-2">
                          <p className="font-medium text-secondary">{o.recipient_name}</p>
                          <p className="text-text-muted">{o.guest_email}</p>
                        </td>
                        <td className="px-3 py-2 text-text-secondary">
                          {o.items.slice(0, 2).map((i, idx) => (
                            <div key={idx}>{i.product_name} ×{i.quantity}</div>
                          ))}
                          {o.items.length > 2 && <div className="text-text-muted">+{o.items.length - 2} khác</div>}
                        </td>
                        <td className="px-3 py-2 text-right font-semibold text-primary tabular-nums">{fmt(o.total)}</td>
                        <td className="px-3 py-2">
                          <span className={`px-1.5 py-0.5 rounded-full text-xs font-semibold ${STATUS_COLOR[o.current_status]}`}>
                            {STATUS_LABEL[o.current_status]}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-text-muted tabular-nums">
                          {new Date(o.created_at).toLocaleDateString("vi-VN")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Orders pagination */}
            {ordersPag.totalPages > 1 && (
              <div className="flex items-center justify-between text-sm">
                <span className="text-text-muted">Trang {ordersPag.page} / {ordersPag.totalPages}</span>
                <div className="flex gap-1">
                  <button onClick={() => loadOrders(ordersFor, ordersPag.page - 1)}
                    disabled={ordersPag.page <= 1}
                    className="p-1.5 rounded-control border border-border hover:bg-surface-muted disabled:opacity-40">
                    <ChevronLeft size={15}/>
                  </button>
                  <button onClick={() => loadOrders(ordersFor, ordersPag.page + 1)}
                    disabled={ordersPag.page >= ordersPag.totalPages}
                    className="p-1.5 rounded-control border border-border hover:bg-surface-muted disabled:opacity-40">
                    <ChevronRight size={15}/>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
