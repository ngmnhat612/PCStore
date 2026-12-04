"use client";

import Link from "next/link";
import { useEffect, useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { fetchMyOrders, type Order } from "@/lib/api/orders";
import { useApp } from "@/components/providers";

function formatDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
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

const LIMIT = 10;

export default function OrdersPage() {
  const { user, hydrated } = useApp();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const loadOrders = useCallback(async (p: number) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchMyOrders({ page: p, limit: LIMIT });
      setOrders(res.items);
      setTotalPages(res.totalPages);
    } catch {
      setError("Không thể tải lịch sử đơn hàng. Vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (hydrated && user) loadOrders(page);
    else if (hydrated && !user) setLoading(false);
  }, [hydrated, user, page, loadOrders]);

  if (!hydrated || loading) {
    return (
      <div className="space-y-3">
        <div className="mb-4">
          <h2 className="font-semibold text-secondary">Lịch sử mua hàng</h2>
          <p className="text-xs text-text-muted">Theo dõi các đơn hàng đã đặt trong tài khoản.</p>
        </div>
        {[1, 2, 3].map((i) => (
          <Card key={i} className="animate-pulse p-4 sm:p-5">
            <div className="h-5 w-32 rounded bg-slate-100" />
            <div className="mt-2 h-4 w-48 rounded bg-slate-100" />
          </Card>
        ))}
      </div>
    );
  }

  if (!user) {
    return (
      <div className="rounded-lg border border-border p-8 text-center">
        <p className="text-text-secondary">Vui lòng đăng nhập để xem lịch sử đơn hàng.</p>
        <Button asChild className="mt-4">
          <Link href="/login">Đăng nhập</Link>
        </Button>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-lg border border-border p-8 text-center">
        <p className="text-text-secondary">{error}</p>
        <Button className="mt-4" onClick={() => loadOrders(page)}>Thử lại</Button>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-4">
        <h2 className="font-semibold text-secondary">Lịch sử mua hàng</h2>
        <p className="text-xs text-text-muted">Theo dõi các đơn hàng đã đặt trong tài khoản.</p>
      </div>

      {orders.length === 0 ? (
        <div className="rounded-lg border border-border p-10 text-center">
          <p className="text-text-secondary">Bạn chưa có đơn hàng nào.</p>
          <Button asChild className="mt-4">
            <Link href="/products">Khám phá sản phẩm</Link>
          </Button>
        </div>
      ) : (
        <>
          <div className="space-y-3">
            {orders.map((order) => (
              <Card key={order.id} className="p-4 sm:p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-secondary">{order.orderCode}</p>
                      <Badge variant={statusVariant(order.status)}>{order.status}</Badge>
                    </div>
                    <p className="mt-1 text-xs text-text-muted">
                      Ngày đặt: {formatDate(order.createdAt)} · {order.lines.length} sản phẩm
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-4 sm:justify-end">
                    <div className="sm:text-right">
                      <p className="text-[11px] text-text-muted">Tổng thanh toán</p>
                      <p className="price text-primary">{formatPrice(order.total)}</p>
                    </div>
                    <Button asChild size="sm" variant="outline">
                      <Link href={`/account/orders/${order.id}`}>Chi tiết</Link>
                    </Button>
                  </div>
                </div>
                <div className="mt-3 border-t border-border pt-3 text-xs text-text-secondary">
                  {order.lines.map((line) => `${line.name}${line.variantLabel ? ` (${line.variantLabel})` : ""} × ${line.quantity}`).join(" · ")}
                </div>
              </Card>
            ))}
          </div>

          {totalPages > 1 && (
            <div className="mt-5 flex items-center justify-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Trước
              </Button>
              <span className="text-sm text-text-secondary">
                Trang {page} / {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Sau
              </Button>
            </div>
          )}
        </>
      )}

      <div className="mt-5 text-center">
        <Button asChild variant="outline">
          <Link href="/products">Tiếp tục mua sắm</Link>
        </Button>
      </div>
    </div>
  );
}
