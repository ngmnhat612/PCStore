"use client";

import { useEffect, useState } from "react";
import { adminFetch } from "@/lib/admin-auth";
import { Search } from "lucide-react";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost/api";

interface Order {
  _id: string;
  user_id: string;
  recipient_name: string;
  recipient_phone: string;
  total_amount: number;
  current_status: 1 | 2 | 3 | 4;
  created_at: string;
}

/**
 * Màu trạng thái đơn hàng — đồng bộ với trang Order History / Order Detail
 * phía khách hàng (style.md §2.3: trạng thái phải nhất quán trên mọi màn hình).
 */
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

function fmt(n: number) {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency", currency: "VND", maximumFractionDigits: 0,
  }).format(n);
}

export default function OrdersPage() {
  const [orders, setOrders]   = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch]   = useState("");
  const [working, setWorking] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    const r = await adminFetch(`${API}/admin/orders?limit=100`);
    const d = await r.json();
    setOrders(Array.isArray(d) ? d : (d.data ?? []));
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  async function updateStatus(id: string, status: number) {
    setWorking(id);
    await adminFetch(`${API}/admin/orders/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
    setWorking(null);
    load();
  }

  const filtered = orders.filter(
    (o) =>
      o._id.includes(search) ||
      o.recipient_name?.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-secondary">Đơn hàng</h1>

      <div className="relative">
        <Search
          size={16}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none"
          aria-hidden="true"
        />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Tìm theo mã đơn hoặc tên khách…"
          aria-label="Tìm kiếm đơn hàng"
          className="select-control pl-9"
        />
      </div>

      <div className="surface-card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-surface-muted text-text-secondary text-left border-b border-border">
            <tr>
              <th className="px-4 py-3 font-semibold">Mã đơn</th>
              <th className="px-4 py-3 font-semibold">Khách hàng</th>
              <th className="px-4 py-3 font-semibold">Tổng tiền</th>
              <th className="px-4 py-3 font-semibold">Trạng thái</th>
              <th className="px-4 py-3 font-semibold">Ngày đặt</th>
              <th className="px-4 py-3 font-semibold text-right">Cập nhật</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {loading ? (
              <tr>
                <td colSpan={6} className="text-center py-10 text-text-muted">Đang tải…</td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="text-center py-10 text-text-muted">Không có đơn hàng</td>
              </tr>
            ) : (
              filtered.map((o) => (
                <tr key={o._id} className="hover:bg-surface-muted transition-colors">
                  <td className="px-4 py-3 text-text-muted font-mono text-xs tabular-nums">
                    {o._id.slice(-8).toUpperCase()}
                  </td>
                  <td className="px-4 py-3 text-secondary font-medium">
                    {o.recipient_name}
                    <div className="text-text-muted text-xs font-normal">{o.recipient_phone}</div>
                  </td>
                  <td className="px-4 py-3 text-primary font-semibold price">
                    {fmt(o.total_amount)}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-semibold
                      ${STATUS_COLOR[o.current_status]}`}>
                      {STATUS_LABEL[o.current_status]}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-text-muted text-xs tabular-nums">
                    {new Date(o.created_at).toLocaleDateString("vi-VN")}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <select
                      value={o.current_status}
                      disabled={working === o._id || o.current_status === 4}
                      onChange={(e) => updateStatus(o._id, Number(e.target.value))}
                      className="border border-border rounded-control px-2 py-1.5 text-xs
                                 text-secondary bg-white hover:border-slate-300
                                 focus:outline-none focus:ring-2 focus:ring-primary/10
                                 focus:border-primary disabled:opacity-40 transition"
                      aria-label="Cập nhật trạng thái đơn hàng"
                    >
                      {[1, 2, 3, 4].map((s) => (
                        <option key={s} value={s}>{STATUS_LABEL[s]}</option>
                      ))}
                    </select>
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
