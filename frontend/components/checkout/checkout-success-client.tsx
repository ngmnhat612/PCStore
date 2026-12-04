"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatPrice } from "@/lib/utils";

type OrderSummary = {
  name: string;
  email: string;
  total: number;
  earnedPoints: number;
};

export function CheckoutSuccessClient({ orderId }: { orderId: string }) {
  const [order, setOrder] = useState<OrderSummary | null>(null);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem("pcstore-last-order");
      if (saved) {
        const parsed = JSON.parse(saved) as OrderSummary;
        setOrder(parsed);
        // Clear after reading so a page refresh doesn't re-show stale data
        sessionStorage.removeItem("pcstore-last-order");
      }
    } catch {
      // sessionStorage may be unavailable or contain invalid JSON — ignore
    }
  }, []);

  return (
    <div className="page-shell py-14">
      <Card className="mx-auto max-w-2xl p-8 text-center sm:p-12">
        <p className="inline-flex rounded-full bg-success-soft px-3 py-1 text-xs font-semibold text-green-700">
          Đơn hàng đã được ghi nhận
        </p>
        <h1 className="mt-5 text-3xl font-bold tracking-tight text-secondary sm:text-4xl">
          Đặt hàng thành công
        </h1>
        <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-text-secondary">
          Cảm ơn bạn đã mua sắm tại PCStore. Chúng tôi sẽ xử lý đơn hàng của
          bạn trong thời gian sớm nhất.
        </p>

        <dl className="my-8 divide-y divide-border rounded-xl bg-surface-muted px-5 text-left text-sm">
          <div className="flex items-center justify-between gap-3 py-3.5">
            <dt className="text-text-muted">Mã đơn hàng</dt>
            <dd className="font-semibold text-primary">{orderId}</dd>
          </div>
          {order && (
            <>
              <div className="flex items-center justify-between gap-3 py-3.5">
                <dt className="text-text-muted">Người nhận</dt>
                <dd className="font-semibold">{order.name}</dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-3.5">
                <dt className="text-text-muted">Email xác nhận</dt>
                <dd className="font-semibold">{order.email}</dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-3.5">
                <dt className="text-text-muted">Tổng thanh toán</dt>
                <dd className="price text-lg text-primary">
                  {formatPrice(order.total)}
                </dd>
              </div>
              {order.earnedPoints > 0 && (
                <div className="flex items-center justify-between gap-3 py-3.5">
                  <dt className="text-text-muted">Điểm tích lũy được cộng</dt>
                  <dd className="font-semibold text-success">
                    +{order.earnedPoints.toLocaleString("vi-VN")} điểm
                  </dd>
                </div>
              )}
            </>
          )}
        </dl>

        <p className="rounded-lg bg-primary-soft p-3.5 text-left text-xs leading-5 text-blue-900">
          Email xác nhận sẽ được gửi đến địa chỉ bạn đã cung cấp.
          Phương thức thanh toán: <strong>Thanh toán khi nhận hàng (COD)</strong>.
        </p>

        <div className="mt-8 flex flex-col justify-center gap-2 sm:flex-row">
          <Button asChild size="lg">
            <Link href="/products">Tiếp tục mua sắm</Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link href="/account/orders">Xem đơn hàng</Link>
          </Button>
        </div>
      </Card>
    </div>
  );
}
