"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SafeImage } from "@/components/ui/safe-image";
import { formatPrice } from "@/lib/utils";
import { ApiError } from "@/lib/api-client";
import {
  fetchMyOrderById,
  statusLabel,
  type OrderDetail,
} from "@/lib/api/orders";
import { OrderStatusTimeline } from "./order-status-timeline";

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

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-text-muted">
      {children}
    </p>
  );
}

// ---------------------------------------------------------------------------
// Loading skeleton
// ---------------------------------------------------------------------------

function Skeleton() {
  return (
    <div className="animate-pulse space-y-4">
      <div className="h-6 w-48 rounded bg-surface-muted" />
      <div className="h-32 rounded-xl bg-surface-muted" />
      <div className="h-48 rounded-xl bg-surface-muted" />
      <div className="h-32 rounded-xl bg-surface-muted" />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main client component
// ---------------------------------------------------------------------------

export function OrderDetailClient({ id }: { id: string }) {
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetchMyOrderById(id)
      .then((data) => {
        if (!cancelled) {
          setOrder(data);
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        let msg = "Không thể tải thông tin đơn hàng. Vui lòng thử lại.";
        if (err instanceof ApiError) {
          if (err.status === 404)
            msg = "Không tìm thấy đơn hàng hoặc bạn không có quyền xem đơn này.";
          else if (err.status === 401)
            msg = "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.";
          else msg = err.messages.join(" ") || msg;
        }
        setError(msg);
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  // ── Loading ──
  if (loading) return <Skeleton />;

  // ── Error ──
  if (error || !order) {
    return (
      <div className="flex flex-col items-center gap-4 py-12 text-center">
        <div className="rounded-full bg-danger/10 p-4 text-3xl">⚠️</div>
        <p className="max-w-sm text-sm text-text-secondary">
          {error ?? "Đã xảy ra lỗi không xác định."}
        </p>
        <div className="flex gap-3">
          <Button asChild variant="outline">
            <Link href="/account/orders">Quay lại danh sách</Link>
          </Button>
          <Button onClick={() => window.location.reload()}>Thử lại</Button>
        </div>
      </div>
    );
  }

  const fullAddress = [order.shipping.address_line, order.shipping.city]
    .filter(Boolean)
    .join(", ");

  return (
    <div className="space-y-5">
      {/* ── Header ── */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold text-secondary">
            Đơn hàng #{String(order._id).slice(-8).toUpperCase()}
          </h2>
          <p className="mt-0.5 text-xs text-text-muted font-mono break-all">
            {order._id}
          </p>
          <p className="mt-1 text-xs text-text-muted">
            Đặt lúc {formatDateTime(order.created_at)}
          </p>
        </div>
        <span className="inline-flex rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
          {statusLabel(order.current_status)}
        </span>
      </div>

      {/* ── Status timeline ── */}
      <Card className="p-5">
        <SectionLabel>Theo dõi đơn hàng</SectionLabel>
        <OrderStatusTimeline
          currentStatus={order.current_status}
          statusHistory={order.status_history}
        />
      </Card>

      {/* ── Receiver info ── */}
      <Card className="p-5">
        <SectionLabel>Thông tin người nhận</SectionLabel>
        <p className="font-semibold text-secondary">
          {order.shipping.recipient_name}
        </p>
        <p className="mt-1 text-sm text-text-secondary">
          {order.shipping.phone}
        </p>
        <p className="text-sm text-text-secondary">{order.guest_email}</p>
        <p className="text-sm text-text-secondary">{fullAddress}</p>
      </Card>

      {/* ── Items ── */}
      <Card className="p-5">
        <SectionLabel>
          Sản phẩm ({order.items.length} loại ·{" "}
          {order.items.reduce((s, i) => s + i.quantity, 0)} sản phẩm)
        </SectionLabel>
        <div className="divide-y divide-border">
          {order.items.map((item, idx) => (
            <div
              key={`${String(item.variant_id)}-${idx}`}
              className="flex gap-3 py-3 text-sm"
            >
              <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-surface-muted">
                <SafeImage
                  src={resolveImage(item.image_path)}
                  alt={item.product_name}
                  className="p-1"
                  sizes="56px"
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 font-semibold text-secondary">
                  {item.product_name}
                </p>
                <p className="mt-0.5 text-xs text-text-muted">
                  {[item.variant_name, item.color, item.size]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                <p className="price mt-1 text-xs">
                  {formatPrice(item.unit_price)} × {item.quantity}
                </p>
              </div>
              <span className="shrink-0 font-semibold tabular-nums">
                {formatPrice(item.total_price)}
              </span>
            </div>
          ))}
        </div>
      </Card>

      {/* ── Payment breakdown ── */}
      <Card className="p-5">
        <SectionLabel>Chi tiết thanh toán</SectionLabel>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between text-text-secondary">
            <span>Tạm tính</span>
            <span className="tabular-nums">{formatPrice(order.subtotal)}</span>
          </div>
          <div className="flex justify-between text-text-secondary">
            <span>VAT</span>
            <span className="tabular-nums">{formatPrice(order.vat)}</span>
          </div>
          <div className="flex justify-between text-text-secondary">
            <span>Phí vận chuyển</span>
            <span className="tabular-nums">
              {order.shipping_charge === 0
                ? "Miễn phí"
                : formatPrice(order.shipping_charge)}
            </span>
          </div>
          {order.discount_amount > 0 && (
            <div className="flex justify-between text-success">
              <span>
                Giảm giá
                {order.coupon_code && (
                  <span className="ml-1 font-mono text-xs">
                    ({order.coupon_code})
                  </span>
                )}
              </span>
              <span className="tabular-nums">
                −{formatPrice(order.discount_amount)}
              </span>
            </div>
          )}
          {order.loyalty_points_used > 0 && (
            <div className="flex justify-between text-success">
              <span>
                Điểm tích lũy (
                {order.loyalty_points_used.toLocaleString("vi-VN")} điểm)
              </span>
              <span className="tabular-nums">
                −{formatPrice(order.loyalty_points_used * 1000)}
              </span>
            </div>
          )}
          <div className="border-t border-border pt-3">
            <div className="flex items-baseline justify-between">
              <span className="font-semibold text-secondary">
                Tổng thanh toán
              </span>
              <span className="price text-2xl text-primary">
                {formatPrice(order.total)}
              </span>
            </div>
          </div>
          <div className="flex justify-between text-text-secondary text-xs">
            <span>Phương thức thanh toán</span>
            <span>Thanh toán khi nhận hàng (COD)</span>
          </div>
          {order.loyalty_points_earned > 0 && (
            <p className="text-xs text-success">
              +{order.loyalty_points_earned.toLocaleString("vi-VN")} điểm tích
              lũy được cộng sau khi đơn hoàn tất.
            </p>
          )}
        </div>
      </Card>

      {/* ── Actions ── */}
      <div className="flex flex-wrap gap-2">
        <Button asChild variant="outline">
          <Link href="/account/orders">Quay lại danh sách</Link>
        </Button>
        <Button asChild>
          <Link href="/products">Tiếp tục mua sắm</Link>
        </Button>
      </div>
    </div>
  );
}
