"use client";

import { useEffect, useState } from "react";
import { adminFetch } from "@/lib/admin-auth";
import {
  ShoppingCart, Users, DollarSign, Package,
  TrendingUp,
} from "lucide-react";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost/api";

interface Stats {
  total_orders:   number;
  total_revenue:  number;
  total_users:    number;
  total_products: number;
  pending_orders: number;
  revenue_by_day: { date: string; revenue: number }[];
}

type Range = "7d" | "30d" | "90d";

/** Dùng CSS token thay vì hard-coded bg-* */
const STAT_ICONS: { label: string; key: keyof Stats; icon: any; iconBg: string }[] = [
  { label: "Tổng đơn hàng", key: "total_orders",   icon: ShoppingCart, iconBg: "bg-primary" },
  { label: "Doanh thu",     key: "total_revenue",  icon: DollarSign,   iconBg: "bg-success" },
  { label: "Người dùng",   key: "total_users",    icon: Users,        iconBg: "bg-info" },
  { label: "Sản phẩm",     key: "total_products", icon: Package,      iconBg: "bg-warning" },
];

function fmt(n: number) {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency", currency: "VND", maximumFractionDigits: 0,
  }).format(n);
}

function StatCard({
  label, value, icon: Icon, iconBg,
}: {
  label: string; value: string; icon: any; iconBg: string;
}) {
  return (
    // surface-card = rounded-card border border-border bg-white shadow-card
    <div className="surface-card p-5 flex items-center gap-4">
      <div className={`p-3 rounded-xl ${iconBg} shrink-0`}>
        <Icon size={22} className="text-white" aria-hidden="true" />
      </div>
      <div className="min-w-0">
        <p className="text-sm text-text-secondary">{label}</p>
        <p className="text-xl font-bold text-secondary tabular-nums truncate">{value}</p>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const [stats, setStats]     = useState<Stats | null>(null);
  const [range, setRange]     = useState<Range>("7d");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    adminFetch(`${API}/admin/stats?range=${range}`)
      .then((r) => r.json())
      .then((d) => setStats(d))
      .catch(() => setStats(null))
      .finally(() => setLoading(false));
  }, [range]);

  const maxRevenue = stats
    ? Math.max(...stats.revenue_by_day.map((d) => d.revenue), 1)
    : 1;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-secondary">Dashboard</h1>

      {/* Stat cards */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {STAT_ICONS.map(({ label, key, icon, iconBg }) => {
          const raw = stats?.[key] as number | undefined;
          const value = loading
            ? "…"
            : key === "total_revenue"
            ? fmt(raw ?? 0)
            : String(raw ?? 0);
          return (
            <StatCard key={key} label={label} value={value} icon={icon} iconBg={iconBg} />
          );
        })}
      </div>

      {/* Biểu đồ doanh thu */}
      <div className="surface-card p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-secondary">Doanh thu theo ngày</h2>
          <div className="flex gap-1.5">
            {(["7d", "30d", "90d"] as Range[]).map((r) => (
              <button
                key={r}
                onClick={() => setRange(r)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors
                  ${range === r
                    ? "bg-primary text-white"
                    : "bg-surface-muted text-text-secondary hover:bg-border"}`}
              >
                {r === "7d" ? "7 ngày" : r === "30d" ? "30 ngày" : "90 ngày"}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="h-40 flex items-center justify-center text-text-muted text-sm">
            Đang tải…
          </div>
        ) : !stats || stats.revenue_by_day.length === 0 ? (
          <div className="h-40 flex items-center justify-center text-text-muted text-sm">
            Chưa có dữ liệu
          </div>
        ) : (
          <div className="flex items-end gap-1 h-40" role="img" aria-label="Biểu đồ doanh thu theo ngày">
            {stats.revenue_by_day.map((d) => {
              const pct = (d.revenue / maxRevenue) * 100;
              return (
                <div
                  key={d.date}
                  className="flex-1 flex flex-col items-center gap-1 group relative"
                >
                  <div
                    className="w-full bg-primary rounded-t hover:bg-primary-hover transition-colors"
                    style={{ height: `${Math.max(pct, 2)}%` }}
                  />
                  {/* Tooltip */}
                  <div className="absolute bottom-full mb-1 hidden group-hover:block
                                  bg-secondary text-white text-xs rounded-lg px-2 py-1
                                  whitespace-nowrap z-10 shadow-lg">
                    {d.date}: {fmt(d.revenue)}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Đơn chờ xử lý — dùng warning token */}
      {stats && stats.pending_orders > 0 && (
        <div className="rounded-card bg-warning-soft border border-warning/20 p-4 flex items-center gap-3">
          <TrendingUp className="text-warning shrink-0" size={20} aria-hidden="true" />
          <p className="text-sm text-text-primary">
            Có <strong className="text-warning">{stats.pending_orders}</strong> đơn hàng đang chờ xác nhận.
          </p>
        </div>
      )}
    </div>
  );
}
