"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { fetchMyOrder, ORDER_STATUSES, type Order } from "@/lib/api/orders";
import { useApp } from "@/components/providers";

function formatDate(iso: string) {
  try {
    return new Date(iso).toLocaleString("vi-VN", {
      day: "2-digit", month: "2-digit", year: "numeric",
      hour: "2-digit", minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

function formatPrice(amount: number) {
  return amount.toLocaleString("vi-VN") + "₫";
}

function statusVariant(status: string): "success" | "info" | "warning" | "default" {
  if (status === "Đã giao") return "success";
  if (status === "Đang giao") return "info";
  if (status === "Chờ xác nhận") return "warning";
  return "default";
}

export default function OrderDetailPage({ params }: { params: { id: string } }) {
  const { user, hydrated } = useApp();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!hydrated) return;
    if (!user) { setLoading(false); return; }

    fetchMyOrder(params.id).then((data) => {
      if (!data) setNotFound(true);
      else setOrder(data);
    }).finally(() => setLoading(false));
  }, [hydrated, user, params.id]);

  if (!hydrated || loading) {
    return (
      <div className="space-y-5">
        {[1, 2, 3].map((i) => (
          <Card key={i} className="animate-pulse p-5">
            <div className="h-5 w-48 rounded bg-slate-100" />
            <div className="mt-3 h-4 w-32 rounded bg-slate-100" />
          </Card>
        ))}
      </div>
    );
  }

  if (!user) {
    return (
      <div className="rounded-lg border border-border p-8 text-center">
        <p className="text-text-secondary">Vui lòng đăng nhập để xem chi tiết đơn hàng.</p>
        <Button asChild className="mt-4"><Link href="/login">Đăng nhập</Link></Button>
      </div>
    );
  }

  if (notFound || !order) {
    return (
      <div className="rounded-lg border border-border p-8 text-center">
        <p className="text-text-secondary">Không tìm thấy đơn hàng này.</p>
        <Button asChild variant="outline" className="mt-4"><Link href="/account/orders">Quay lại</Link></Button>
      </div>
    );
  }

  const currentIndex = ORDER_STATUSES.indexOf(order.status);
  const displayHistory = order.statusHistory.length > 0
    ? [...order.statusHistory].sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime())
    : [{ status: order.status, time: order.createdAt, note: "Trạng thái hiện tại" }];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold text-secondary">Đơn hàng {order.orderCode}</h2>
          <p className="mt-1 text-xs text-text-muted">Đặt ngày {formatDate(order.createdAt)}</p>
        </div>
        <Badge variant={statusVariant(order.status)}>{order.status}</Badge>
      </div>

      {/* Tracking */}
      <Card className="p-5">
        <h3 className="mb-5 font-semibold text-secondary">Theo dõi đơn hàng</h3>
        <div className="grid gap-4 sm:grid-cols-4">
          {ORDER_STATUSES.map((status, index) => (
            <div key={status} className="flex items-start gap-3 sm:flex-col sm:items-center sm:text-center">
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                  index <= currentIndex ? "bg-primary text-white" : "bg-slate-100 text-text-muted"
                }`}
              >
                <span className="text-xs font-semibold tabular-nums">{index + 1}</span>
              </div>
              <div>
                <p className={`text-xs font-semibold ${index <= currentIndex ? "text-secondary" : "text-text-muted"}`}>
                  {status}
                </p>
                <p className="mt-1 text-[10px] text-text-muted">
                  {index <= currentIndex ? "Đã cập nhật" : "Đang chờ"}
                </p>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Status History */}
      <Card className="p-5">
        <h3 className="mb-3 font-semibold text-secondary">Lịch sử cập nhật trạng thái</h3>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[420px] text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs text-text-muted">
                <th className="py-2 pr-4 font-semibold">Trạng thái</th>
                <th className="py-2 pr-4 font-semibold">Thời gian</th>
                <th className="py-2 font-semibold">Ghi chú</th>
              </tr>
            </thead>
            <tbody>
              {displayHistory.map((h, i) => (
                <tr key={`${h.status}-${i}`} className="border-b border-border last:border-0">
                  <td className="py-3 pr-4 font-semibold text-secondary">{h.status}</td>
                  <td className="py-3 pr-4 text-text-secondary">{formatDate(h.time)}</td>
                  <td className="py-3 text-text-muted">{h.note ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Products */}
      <Card className="p-5">
        <h3 className="font-semibold text-secondary">Sản phẩm trong đơn</h3>
        {order.lines.map((line) => (
          <div key={`${line.productId}-${line.variantId}`} className="flex items-start justify-between gap-3 border-b border-border py-3 last:border-0">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-secondary break-words">{line.name}</p>
              {line.variantLabel && <p className="text-xs text-text-muted">{line.variantLabel}</p>}
            </div>
            <div className="shrink-0 text-right">
              <p className="text-sm text-text-secondary">× {line.quantity}</p>
              <p className="text-xs text-text-muted">{formatPrice(line.price * line.quantity)}</p>
            </div>
          </div>
        ))}
        <div className="mt-3 space-y-1 border-t border-border pt-4">
          <div className="flex justify-between text-sm text-text-secondary">
            <span>Tạm tính</span>
            <span>{formatPrice(order.subtotal)}</span>
          </div>
          {order.discountAmount > 0 && (
            <div className="flex justify-between text-sm text-green-600">
              <span>Giảm giá</span>
              <span>−{formatPrice(order.discountAmount)}</span>
            </div>
          )}
          <div className="flex justify-between font-bold">
            <span>Tổng thanh toán</span>
            <span className="price text-xl text-primary">{formatPrice(order.total)}</span>
          </div>
        </div>
      </Card>

      {/* Shipping address */}
      {order.shippingAddress && (
        <Card className="p-5">
          <h3 className="mb-2 font-semibold text-secondary">Địa chỉ nhận hàng</h3>
          <p className="text-sm font-semibold text-secondary">{order.shippingAddress.full_name}</p>
          <p className="text-sm text-text-secondary">{order.shippingAddress.phone}</p>
          <p className="text-sm text-text-secondary">{order.shippingAddress.address_line}{order.shippingAddress.city ? `, ${order.shippingAddress.city}` : ""}</p>
          {order.shippingAddress.note && (
            <p className="mt-1 text-xs text-text-muted">Ghi chú: {order.shippingAddress.note}</p>
          )}
        </Card>
      )}

      <div className="flex flex-wrap gap-2">
        <Button asChild variant="outline">
          <Link href="/account/orders">Quay lại đơn hàng</Link>
        </Button>
        <Button asChild>
          <Link href="/products">Tiếp tục mua sắm</Link>
        </Button>
      </div>
    </div>
  );
}
