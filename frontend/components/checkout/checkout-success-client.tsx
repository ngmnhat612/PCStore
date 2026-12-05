"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SafeImage } from "@/components/ui/safe-image";
import { formatPrice } from "@/lib/utils";

// ---------------------------------------------------------------------------
// Types — mirrors backend Order schema (order.toObject())
// ---------------------------------------------------------------------------

type OrderItem = {
  variant_id: string;
  product_name: string;
  variant_name: string;
  color?: string;
  size?: string;
  image_path: string | null;
  quantity: number;
  unit_price: number;
  total_price: number;
};

type OrderShipping = {
  recipient_name: string;
  phone: string;
  address_line: string;
  city?: string;
};

type Order = {
  _id: string;
  guest_email: string;
  coupon_code: string | null;
  loyalty_points_used: number;
  loyalty_points_earned: number;
  items: OrderItem[];
  shipping: OrderShipping;
  subtotal: number;
  shipping_charge: number;
  vat: number;
  discount_amount: number;
  total: number;
  current_status: number;
  created_at: string;
};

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

const STATUS_LABELS: Record<number, string> = {
  1: "Chờ xác nhận",
  2: "Đã xác nhận",
  3: "Đang giao hàng",
  4: "Đã giao",
};

function statusLabel(status: number): string {
  return STATUS_LABELS[status] ?? `Trạng thái ${status}`;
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
// Sub-components
// ---------------------------------------------------------------------------

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-text-muted">
      {children}
    </p>
  );
}

function Row({
  label,
  value,
  highlight,
}: {
  label: React.ReactNode;
  value: React.ReactNode;
  highlight?: boolean;
}) {
  return (
    <div
      className={`flex items-center justify-between gap-3 py-2.5 text-sm ${highlight ? "font-semibold text-secondary" : "text-text-secondary"
        }`}
    >
      <span>{label}</span>
      <span className="text-right">{value}</span>
    </div>
  );
}

// ---------------------------------------------------------------------------
// No-data fallback
// ---------------------------------------------------------------------------

function NoOrderFallback({ orderId }: { orderId: string }) {
  const hasId = orderId && orderId !== "PC-DEMO";
  return (
    <div className="page-shell py-14">
      <Card className="mx-auto max-w-lg p-8 text-center sm:p-12">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-surface-muted text-3xl">
          📋
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-secondary">
          {hasId ? "Đơn hàng đã được đặt" : "Không tìm thấy thông tin đơn hàng"}
        </h1>
        <p className="mt-3 text-sm leading-6 text-text-secondary">
          {hasId
            ? "Thông tin chi tiết đã được xóa khỏi phiên làm việc. Đơn hàng của bạn đã được lưu vào hệ thống."
            : "Không có thông tin đơn hàng để hiển thị."}
        </p>
        {hasId && (
          <p className="mt-2 text-xs text-text-muted">
            Mã đơn hàng: <span className="font-mono font-semibold text-primary">{orderId}</span>
          </p>
        )}
        <div className="mt-8 flex flex-col justify-center gap-2 sm:flex-row">
          <Button asChild size="lg">
            <Link href="/products">Tiếp tục mua sắm</Link>
          </Button>
          {hasId && (
            <Button asChild variant="outline" size="lg">
              <Link href="/account/orders">Xem đơn hàng của tôi</Link>
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main success view
// ---------------------------------------------------------------------------

function OrderSuccessView({ order }: { order: Order }) {
  const fullAddress = [order.shipping.address_line, order.shipping.city]
    .filter(Boolean)
    .join(", ");

  return (
    <div className="page-shell py-10">
      <div className="mx-auto max-w-2xl">
        {/* ── Header ── */}
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-success/10 text-4xl">
            ✅
          </div>
          <p className="inline-flex rounded-full bg-success-soft px-3 py-1 text-xs font-semibold text-green-700">
            Đơn hàng đã được ghi nhận
          </p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-secondary sm:text-4xl">
            Đặt hàng thành công!
          </h1>
          <p className="mt-2 text-sm text-text-secondary">
            Cảm ơn bạn đã mua sắm tại PCStore.
          </p>
        </div>

        {/* ── Order meta ── */}
        <Card className="mb-4 p-5">
          <div className="grid gap-2 sm:grid-cols-2">
            <div>
              <p className="text-xs text-text-muted">Mã đơn hàng</p>
              <p className="mt-0.5 font-mono text-sm font-semibold text-primary break-all">
                {String(order._id)}
              </p>
            </div>
            <div className="sm:text-right">
              <p className="text-xs text-text-muted">Thời gian đặt</p>
              <p className="mt-0.5 text-sm font-semibold text-secondary">
                {order.created_at ? formatDateTime(order.created_at) : "—"}
              </p>
            </div>
            <div>
              <p className="text-xs text-text-muted">Trạng thái</p>
              <span className="mt-0.5 inline-flex rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                {statusLabel(order.current_status)}
              </span>
            </div>
            <div className="sm:text-right">
              <p className="text-xs text-text-muted">Phương thức thanh toán</p>
              <p className="mt-0.5 text-sm font-semibold text-secondary">
                Thanh toán khi nhận hàng (COD)
              </p>
            </div>
          </div>
        </Card>

        {/* ── Receiver info ── */}
        <Card className="mb-4 p-5">
          <SectionLabel>Thông tin người nhận</SectionLabel>
          <p className="font-semibold text-secondary">
            {order.shipping.recipient_name}
          </p>
          <p className="mt-1 text-sm text-text-secondary">
            {order.shipping.phone}
          </p>
          {order.guest_email && (
            <p className="text-sm text-text-secondary">{order.guest_email}</p>
          )}
          <p className="mt-1 text-sm text-text-secondary">{fullAddress}</p>
        </Card>

        {/* ── Items ── */}
        <Card className="mb-4 p-5">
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
        <Card className="mb-4 p-5">
          <SectionLabel>Chi tiết thanh toán</SectionLabel>
          <div className="divide-y divide-border">
            <Row label="Tạm tính" value={formatPrice(order.subtotal)} />
            <Row label="VAT" value={formatPrice(order.vat)} />
            <Row
              label="Phí vận chuyển"
              value={
                order.shipping_charge === 0
                  ? "Miễn phí"
                  : formatPrice(order.shipping_charge)
              }
            />
            {order.discount_amount > 0 && (
              <Row
                label={
                  <>
                    Giảm giá
                    {order.coupon_code && (
                      <span className="ml-1 font-mono text-xs">
                        ({order.coupon_code})
                      </span>
                    )}
                  </>
                }
                value={
                  <span className="text-success">
                    −{formatPrice(order.discount_amount)}
                  </span>
                }
              />
            )}
            {order.loyalty_points_used > 0 && (
              <Row
                label={`Điểm tích lũy (${order.loyalty_points_used.toLocaleString("vi-VN")} điểm)`}
                value={
                  <span className="text-success">
                    −{formatPrice(order.loyalty_points_used * 1000)}
                  </span>
                }
              />
            )}
            <div className="pt-1">
              <Row
                label="Tổng thanh toán"
                value={
                  <span className="price text-xl text-primary">
                    {formatPrice(order.total)}
                  </span>
                }
                highlight
              />
            </div>
          </div>
          {order.loyalty_points_earned > 0 && (
            <p className="mt-2 text-xs text-success">
              +{order.loyalty_points_earned.toLocaleString("vi-VN")} điểm tích
              lũy sẽ được cộng vào tài khoản sau khi đơn hoàn tất.
            </p>
          )}
        </Card>

        {/* ── Email notice ── */}
        <p className="mb-6 rounded-lg bg-primary-soft px-4 py-3 text-xs leading-5 text-blue-900">
          Email xác nhận sẽ được gửi đến{" "}
          <strong>{order.guest_email}</strong>. Phương thức:{" "}
          <strong>Thanh toán khi nhận hàng (COD)</strong>.
        </p>

        {/* ── Actions ── */}
        <div className="flex flex-col justify-center gap-2 sm:flex-row">
          <Button asChild size="lg">
            <Link href="/products">Tiếp tục mua sắm</Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link href="/account/orders">Xem đơn hàng của tôi</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Root export — reads sessionStorage and matches order _id
// ---------------------------------------------------------------------------

export function CheckoutSuccessClient({ orderId }: { orderId: string }) {
  const [order, setOrder] = useState<Order | null | "not-found">(null);

  useEffect(() => {
    // Guard: "PC-DEMO" means no real order was provided
    if (!orderId || orderId === "PC-DEMO") {
      setOrder("not-found");
      return;
    }

    try {
      const raw = sessionStorage.getItem("pcstore-last-order");
      if (!raw) {
        setOrder("not-found");
        return;
      }
      const parsed = JSON.parse(raw) as Order;

      // Verify the stored order matches the URL param (prevents stale order bleed)
      if (String(parsed._id) === orderId) {
        setOrder(parsed);
        // Keep in sessionStorage for one more load (user might open email and come back)
        // but DO NOT remove here — the data is still valid for this session
      } else {
        setOrder("not-found");
      }
    } catch {
      setOrder("not-found");
    }
  }, [orderId]);

  // Still loading from sessionStorage (avoid flash)
  if (order === null) {
    return (
      <div className="page-shell flex items-center justify-center py-20">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (order === "not-found") {
    return <NoOrderFallback orderId={orderId} />;
  }

  return <OrderSuccessView order={order} />;
}
