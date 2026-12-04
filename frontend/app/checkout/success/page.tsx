import type { Metadata } from "next";
import { CheckoutSuccessClient } from "@/components/checkout/checkout-success-client";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = { title: "Đặt hàng thành công" };

export default function CheckoutSuccessPage({
  searchParams,
}: {
  searchParams?: { order?: string };
}) {
  const orderId = searchParams?.order;

  if (!orderId) {
    return (
      <div className="page-shell py-14">
        <Card className="mx-auto max-w-2xl p-8 text-center sm:p-12">
          <p className="text-lg font-semibold text-secondary">Không tìm thấy thông tin đơn hàng</p>
          <p className="mt-2 text-sm text-text-secondary">
            Trang này chỉ hiển thị sau khi bạn đặt hàng thành công.
          </p>
          <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
            <Button asChild size="lg">
              <Link href="/products">Khám phá sản phẩm</Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link href="/account/orders">Lịch sử đơn hàng</Link>
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return <CheckoutSuccessClient orderId={orderId} />;
}
