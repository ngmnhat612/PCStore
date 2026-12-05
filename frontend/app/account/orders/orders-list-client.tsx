"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SafeImage } from "@/components/ui/safe-image";
import { formatPrice } from "@/lib/utils";
import { ApiError } from "@/lib/api-client";
import {
  fetchMyOrders,
  statusLabel,
  type OrderListResponse,
  type OrderSummary,
} from "@/lib/api/orders";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function resolveImage(path: string | null | undefined): string {
  if (!path) return "/products/cpu.svg";
  if (/^https?:\/\//.test(path)) return path;
  // Ảnh nằm trong frontend/public (không phục vụ từ backend); seed lưu path không có "/" đầu.
  const base = process.env.NEXT_PUBLIC_IMAGE_BASE_URL?.replace(/\/$/, "") || "";
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}

function formatDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

// ---------------------------------------------------------------------------
// Order row card
// ---------------------------------------------------------------------------

function OrderCard({ order }: { order: OrderSummary }) {
  return (
    <Card className="p-4 sm:p-5 hover:shadow-md transition-shadow">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {/* Left: image + meta */}
        <div className="flex gap-3">
          {order.first_item && (
            <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-surface-muted">
              <SafeImage
                src={resolveImage(order.first_item.image_path)}
                alt={order.first_item.product_name}
                className="p-1"
                sizes="56px"
              />
            </div>
          )}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-mono text-xs font-semibold text-text-muted break-all">
                #{String(order._id).slice(-8).toUpperCase()}
              </p>
              <span className="inline-flex rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
                {statusLabel(order.current_status)}
              </span>
            </div>
            {order.first_item && (
              <p className="mt-1 line-clamp-1 text-sm font-semibold text-secondary">
                {order.first_item.product_name}
                {order.item_count > 1 && (
                  <span className="ml-1 text-xs text-text-muted font-normal">
                    +{order.item_count - 1} sản phẩm khác
                  </span>
                )}
              </p>
            )}
            <p className="mt-0.5 text-xs text-text-muted">
              {formatDateTime(order.created_at)} · {order.item_count} sản phẩm
            </p>
          </div>
        </div>

        {/* Right: total + action */}
        <div className="flex items-center justify-between gap-4 sm:justify-end sm:flex-col sm:items-end">
          <div className="sm:text-right">
            <p className="text-[11px] text-text-muted">Tổng thanh toán</p>
            <p className="price text-primary">{formatPrice(order.total)}</p>
          </div>
          <Button asChild size="sm" variant="outline" className="shrink-0">
            <Link href={`/account/orders/${order._id}`}>Chi tiết</Link>
          </Button>
        </div>
      </div>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Skeleton
// ---------------------------------------------------------------------------

function SkeletonList() {
  return (
    <div className="animate-pulse space-y-3">
      {[1, 2, 3].map((i) => (
        <div key={i} className="h-24 rounded-xl bg-surface-muted" />
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Pagination
// ---------------------------------------------------------------------------

function Pagination({
  page,
  totalPages,
  onPage,
}: {
  page: number;
  totalPages: number;
  onPage: (p: number) => void;
}) {
  if (totalPages <= 1) return null;

  // Show up to 5 page buttons
  const pages: number[] = [];
  const start = Math.max(1, page - 2);
  const end = Math.min(totalPages, start + 4);
  for (let p = start; p <= end; p++) pages.push(p);

  return (
    <div className="mt-6 flex items-center justify-center gap-1">
      <Button
        variant="outline"
        size="sm"
        onClick={() => onPage(page - 1)}
        disabled={page <= 1}
        aria-label="Trang trước"
      >
        ‹
      </Button>

      {start > 1 && (
        <>
          <Button variant="outline" size="sm" onClick={() => onPage(1)}>
            1
          </Button>
          {start > 2 && (
            <span className="px-1 text-text-muted text-sm">…</span>
          )}
        </>
      )}

      {pages.map((p) => (
        <Button
          key={p}
          variant={p === page ? "default" : "outline"}
          size="sm"
          onClick={() => onPage(p)}
          aria-current={p === page ? "page" : undefined}
        >
          {p}
        </Button>
      ))}

      {end < totalPages && (
        <>
          {end < totalPages - 1 && (
            <span className="px-1 text-text-muted text-sm">…</span>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPage(totalPages)}
          >
            {totalPages}
          </Button>
        </>
      )}

      <Button
        variant="outline"
        size="sm"
        onClick={() => onPage(page + 1)}
        disabled={page >= totalPages}
        aria-label="Trang sau"
      >
        ›
      </Button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

export function OrdersListClient() {
  const [page, setPage] = useState(1);
  const [data, setData] = useState<OrderListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback((p: number) => {
    setLoading(true);
    setError(null);

    fetchMyOrders(p, 10)
      .then((res) => {
        setData(res);
        setPage(res.page);
        setLoading(false);
      })
      .catch((err: unknown) => {
        let msg = "Không thể tải danh sách đơn hàng. Vui lòng thử lại.";
        if (err instanceof ApiError) {
          if (err.status === 401)
            msg = "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.";
          else msg = err.messages.join(" ") || msg;
        }
        setError(msg);
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    load(1);
  }, [load]);

  function handlePage(p: number) {
    load(p);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // ── Loading ──
  if (loading && !data) return <SkeletonList />;

  // ── Error ──
  if (error && !data) {
    return (
      <div className="flex flex-col items-center gap-4 py-12 text-center">
        <div className="rounded-full bg-danger/10 p-4 text-3xl">⚠️</div>
        <p className="max-w-sm text-sm text-text-secondary">{error}</p>
        <Button onClick={() => load(page)}>Thử lại</Button>
      </div>
    );
  }

  // ── Empty ──
  if (data && data.items.length === 0) {
    return (
      <div className="flex flex-col items-center gap-4 py-12 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-surface-muted text-3xl">
          📦
        </div>
        <h3 className="text-lg font-semibold text-secondary">
          Chưa có đơn hàng nào
        </h3>
        <p className="text-sm text-text-secondary">
          Hãy khám phá sản phẩm và đặt đơn đầu tiên của bạn.
        </p>
        <Button asChild>
          <Link href="/products">Khám phá sản phẩm</Link>
        </Button>
      </div>
    );
  }

  return (
    <div>
      {/* Summary */}
      {data && (
        <p className="mb-3 text-xs text-text-muted">
          {data.total} đơn hàng · trang {data.page}/{data.totalPages}
        </p>
      )}

      {/* Loading overlay when switching pages */}
      <div className={loading ? "pointer-events-none opacity-50" : ""}>
        <div className="space-y-3">
          {data?.items.map((order) => (
            <OrderCard key={order._id} order={order} />
          ))}
        </div>

        {data && (
          <Pagination
            page={data.page}
            totalPages={data.totalPages}
            onPage={handlePage}
          />
        )}
      </div>

      {/* Inline error on page-switch failure */}
      {error && data && (
        <p className="mt-3 text-center text-sm text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
