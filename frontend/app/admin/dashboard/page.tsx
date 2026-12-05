"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { adminFetch, clearAdminAuth } from "@/lib/admin-auth";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import {
  ShoppingCart,
  Users,
  DollarSign,
  Package,
  TrendingUp,
  TrendingDown,
  RefreshCw,
  Minus,
  UserPlus,
  AlertTriangle,
  PackageX,
} from "lucide-react";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001/api";

// ─── Types ───────────────────────────────────────────────────────────────────

interface TopProduct {
  product_name: string;
  quantity_sold: number;
  revenue: number;
}

interface Stats {
  range: string;
  total_orders: number;
  all_orders: number;
  total_revenue: number;
  total_users: number;
  total_products: number;
  pending_orders: number;
  revenue_by_day: { date: string; revenue: number }[];
  top_products: TopProduct[];
  new_users: number;
  new_users_by_day: { date: string; count: number }[];
  out_of_stock_variants: number;
  low_stock_variants: number;
}

interface BucketPrevious {
  revenue: number;
  orders: number;
  units: number;
  product_types: number;
}

interface Bucket {
  start: string;
  label: string;
  revenue: number;
  orders: number;
  units: number;
  product_types: number;
  previous: BucketPrevious | null;
}

interface CategoryStat {
  category: string;
  units: number;
  revenue: number;
  product_types: number;
}

type CompareMetric = "revenue" | "orders" | "units" | "product_types";
const METRICS: { value: CompareMetric; label: string; unit: string }[] = [
  { value: "revenue", label: "Doanh thu", unit: "₫" },
  { value: "orders", label: "Số đơn bán", unit: "đơn" },
  { value: "units", label: "Số sản phẩm bán", unit: "sản phẩm" },
  { value: "product_types", label: "Số loại sản phẩm", unit: "loại" },
];

interface GrowthStats {
  revenue_percent: number | null;
  orders_percent: number | null;
  units_percent: number | null;
  product_types_percent: number | null;
}

interface PreviousStats {
  total_revenue: number;
  total_orders: number;
  total_units: number;
  total_product_types: number;
}

interface RevenueStats {
  granularity: string;
  from: string;
  to: string;
  total_revenue: number;
  total_orders: number;
  total_units: number;
  total_product_types: number;
  categories: CategoryStat[];
  buckets: Bucket[];
  previous: PreviousStats | null;
  growth: GrowthStats | null;
}

type Range = "7d" | "30d" | "12m";
type FilterMode = "year" | "quarter" | "month" | "week" | "range";
type Granularity = "day" | "week" | "month" | "quarter" | "year";
type CompareMode = "none" | "previous" | "year_ago";

// ─── Helpers ─────────────────────────────────────────────────────────────────

const fmtVND = (n: number) =>
  new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(n);

const fmtNum = (n: number) => new Intl.NumberFormat("vi-VN").format(n);

/** Format date as YYYY-MM-DD using local time (avoid UTC offset shifting day) */
function toLocalDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Returns Monday of the week containing `d` */
function getMondayOfWeek(d: Date): Date {
  const result = new Date(d);
  const dow = result.getDay(); // 0=Sun
  const diff = dow === 0 ? -6 : 1 - dow;
  result.setDate(result.getDate() + diff);
  return result;
}

/** Returns Sunday of the week containing `d` */
function getSundayOfWeek(d: Date): Date {
  const mon = getMondayOfWeek(d);
  const sun = new Date(mon);
  sun.setDate(mon.getDate() + 6);
  return sun;
}

/** Days between two date strings YYYY-MM-DD */
function daysBetween(from: string, to: string): number {
  return (
    (new Date(to).getTime() - new Date(from).getTime()) / (1000 * 60 * 60 * 24) + 1
  );
}

/** Max buckets for a granularity */
const GRAN_SIZES: Record<Granularity, number> = {
  day: 1,
  week: 7,
  month: 30,
  quarter: 91,
  year: 365,
};

function getBucketCount(from: string, to: string, gran: Granularity): number {
  return Math.ceil(daysBetween(from, to) / GRAN_SIZES[gran]);
}

const GRANULARITY_LABELS: Record<Granularity, string> = {
  day: "Ngày",
  week: "Tuần",
  month: "Tháng",
  quarter: "Quý",
  year: "Năm",
};

const BASIC_RANGES: { value: Range; label: string }[] = [
  { value: "7d", label: "7 ngày" },
  { value: "30d", label: "30 ngày" },
  { value: "12m", label: "12 tháng" },
];

// ─── Sub-components ───────────────────────────────────────────────────────────

function StatCard({
  label,
  value,
  icon: Icon,
  iconBg,
}: {
  label: string;
  value: string;
  icon: React.ElementType;
  iconBg: string;
}) {
  return (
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

function GrowthBadge({ pct }: { pct: number | null | undefined }) {
  if (pct == null)
    return <span className="text-text-muted text-sm tabular-nums">—</span>;
  const isUp = pct > 0;
  const isDown = pct < 0;
  const color = isUp ? "text-success" : isDown ? "text-error" : "text-text-muted";
  const Icon = isUp ? TrendingUp : isDown ? TrendingDown : Minus;
  return (
    <span className={`inline-flex items-center gap-1 text-sm font-semibold tabular-nums ${color}`}>
      <Icon size={14} aria-hidden="true" />
      {isUp ? "+" : ""}{pct.toFixed(1)}%
    </span>
  );
}

function CompareCard({
  label,
  current,
  previous,
  growth,
  formatFn,
}: {
  label: string;
  current: number;
  previous: number | null | undefined;
  growth: number | null | undefined;
  formatFn: (n: number) => string;
}) {
  return (
    <div className="surface-card p-4 flex flex-col gap-1.5">
      <p className="text-xs text-text-secondary uppercase tracking-wide">{label}</p>
      <p className="text-lg font-bold text-secondary tabular-nums">{formatFn(current)}</p>
      {previous != null && (
        <p className="text-xs text-text-muted tabular-nums">
          Kỳ trước: {formatFn(previous)}
        </p>
      )}
      <GrowthBadge pct={growth} />
    </div>
  );
}

function CustomTooltip({ active, payload, label }: { active?: boolean; payload?: any[]; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-secondary text-white text-xs rounded-lg px-3 py-2 shadow-lg space-y-1">
      <p className="font-medium">{label}</p>
      {payload.map((p: any) => (
        <p key={p.name}>
          <span className="opacity-70">{p.name}: </span>
          {fmtVND(p.value ?? 0)}
        </p>
      ))}
    </div>
  );
}

function CountTooltip({ active, payload, label, unit }: { active?: boolean; payload?: any[]; label?: string; unit: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-secondary text-white text-xs rounded-lg px-3 py-2 shadow-lg space-y-1">
      <p className="font-medium">{label}</p>
      {payload.map((p: any) => (
        <p key={p.name}>
          <span className="opacity-70">{p.name}: </span>
          {fmtNum(p.value ?? 0)} {unit}
        </p>
      ))}
    </div>
  );
}

function Skeleton({ className }: { className?: string }) {
  return (
    <div className={`animate-pulse rounded bg-surface-muted ${className ?? ""}`} />
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function DashboardPage() {
  const router = useRouter();

  // ── Basic stats state ──
  const [stats, setStats] = useState<Stats | null>(null);
  const [basicRange, setBasicRange] = useState<Range>("7d");
  const [basicLoading, setBasicLoading] = useState(true);
  const [basicError, setBasicError] = useState<string | null>(null);
  const basicAbortRef = useRef<AbortController | null>(null);

  // ── Revenue filter state ──
  const [filterMode, setFilterMode] = useState<FilterMode>("year");
  const [selectedYear, setSelectedYear] = useState(() => new Date().getFullYear());
  const [selectedQuarter, setSelectedQuarter] = useState<1 | 2 | 3 | 4>(
    () => Math.ceil((new Date().getMonth() + 1) / 3) as 1 | 2 | 3 | 4
  );
  const [selectedMonth, setSelectedMonth] = useState(() => new Date().getMonth() + 1);
  const [selectedWeekDate, setSelectedWeekDate] = useState(() => toLocalDate(new Date()));
  const [rangeFrom, setRangeFrom] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 29);
    return toLocalDate(d);
  });
  const [rangeTo, setRangeTo] = useState(() => toLocalDate(new Date()));
  const [granularity, setGranularity] = useState<Granularity>("day");
  const [compareMode, setCompareMode] = useState<CompareMode>("none");
  const [metric, setMetric] = useState<CompareMetric>("revenue");

  // ── Revenue data state ──
  const [revenueStats, setRevenueStats] = useState<RevenueStats | null>(null);
  const [revenueLoading, setRevenueLoading] = useState(true);
  const [revenueError, setRevenueError] = useState<string | null>(null);
  const revenueAbortRef = useRef<AbortController | null>(null);

  // ── Validation ──
  const [bucketWarning, setBucketWarning] = useState<string | null>(null);

  // ── Derive from/to from filter mode ──
  function deriveFromTo(): { from: string; to: string } {
    if (filterMode === "year") {
      return {
        from: `${selectedYear}-01-01`,
        to: `${selectedYear}-12-31`,
      };
    }
    if (filterMode === "quarter") {
      const startMonth = (selectedQuarter - 1) * 3 + 1;
      const endMonth = selectedQuarter * 3;
      const endDay = [0, 31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][endMonth];
      // Handle leap year for Q1 ending Feb
      const isLeap =
        selectedYear % 4 === 0 &&
        (selectedYear % 100 !== 0 || selectedYear % 400 === 0);
      const realEndDay = endMonth === 2 && isLeap ? 29 : endDay;
      return {
        from: `${selectedYear}-${String(startMonth).padStart(2, "0")}-01`,
        to: `${selectedYear}-${String(endMonth).padStart(2, "0")}-${realEndDay}`,
      };
    }
    if (filterMode === "month") {
      const lastDay = new Date(selectedYear, selectedMonth, 0).getDate();
      return {
        from: `${selectedYear}-${String(selectedMonth).padStart(2, "0")}-01`,
        to: `${selectedYear}-${String(selectedMonth).padStart(2, "0")}-${lastDay}`,
      };
    }
    if (filterMode === "week") {
      const d = new Date(selectedWeekDate + "T12:00:00"); // noon to avoid DST
      const mon = getMondayOfWeek(d);
      const sun = getSundayOfWeek(d);
      return { from: toLocalDate(mon), to: toLocalDate(sun) };
    }
    // range
    return { from: rangeFrom, to: rangeTo };
  }

  // ── Default granularity when filter mode changes ──
  useEffect(() => {
    if (filterMode === "year") setGranularity("month");
    else if (filterMode === "quarter") setGranularity("month");
    else if (filterMode === "month") setGranularity("day");
    else if (filterMode === "week") setGranularity("day");
    else setGranularity("day");
  }, [filterMode]);

  // ── Fetch basic stats ──
  const fetchBasicStats = useCallback(
    async (r: Range) => {
      basicAbortRef.current?.abort();
      basicAbortRef.current = new AbortController();
      setBasicLoading(true);
      setBasicError(null);
      try {
        const res = await adminFetch(`${API}/admin/stats?range=${r}`, {
          signal: basicAbortRef.current.signal,
        });
        if (res.status === 401 || res.status === 403) {
          clearAdminAuth();
          router.replace("/admin/login");
          return;
        }
        if (!res.ok) throw new Error(`Lỗi server: ${res.status}`);
        setStats(await res.json());
      } catch (err: any) {
        if (err.name === "AbortError") return;
        setBasicError("Không thể tải dữ liệu. Vui lòng thử lại.");
        setStats(null);
      } finally {
        setBasicLoading(false);
      }
    },
    [router]
  );

  // ── Fetch advanced revenue ──
  const fetchRevenue = useCallback(async () => {
    const { from, to } = deriveFromTo();

    // Validate from <= to
    if (from > to) {
      setRevenueError("Ngày bắt đầu không được sau ngày kết thúc.");
      return;
    }

    // Validate bucket count
    const count = getBucketCount(from, to, granularity);
    if (count > 366) {
      setBucketWarning(
        `Khoảng thời gian này tạo ra ~${count} bucket, vượt quá giới hạn 366. Hãy chọn granularity lớn hơn (ví dụ: Tháng hoặc Quý).`
      );
      return;
    }
    setBucketWarning(null);

    revenueAbortRef.current?.abort();
    revenueAbortRef.current = new AbortController();
    setRevenueLoading(true);
    setRevenueError(null);

    try {
      const params = new URLSearchParams({ granularity, from, to });
      if (compareMode !== "none") params.set("compare", compareMode);

      const res = await adminFetch(`${API}/admin/stats/revenue?${params}`, {
        signal: revenueAbortRef.current.signal,
      });
      if (res.status === 401 || res.status === 403) {
        clearAdminAuth();
        router.replace("/admin/login");
        return;
      }
      if (!res.ok) throw new Error(`Lỗi server: ${res.status}`);
      setRevenueStats(await res.json());
    } catch (err: any) {
      if (err.name === "AbortError") return;
      setRevenueError("Không thể tải dữ liệu doanh thu. Vui lòng thử lại.");
      setRevenueStats(null);
    } finally {
      setRevenueLoading(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    filterMode,
    selectedYear,
    selectedQuarter,
    selectedMonth,
    selectedWeekDate,
    rangeFrom,
    rangeTo,
    granularity,
    compareMode,
    router,
  ]);

  useEffect(() => {
    fetchBasicStats(basicRange);
    return () => basicAbortRef.current?.abort();
  }, [basicRange, fetchBasicStats]);

  useEffect(() => {
    fetchRevenue();
    return () => revenueAbortRef.current?.abort();
  }, [fetchRevenue]);

  // ── Chart data ──
  const chartData = (revenueStats?.buckets ?? []).map((b) => ({
    label: b.label,
    revenue: b.revenue,
    previousRevenue: b.previous?.revenue ?? null,
    current: b[metric],
    previousValue: b.previous ? b.previous[metric] : null,
  }));
  const metricInfo = METRICS.find((m) => m.value === metric) ?? METRICS[0];
  const categoryData = (revenueStats?.categories ?? []).map((c) => ({
    ...c,
    short_name: c.category.length > 20 ? `${c.category.slice(0, 19)}…` : c.category,
  }));

  const hasCompare = compareMode !== "none" && revenueStats?.previous != null;

  // ── Basic stat cards ──
  const rangeLabel = BASIC_RANGES.find((r) => r.value === basicRange)?.label ?? "";
  const statCards = [
    {
      label: "Tổng người dùng",
      value: basicLoading ? "…" : fmtNum(stats?.total_users ?? 0),
      icon: Users,
      iconBg: "bg-info",
    },
    {
      label: `Người dùng mới (${rangeLabel})`,
      value: basicLoading ? "…" : fmtNum(stats?.new_users ?? 0),
      icon: UserPlus,
      iconBg: "bg-secondary",
    },
    {
      label: `Đơn hàng (${rangeLabel})`,
      value: basicLoading ? "…" : fmtNum(stats?.all_orders ?? 0),
      icon: ShoppingCart,
      iconBg: "bg-primary",
    },
    {
      label: `Doanh thu (${rangeLabel})`,
      value: basicLoading ? "…" : fmtVND(stats?.total_revenue ?? 0),
      icon: DollarSign,
      iconBg: "bg-success",
    },
    {
      label: "Sản phẩm đang bán",
      value: basicLoading ? "…" : fmtNum(stats?.total_products ?? 0),
      icon: Package,
      iconBg: "bg-warning",
    },
  ];

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 5 }, (_, i) => currentYear - i);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-secondary">Dashboard</h1>
          <p className="mt-1 text-sm text-text-muted">
            Doanh thu chỉ tính đơn đã giao. Các chỉ số theo khoảng thời gian áp dụng cho: {rangeLabel}.
          </p>
        </div>
        <div className="flex gap-1.5" role="group" aria-label="Khoảng thời gian thống kê">
          {BASIC_RANGES.map(({ value: r, label }) => (
            <button
              key={r}
              onClick={() => setBasicRange(r)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors
                ${basicRange === r
                  ? "bg-primary text-white"
                  : "bg-surface-muted text-text-secondary hover:bg-border"}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Basic stat cards ── */}
      <div className="grid grid-cols-2 xl:grid-cols-5 gap-4">
        {statCards.map(({ label, value, icon, iconBg }) => (
          <StatCard key={label} label={label} value={value} icon={icon} iconBg={iconBg} />
        ))}
      </div>

      {/* ── Basic revenue bar chart (original) ── */}
      <div className="surface-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h2 className="font-semibold text-secondary">Doanh thu nhanh</h2>
        </div>

        {basicError ? (
          <div className="h-52 flex flex-col items-center justify-center gap-3 text-text-muted text-sm">
            <p>{basicError}</p>
            <button
              onClick={() => fetchBasicStats(basicRange)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-white text-xs font-semibold"
            >
              <RefreshCw size={14} /> Thử lại
            </button>
          </div>
        ) : basicLoading ? (
          <div className="h-52 flex items-center justify-center text-text-muted text-sm animate-pulse">
            Đang tải…
          </div>
        ) : !stats || stats.revenue_by_day.length === 0 ? (
          <div className="h-52 flex items-center justify-center text-text-muted text-sm">
            Chưa có dữ liệu doanh thu
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={208}>
            <BarChart
              data={stats.revenue_by_day}
              margin={{ top: 4, right: 8, left: 8, bottom: 4 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="var(--color-border, #e5e7eb)"
              />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 11, fill: "var(--color-text-secondary, #6b7280)" }}
                tickFormatter={(v: string) => v.slice(5)}
                interval="preserveStartEnd"
              />
              <YAxis
                tick={{ fontSize: 11, fill: "var(--color-text-secondary, #6b7280)" }}
                tickFormatter={(v: number) =>
                  v >= 1_000_000 ? `${(v / 1_000_000).toFixed(0)}M` : String(v)
                }
                width={48}
              />
              <Tooltip content={<CustomTooltip />} />
              <Bar
                dataKey="revenue"
                fill="var(--color-primary, #3b82f6)"
                radius={[4, 4, 0, 0]}
                maxBarSize={40}
                name="Doanh thu"
              />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* ── Người dùng mới + Top sản phẩm (biểu đồ) ── */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="surface-card p-5">
          <h2 className="font-semibold text-secondary mb-4">Người dùng mới ({rangeLabel})</h2>
          {basicLoading ? (
            <div className="h-56 flex items-center justify-center text-text-muted text-sm animate-pulse">Đang tải…</div>
          ) : !stats || stats.new_users_by_day.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-text-muted text-sm">Chưa có dữ liệu</div>
          ) : (
            <ResponsiveContainer width="100%" height={224}>
              <BarChart data={stats.new_users_by_day} margin={{ top: 4, right: 8, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border, #e5e7eb)" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 11, fill: "var(--color-text-secondary, #6b7280)" }}
                  tickFormatter={(v: string) => v.slice(5)}
                  interval="preserveStartEnd"
                />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "var(--color-text-secondary, #6b7280)" }} width={32} />
                <Tooltip content={<CountTooltip unit="người dùng" />} />
                <Bar dataKey="count" name="Đăng ký mới" fill="var(--color-info, #0ea5e9)" radius={[4, 4, 0, 0]} maxBarSize={40} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="surface-card p-5">
          <h2 className="font-semibold text-secondary mb-4">Sản phẩm bán chạy (số lượng, {rangeLabel})</h2>
          {basicLoading ? (
            <div className="h-56 flex items-center justify-center text-text-muted text-sm animate-pulse">Đang tải…</div>
          ) : !stats || stats.top_products.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-text-muted text-sm">Chưa có dữ liệu sản phẩm bán chạy</div>
          ) : (
            <ResponsiveContainer width="100%" height={224}>
              <BarChart
                layout="vertical"
                data={stats.top_products.map((p) => ({
                  ...p,
                  short_name: p.product_name.length > 22 ? `${p.product_name.slice(0, 21)}…` : p.product_name,
                }))}
                margin={{ top: 4, right: 16, left: 0, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border, #e5e7eb)" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: "var(--color-text-secondary, #6b7280)" }} />
                <YAxis type="category" dataKey="short_name" width={140} tick={{ fontSize: 11, fill: "var(--color-text-secondary, #6b7280)" }} />
                <Tooltip content={<CountTooltip unit="sản phẩm" />} />
                <Bar dataKey="quantity_sold" name="Đã bán" fill="var(--color-primary, #3b82f6)" radius={[0, 4, 4, 0]} maxBarSize={28} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* ── Advanced revenue analysis ── */}
      <div className="surface-card p-5 space-y-5">
        <h2 className="font-semibold text-secondary">Phân tích nâng cao: đơn bán, doanh thu, sản phẩm</h2>

        {/* Filter mode tabs */}
        <div className="flex flex-wrap gap-1.5">
          {(["year", "quarter", "month", "week", "range"] as FilterMode[]).map((m) => {
            const labels: Record<FilterMode, string> = {
              year: "Năm",
              quarter: "Quý",
              month: "Tháng",
              week: "Tuần",
              range: "Khoảng ngày",
            };
            return (
              <button
                key={m}
                onClick={() => setFilterMode(m)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors
                  ${filterMode === m
                    ? "bg-primary text-white"
                    : "bg-surface-muted text-text-secondary hover:bg-border"}`}
              >
                {labels[m]}
              </button>
            );
          })}
        </div>

        {/* Filter controls */}
        <div className="flex flex-wrap gap-3 items-end">
          {/* Year picker (shown for year / quarter / month) */}
          {(filterMode === "year" || filterMode === "quarter" || filterMode === "month") && (
            <div className="flex flex-col gap-1">
              <label className="text-xs text-text-secondary">Năm</label>
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                className="border border-border rounded-lg px-2.5 py-1.5 text-sm bg-surface text-secondary focus:outline-none focus:ring-2 focus:ring-primary/40"
              >
                {years.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>
          )}

          {/* Quarter picker */}
          {filterMode === "quarter" && (
            <div className="flex flex-col gap-1">
              <label className="text-xs text-text-secondary">Quý</label>
              <select
                value={selectedQuarter}
                onChange={(e) =>
                  setSelectedQuarter(Number(e.target.value) as 1 | 2 | 3 | 4)
                }
                className="border border-border rounded-lg px-2.5 py-1.5 text-sm bg-surface text-secondary focus:outline-none focus:ring-2 focus:ring-primary/40"
              >
                {[1, 2, 3, 4].map((q) => (
                  <option key={q} value={q}>Quý {q}</option>
                ))}
              </select>
            </div>
          )}

          {/* Month picker */}
          {filterMode === "month" && (
            <div className="flex flex-col gap-1">
              <label className="text-xs text-text-secondary">Tháng</label>
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(Number(e.target.value))}
                className="border border-border rounded-lg px-2.5 py-1.5 text-sm bg-surface text-secondary focus:outline-none focus:ring-2 focus:ring-primary/40"
              >
                {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                  <option key={m} value={m}>
                    Tháng {m}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Week picker */}
          {filterMode === "week" && (
            <div className="flex flex-col gap-1">
              <label className="text-xs text-text-secondary">Chọn ngày trong tuần</label>
              <input
                type="date"
                value={selectedWeekDate}
                onChange={(e) => setSelectedWeekDate(e.target.value)}
                className="border border-border rounded-lg px-2.5 py-1.5 text-sm bg-surface text-secondary focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
              {selectedWeekDate && (
                <span className="text-xs text-text-muted">
                  {(() => {
                    const d = new Date(selectedWeekDate + "T12:00:00");
                    return `Thứ Hai ${toLocalDate(getMondayOfWeek(d))} → Chủ nhật ${toLocalDate(getSundayOfWeek(d))}`;
                  })()}
                </span>
              )}
            </div>
          )}

          {/* Custom date range */}
          {filterMode === "range" && (
            <>
              <div className="flex flex-col gap-1">
                <label className="text-xs text-text-secondary">Từ ngày</label>
                <input
                  type="date"
                  value={rangeFrom}
                  max={rangeTo}
                  onChange={(e) => setRangeFrom(e.target.value)}
                  className="border border-border rounded-lg px-2.5 py-1.5 text-sm bg-surface text-secondary focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs text-text-secondary">Đến ngày</label>
                <input
                  type="date"
                  value={rangeTo}
                  min={rangeFrom}
                  onChange={(e) => setRangeTo(e.target.value)}
                  className="border border-border rounded-lg px-2.5 py-1.5 text-sm bg-surface text-secondary focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>
            </>
          )}

          {/* Granularity (always shown; for range mode allow changing) */}
          <div className="flex flex-col gap-1">
            <label className="text-xs text-text-secondary">Granularity</label>
            <select
              value={granularity}
              onChange={(e) => setGranularity(e.target.value as Granularity)}
              className="border border-border rounded-lg px-2.5 py-1.5 text-sm bg-surface text-secondary focus:outline-none focus:ring-2 focus:ring-primary/40"
            >
              {(["day", "week", "month", "quarter", "year"] as Granularity[]).map((g) => (
                <option key={g} value={g}>{GRANULARITY_LABELS[g]}</option>
              ))}
            </select>
          </div>

          {/* Compare */}
          <div className="flex flex-col gap-1">
            <label className="text-xs text-text-secondary">So sánh</label>
            <select
              value={compareMode}
              onChange={(e) => setCompareMode(e.target.value as CompareMode)}
              className="border border-border rounded-lg px-2.5 py-1.5 text-sm bg-surface text-secondary focus:outline-none focus:ring-2 focus:ring-primary/40"
            >
              <option value="none">Không so sánh</option>
              <option value="previous">Kỳ trước</option>
              <option value="year_ago">Cùng kỳ năm trước</option>
            </select>
          </div>
        </div>

        {/* Bucket warning */}
        {bucketWarning && (
          <div className="rounded-lg bg-warning-soft border border-warning/20 p-3 text-sm text-warning">
            {bucketWarning}
          </div>
        )}

        {/* Validation error */}
        {filterMode === "range" && rangeFrom > rangeTo && (
          <div className="rounded-lg bg-error-soft border border-error/20 p-3 text-sm text-error">
            Ngày bắt đầu không được sau ngày kết thúc.
          </div>
        )}

        {/* Compare stat cards */}
        {!revenueLoading && !revenueError && revenueStats && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <CompareCard
              label="Doanh thu"
              current={revenueStats.total_revenue}
              previous={revenueStats.previous?.total_revenue}
              growth={revenueStats.growth?.revenue_percent}
              formatFn={fmtVND}
            />
            <CompareCard
              label="Số đơn bán"
              current={revenueStats.total_orders}
              previous={revenueStats.previous?.total_orders}
              growth={revenueStats.growth?.orders_percent}
              formatFn={fmtNum}
            />
            <CompareCard
              label="Số sản phẩm bán"
              current={revenueStats.total_units}
              previous={revenueStats.previous?.total_units}
              growth={revenueStats.growth?.units_percent}
              formatFn={fmtNum}
            />
            <CompareCard
              label="Số loại sản phẩm"
              current={revenueStats.total_product_types}
              previous={revenueStats.previous?.total_product_types}
              growth={revenueStats.growth?.product_types_percent}
              formatFn={fmtNum}
            />
          </div>
        )}

        {/* Loading skeleton for compare cards */}
        {revenueLoading && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="surface-card p-4 space-y-2">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-6 w-28" />
                <Skeleton className="h-3 w-16" />
              </div>
            ))}
          </div>
        )}

        {/* Revenue line chart */}
        <div>
          {revenueError ? (
            <div className="h-64 flex flex-col items-center justify-center gap-3 text-text-muted text-sm">
              <p>{revenueError}</p>
              <button
                onClick={fetchRevenue}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-white text-xs font-semibold"
              >
                <RefreshCw size={14} /> Thử lại
              </button>
            </div>
          ) : revenueLoading ? (
            <div className="space-y-2 mt-2">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-5/6" />
              <Skeleton className="h-64 w-full mt-1" />
            </div>
          ) : !revenueStats || revenueStats.buckets.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-text-muted text-sm">
              Chưa có dữ liệu cho khoảng thời gian này
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={320}>
              <LineChart
                data={chartData}
                margin={{ top: 8, right: 16, left: 8, bottom: 4 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="var(--color-border, #e5e7eb)"
                />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: "var(--color-text-secondary, #6b7280)" }}
                  interval="preserveStartEnd"
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "var(--color-text-secondary, #6b7280)" }}
                  tickFormatter={(v: number) =>
                    v >= 1_000_000
                      ? `${(v / 1_000_000).toFixed(0)}M`
                      : v >= 1_000
                      ? `${(v / 1_000).toFixed(0)}K`
                      : String(v)
                  }
                  width={56}
                />
                <Tooltip content={<CustomTooltip />} />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="revenue"
                  name="Kỳ hiện tại"
                  stroke="var(--color-primary, #3b82f6)"
                  strokeWidth={2}
                  dot={chartData.length <= 60 ? { r: 3 } : false}
                  connectNulls={false}
                />
                {hasCompare && (
                  <Line
                    type="monotone"
                    dataKey="previousRevenue"
                    name="Kỳ so sánh"
                    stroke="var(--color-warning, #f59e0b)"
                    strokeWidth={2}
                    strokeDasharray="4 2"
                    dot={chartData.length <= 60 ? { r: 3 } : false}
                    connectNulls={false}
                  />
                )}
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* ── Biểu đồ so sánh theo kỳ + loại sản phẩm ── */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="surface-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h2 className="font-semibold text-secondary">
              So sánh theo {GRANULARITY_LABELS[granularity].toLowerCase()}
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {METRICS.map((m) => (
                <button
                  key={m.value}
                  onClick={() => setMetric(m.value)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors
                    ${metric === m.value
                      ? "bg-primary text-white"
                      : "bg-surface-muted text-text-secondary hover:bg-border"}`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
          {revenueLoading ? (
            <div className="h-64 flex items-center justify-center text-text-muted text-sm animate-pulse">Đang tải…</div>
          ) : !revenueStats || chartData.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-text-muted text-sm">Chưa có dữ liệu</div>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={chartData} margin={{ top: 4, right: 8, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border, #e5e7eb)" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: "var(--color-text-secondary, #6b7280)" }} interval="preserveStartEnd" />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: "var(--color-text-secondary, #6b7280)" }}
                  tickFormatter={(v: number) =>
                    metric === "revenue" && v >= 1_000_000 ? `${(v / 1_000_000).toFixed(0)}M` : String(v)
                  }
                  width={48}
                />
                <Tooltip
                  content={metric === "revenue" ? <CustomTooltip /> : <CountTooltip unit={metricInfo.unit} />}
                />
                <Legend />
                <Bar dataKey="current" name="Kỳ hiện tại" fill="var(--color-primary, #3b82f6)" radius={[4, 4, 0, 0]} maxBarSize={32} />
                {hasCompare && (
                  <Bar dataKey="previousValue" name="Kỳ so sánh" fill="var(--color-warning, #f59e0b)" radius={[4, 4, 0, 0]} maxBarSize={32} />
                )}
              </BarChart>
            </ResponsiveContainer>
          )}
          <p className="mt-2 text-xs text-text-muted">
            Chỉ tính đơn đã giao. Chọn Năm / Quý / Tháng / Tuần ở phần "Độ chi tiết" để xem so sánh theo từng kỳ; bật "So sánh" để đặt cạnh kỳ trước.
          </p>
        </div>

        <div className="surface-card p-5">
          <h2 className="font-semibold text-secondary mb-4">Loại sản phẩm đã bán (theo danh mục)</h2>
          {revenueLoading ? (
            <div className="h-64 flex items-center justify-center text-text-muted text-sm animate-pulse">Đang tải…</div>
          ) : categoryData.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-text-muted text-sm">Chưa có sản phẩm nào được bán trong kỳ này</div>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={Math.max(220, categoryData.length * 40 + 40)}>
                <BarChart layout="vertical" data={categoryData} margin={{ top: 4, right: 16, left: 0, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border, #e5e7eb)" horizontal={false} />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: "var(--color-text-secondary, #6b7280)" }} />
                  <YAxis type="category" dataKey="short_name" width={120} tick={{ fontSize: 11, fill: "var(--color-text-secondary, #6b7280)" }} />
                  <Tooltip content={<CountTooltip unit="sản phẩm" />} />
                  <Legend />
                  <Bar dataKey="units" name="Số lượng bán" fill="var(--color-primary, #3b82f6)" radius={[0, 4, 4, 0]} maxBarSize={22} />
                  <Bar dataKey="product_types" name="Số loại sản phẩm" fill="var(--color-success, #22c55e)" radius={[0, 4, 4, 0]} maxBarSize={22} />
                </BarChart>
              </ResponsiveContainer>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border text-left text-text-secondary">
                      <th className="pb-2 font-medium">Danh mục</th>
                      <th className="pb-2 text-right font-medium">Số lượng</th>
                      <th className="pb-2 text-right font-medium">Số loại</th>
                      <th className="pb-2 text-right font-medium">Doanh thu</th>
                    </tr>
                  </thead>
                  <tbody>
                    {categoryData.map((c) => (
                      <tr key={c.category} className="border-b border-border/50 last:border-0">
                        <td className="py-2 text-secondary font-medium">{c.category}</td>
                        <td className="py-2 text-right tabular-nums text-text-secondary">{fmtNum(c.units)}</td>
                        <td className="py-2 text-right tabular-nums text-text-secondary">{fmtNum(c.product_types)}</td>
                        <td className="py-2 text-right tabular-nums text-success font-medium">{fmtVND(c.revenue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>

      {/* ── Top 5 sản phẩm bán chạy ── */}
      <div className="surface-card p-5">
        <h2 className="font-semibold text-secondary mb-4">Top 5 sản phẩm bán chạy</h2>

        {basicLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3">
                <Skeleton className="h-6 w-6 rounded-full" />
                <Skeleton className="h-4 flex-1" />
                <Skeleton className="h-4 w-16" />
                <Skeleton className="h-4 w-24" />
              </div>
            ))}
          </div>
        ) : !stats || stats.top_products.length === 0 ? (
          <div className="text-text-muted text-sm">Chưa có dữ liệu sản phẩm bán chạy</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-text-secondary">
                  <th className="pb-2 w-8 font-medium">#</th>
                  <th className="pb-2 font-medium">Sản phẩm</th>
                  <th className="pb-2 text-right font-medium">Số lượng</th>
                  <th className="pb-2 text-right font-medium">Doanh thu</th>
                </tr>
              </thead>
              <tbody>
                {stats.top_products.map((p, i) => (
                  <tr
                    key={p.product_name}
                    className="border-b border-border/50 last:border-0"
                  >
                    <td className="py-2.5 pr-3">
                      <span
                        className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold
                          ${i === 0
                            ? "bg-warning text-white"
                            : i === 1
                            ? "bg-border text-secondary"
                            : i === 2
                            ? "bg-warning/40 text-secondary"
                            : "bg-surface-muted text-text-muted"}`}
                      >
                        {i + 1}
                      </span>
                    </td>
                    <td className="py-2.5 text-secondary font-medium truncate max-w-[200px]">
                      {p.product_name}
                    </td>
                    <td className="py-2.5 text-right tabular-nums text-text-secondary">
                      {fmtNum(p.quantity_sold)}
                    </td>
                    <td className="py-2.5 text-right tabular-nums text-success font-medium">
                      {fmtVND(p.revenue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── Việc cần xử lý ── */}
      {!basicLoading && stats && (stats.pending_orders > 0 || stats.out_of_stock_variants > 0 || stats.low_stock_variants > 0) && (
        <div className="surface-card p-5 space-y-3">
          <h2 className="font-semibold text-secondary">Việc cần xử lý</h2>
          {stats.pending_orders > 0 && (
            <Link href="/admin/orders" className="flex items-center gap-3 rounded-lg bg-warning-soft border border-warning/20 p-3 text-sm hover:opacity-90">
              <TrendingUp className="text-warning shrink-0" size={18} aria-hidden="true" />
              <span><strong className="text-warning">{fmtNum(stats.pending_orders)}</strong> đơn hàng đang chờ xác nhận.</span>
            </Link>
          )}
          {stats.out_of_stock_variants > 0 && (
            <Link href="/admin/inventory" className="flex items-center gap-3 rounded-lg bg-danger/5 border border-danger/20 p-3 text-sm hover:opacity-90">
              <PackageX className="text-danger shrink-0" size={18} aria-hidden="true" />
              <span><strong className="text-danger">{fmtNum(stats.out_of_stock_variants)}</strong> variant đã hết hàng, cần nhập thêm.</span>
            </Link>
          )}
          {stats.low_stock_variants > 0 && (
            <Link href="/admin/inventory" className="flex items-center gap-3 rounded-lg bg-warning-soft border border-warning/20 p-3 text-sm hover:opacity-90">
              <AlertTriangle className="text-warning shrink-0" size={18} aria-hidden="true" />
              <span><strong className="text-warning">{fmtNum(stats.low_stock_variants)}</strong> variant sắp hết hàng (tồn kho ≤ 5).</span>
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
