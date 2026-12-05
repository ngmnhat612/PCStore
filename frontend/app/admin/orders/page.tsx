"use client";

import { useEffect, useState, useCallback } from "react";
import { adminFetch } from "@/lib/admin-auth";
import { Eye, X, ChevronRight, AlertCircle } from "lucide-react";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost/api";

/* ─── Types ─────────────────────────────────────────────────────────────── */
interface OrderListItem {
  _id: string;
  user_id: string | null;
  guest_email: string;
  recipient_name: string;
  phone: string;
  total: number;
  current_status: 1 | 2 | 3 | 4;
  item_count: number;
  created_at: string;
}

interface OrderItem {
  product_name: string;
  variant_name: string;
  color: string;
  size: string;
  image_path: string | null;
  quantity: number;
  unit_price: number;
  total_price: number;
}

interface StatusEntry {
  status: number;
  changed_at: string;
}

interface OrderDetail extends OrderListItem {
  items: OrderItem[];
  shipping: { recipient_name: string; phone: string; address_line: string; city: string };
  subtotal: number;
  shipping_charge: number;
  vat: number;
  discount_amount: number;
  coupon_code: string | null;
  loyalty_points_used: number;
  loyalty_points_earned: number;
  status_history: StatusEntry[];
}

interface Pagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

/* ─── Constants ──────────────────────────────────────────────────────────── */
const STATUS_LABEL: Record<number, string> = {
  1: "Chờ xác nhận",
  2: "Đã xác nhận",
  3: "Đang giao",
  4: "Đã giao",
};
const STATUS_COLOR: Record<number, string> = {
  1: "bg-warning/10 text-warning",
  2: "bg-primary/10 text-primary",
  3: "bg-info/10 text-info",
  4: "bg-success/10 text-success",
};
const NEXT_ACTION: Record<number, string> = {
  1: "Xác nhận đơn",
  2: "Chuyển sang đang giao",
  3: "Xác nhận đã giao",
};

function fmt(n: number) {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency", currency: "VND", maximumFractionDigits: 0,
  }).format(n);
}
function fmtDate(s: string) {
  return new Date(s).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
}
function fmtDateTime(s: string) {
  return new Date(s).toLocaleString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

/* ─── Component ──────────────────────────────────────────────────────────── */
export default function OrdersPage() {
  const [orders, setOrders] = useState<OrderListItem[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ total: 0, page: 1, limit: 10, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Filters
  const [filterStatus, setFilterStatus] = useState<string>("");
  const [filterFrom, setFilterFrom] = useState("");
  const [filterTo, setFilterTo] = useState("");
  const [filterError, setFilterError] = useState("");

  // Active filters (applied)
  const [activeStatus, setActiveStatus] = useState<string>("");
  const [activeFrom, setActiveFrom] = useState("");
  const [activeTo, setActiveTo] = useState("");

  // Status update
  const [working, setWorking] = useState<string | null>(null);

  // Detail modal
  const [detailId, setDetailId] = useState<string | null>(null);
  const [detail, setDetail] = useState<OrderDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");

  // Toast
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  function showToast(msg: string, ok = true) {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3000);
  }

  /* ── Load list ── */
  const load = useCallback(async (page: number, status: string, from: string, to: string) => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ page: String(page), limit: "10" });
      if (status) params.set("status", status);
      if (from) params.set("from", from);
      if (to) params.set("to", to);
      const r = await adminFetch(`${API}/admin/orders?${params}`);
      if (!r.ok) { setError("Không thể tải danh sách đơn hàng"); return; }
      const d = await r.json();
      setOrders(d.items ?? []);
      setPagination({ total: d.total ?? 0, page: d.page ?? page, limit: d.limit ?? 10, totalPages: d.totalPages ?? 0 });
    } catch {
      setError("Lỗi kết nối máy chủ");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(1, "", "", ""); }, [load]);

  /* ── Apply filters ── */
  function applyFilters() {
    if (filterFrom && filterTo && filterFrom > filterTo) {
      setFilterError("Ngày bắt đầu không được sau ngày kết thúc");
      return;
    }
    setFilterError("");
    setActiveStatus(filterStatus);
    setActiveFrom(filterFrom);
    setActiveTo(filterTo);
    load(1, filterStatus, filterFrom, filterTo);
  }

  function clearFilters() {
    setFilterStatus(""); setFilterFrom(""); setFilterTo("");
    setFilterError("");
    setActiveStatus(""); setActiveFrom(""); setActiveTo("");
    load(1, "", "", "");
  }

  /* ── Load detail ── */
  async function openDetail(id: string) {
    setDetailId(id);
    setDetail(null);
    setDetailError("");
    setDetailLoading(true);
    try {
      const r = await adminFetch(`${API}/admin/orders/${id}`);
      if (!r.ok) { setDetailError("Không thể tải chi tiết đơn hàng"); return; }
      setDetail(await r.json());
    } catch {
      setDetailError("Lỗi kết nối");
    } finally {
      setDetailLoading(false);
    }
  }

  /* ── Update status ── */
  async function updateStatus(id: string, nextStatus: number) {
    if (!confirm(`Chuyển đơn sang "${STATUS_LABEL[nextStatus]}"?`)) return;
    setWorking(id);
    try {
      const r = await adminFetch(`${API}/admin/orders/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!r.ok) {
        const e = await r.json();
        showToast(e.message ?? "Cập nhật thất bại", false);
        // Reload to sync state
        load(pagination.page, activeStatus, activeFrom, activeTo);
        if (detailId === id) openDetail(id);
        return;
      }
      const updated: OrderDetail = await r.json();
      showToast(`Đã chuyển sang "${STATUS_LABEL[nextStatus]}"`);
      // Update list item
      setOrders((prev) =>
        prev.map((o) => o._id === id ? { ...o, current_status: updated.current_status as 1 | 2 | 3 | 4 } : o)
      );
      // Update detail if open
      if (detailId === id) setDetail(updated);
    } catch {
      showToast("Lỗi kết nối", false);
    } finally {
      setWorking(null);
    }
  }

  /* ─── Render ─────────────────────────────────────────────────────────── */
  return (
    <div className="space-y-4">
      {/* Toast */}
      {toast && (
        <div className={`fixed top-4 right-4 z-50 px-4 py-2.5 rounded-lg text-white text-sm font-medium shadow-lg
          ${toast.ok ? "bg-success" : "bg-danger"}`}>
          {toast.msg}
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-secondary">
          Đơn hàng
          {!loading && <span className="ml-2 text-sm font-normal text-text-muted">({pagination.total})</span>}
        </h1>
      </div>

      {/* Filters */}
      <div className="surface-card p-4 space-y-3">
        <div className="flex flex-wrap gap-3 items-end">
          {/* Status filter */}
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1">Trạng thái</label>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="select-control"
            >
              <option value="">Tất cả</option>
              {[1, 2, 3, 4].map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
            </select>
          </div>
          {/* Date range */}
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1">Từ ngày</label>
            <input
              type="date"
              value={filterFrom}
              onChange={(e) => setFilterFrom(e.target.value)}
              className="select-control"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1">Đến ngày</label>
            <input
              type="date"
              value={filterTo}
              onChange={(e) => setFilterTo(e.target.value)}
              className="select-control"
            />
          </div>
          <button
            onClick={applyFilters}
            className="px-4 py-2 bg-primary hover:bg-primary-hover text-white text-sm font-semibold rounded-control transition-colors"
          >
            Áp dụng
          </button>
          {(activeStatus || activeFrom || activeTo) && (
            <button
              onClick={clearFilters}
              className="px-4 py-2 border border-border hover:bg-surface-muted text-sm text-text-secondary rounded-control transition-colors"
            >
              Xóa bộ lọc
            </button>
          )}
        </div>
        {filterError && <p className="text-danger text-xs flex items-center gap-1"><AlertCircle size={12} />{filterError}</p>}
      </div>

      {/* Table */}
      <div className="surface-card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-surface-muted text-text-secondary text-left border-b border-border">
            <tr>
              <th className="px-4 py-3 font-semibold">Mã đơn</th>
              <th className="px-4 py-3 font-semibold">Khách hàng</th>
              <th className="px-4 py-3 font-semibold">SĐT</th>
              <th className="px-4 py-3 font-semibold">Tổng tiền</th>
              <th className="px-4 py-3 font-semibold">SP</th>
              <th className="px-4 py-3 font-semibold">Trạng thái</th>
              <th className="px-4 py-3 font-semibold">Ngày đặt</th>
              <th className="px-4 py-3 font-semibold text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {loading ? (
              <tr><td colSpan={8} className="text-center py-10 text-text-muted">Đang tải…</td></tr>
            ) : error ? (
              <tr>
                <td colSpan={8} className="text-center py-10">
                  <p className="text-danger mb-2">{error}</p>
                  <button
                    onClick={() => load(pagination.page, activeStatus, activeFrom, activeTo)}
                    className="text-primary text-sm underline"
                  >
                    Thử lại
                  </button>
                </td>
              </tr>
            ) : orders.length === 0 ? (
              <tr><td colSpan={8} className="text-center py-10 text-text-muted">Không có đơn hàng nào</td></tr>
            ) : (
              orders.map((o) => (
                <tr key={o._id} className="hover:bg-surface-muted transition-colors">
                  <td className="px-4 py-3 text-text-muted font-mono text-xs tabular-nums">
                    {o._id.slice(-8).toUpperCase()}
                  </td>
                  <td className="px-4 py-3 text-secondary font-medium">
                    {o.recipient_name}
                    <div className="text-text-muted text-xs font-normal">{o.guest_email}</div>
                  </td>
                  <td className="px-4 py-3 text-text-secondary text-xs">{o.phone || "—"}</td>
                  <td className="px-4 py-3 text-primary font-semibold price">{fmt(o.total)}</td>
                  <td className="px-4 py-3 text-text-secondary tabular-nums">{o.item_count}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-semibold ${STATUS_COLOR[o.current_status]}`}>
                      {STATUS_LABEL[o.current_status]}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-text-muted text-xs tabular-nums">{fmtDate(o.created_at)}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => openDetail(o._id)}
                        className="p-1.5 rounded-lg hover:bg-primary-soft text-text-muted hover:text-primary transition-colors"
                        aria-label="Chi tiết"
                      >
                        <Eye size={15} />
                      </button>
                      {o.current_status < 4 && (
                        <button
                          onClick={() => updateStatus(o._id, o.current_status + 1)}
                          disabled={working === o._id}
                          className="flex items-center gap-1 px-2.5 py-1 rounded-control bg-primary/10 text-primary
                                     hover:bg-primary hover:text-white text-xs font-semibold transition-colors
                                     disabled:opacity-40"
                        >
                          <ChevronRight size={12} />
                          {NEXT_ACTION[o.current_status]}
                        </button>
                      )}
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
          <span className="text-text-muted">
            Trang {pagination.page} / {pagination.totalPages} · {pagination.total} đơn hàng
          </span>
          <div className="flex gap-1">
            <button
              onClick={() => load(pagination.page - 1, activeStatus, activeFrom, activeTo)}
              disabled={pagination.page <= 1}
              className="px-3 py-1.5 rounded-control border border-border text-text-secondary
                         hover:bg-surface-muted disabled:opacity-40 transition-colors"
            >
              Trước
            </button>
            <button
              onClick={() => load(pagination.page + 1, activeStatus, activeFrom, activeTo)}
              disabled={pagination.page >= pagination.totalPages}
              className="px-3 py-1.5 rounded-control border border-border text-text-secondary
                         hover:bg-surface-muted disabled:opacity-40 transition-colors"
            >
              Sau
            </button>
          </div>
        </div>
      )}

      {/* Detail modal */}
      {detailId && (
        <div className="fixed inset-0 z-40 flex items-start justify-center bg-black/40 overflow-y-auto py-8">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl mx-4 p-6 space-y-5">
            {/* Modal header */}
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-secondary">Chi tiết đơn hàng</h2>
              <button onClick={() => setDetailId(null)} className="text-text-muted hover:text-secondary">
                <X size={18} />
              </button>
            </div>

            {detailLoading ? (
              <p className="text-center py-10 text-text-muted">Đang tải…</p>
            ) : detailError ? (
              <div className="text-center py-8">
                <p className="text-danger mb-2">{detailError}</p>
                <button onClick={() => openDetail(detailId)} className="text-primary text-sm underline">Thử lại</button>
              </div>
            ) : detail ? (
              <>
                {/* Info row */}
                <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
                  {[
                    ["Mã đơn", detail._id.slice(-8).toUpperCase()],
                    ["Khách hàng", detail.guest_email],
                    ["Người nhận", detail.shipping.recipient_name],
                    ["Điện thoại", detail.shipping.phone],
                    ["Địa chỉ", `${detail.shipping.address_line}${detail.shipping.city ? ", " + detail.shipping.city : ""}`],
                    ["Ngày đặt", fmtDateTime(detail.created_at)],
                    ["Coupon", detail.coupon_code || "—"],
                    ["Điểm dùng", detail.loyalty_points_used ? String(detail.loyalty_points_used) : "—"],
                    ["Điểm tích lũy", detail.loyalty_points_earned ? String(detail.loyalty_points_earned) : "—"],
                  ].map(([label, val]) => (
                    <div key={label} className="flex gap-2">
                      <span className="w-28 text-text-muted shrink-0">{label}</span>
                      <span className="font-medium text-secondary break-all">{val}</span>
                    </div>
                  ))}
                </div>

                {/* Status + next action */}
                <div className="flex items-center gap-3">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${STATUS_COLOR[detail.current_status]}`}>
                    {STATUS_LABEL[detail.current_status]}
                  </span>
                  {detail.current_status < 4 && (
                    <button
                      onClick={() => updateStatus(detail._id, detail.current_status + 1)}
                      disabled={working === detail._id}
                      className="flex items-center gap-1 px-3 py-1 rounded-control bg-primary text-white
                                 hover:bg-primary-hover text-xs font-semibold transition-colors disabled:opacity-50"
                    >
                      <ChevronRight size={12} />
                      {NEXT_ACTION[detail.current_status]}
                    </button>
                  )}
                </div>

                {/* Items */}
                <div>
                  <h3 className="text-sm font-semibold text-secondary mb-2">Sản phẩm</h3>
                  <div className="border border-border rounded-lg overflow-hidden">
                    <table className="w-full text-xs">
                      <thead className="bg-surface-muted text-text-muted border-b border-border">
                        <tr>
                          <th className="px-3 py-2 text-left font-medium">Sản phẩm</th>
                          <th className="px-3 py-2 text-right font-medium">SL</th>
                          <th className="px-3 py-2 text-right font-medium">Đơn giá</th>
                          <th className="px-3 py-2 text-right font-medium">Thành tiền</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {detail.items.map((item, i) => (
                          <tr key={i} className="hover:bg-surface-muted">
                            <td className="px-3 py-2">
                              <p className="font-medium text-secondary">{item.product_name}</p>
                              {item.variant_name && <p className="text-text-muted">{item.variant_name}</p>}
                              {(item.color || item.size) && (
                                <p className="text-text-muted">{[item.color, item.size].filter(Boolean).join(" / ")}</p>
                              )}
                            </td>
                            <td className="px-3 py-2 text-right tabular-nums">{item.quantity}</td>
                            <td className="px-3 py-2 text-right tabular-nums">{fmt(item.unit_price)}</td>
                            <td className="px-3 py-2 text-right tabular-nums font-semibold text-primary">{fmt(item.total_price)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Totals */}
                <div className="ml-auto max-w-xs space-y-1 text-sm">
                  {[
                    ["Tạm tính", fmt(detail.subtotal)],
                    ["Phí vận chuyển", fmt(detail.shipping_charge)],
                    ["VAT", fmt(detail.vat)],
                    ...(detail.discount_amount > 0 ? [["Giảm giá", `−${fmt(detail.discount_amount)}`]] : []),
                  ].map(([label, val]) => (
                    <div key={label} className="flex justify-between text-text-secondary">
                      <span>{label}</span><span>{val}</span>
                    </div>
                  ))}
                  <div className="flex justify-between font-bold text-secondary border-t border-border pt-1">
                    <span>Tổng thanh toán</span><span className="text-primary">{fmt(detail.total)}</span>
                  </div>
                </div>

                {/* Status history */}
                {detail.status_history.length > 0 && (
                  <div>
                    <h3 className="text-sm font-semibold text-secondary mb-2">Lịch sử trạng thái</h3>
                    <ol className="space-y-1">
                      {detail.status_history.map((h, i) => (
                        <li key={i} className="flex items-center gap-2 text-xs text-text-secondary">
                          <span className={`w-2 h-2 rounded-full shrink-0 ${STATUS_COLOR[h.status].split(" ")[0]}`} />
                          <span className="font-medium text-secondary">{STATUS_LABEL[h.status]}</span>
                          <span className="text-text-muted">{fmtDateTime(h.changed_at)}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
              </>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
