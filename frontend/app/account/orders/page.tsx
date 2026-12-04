import type { Metadata } from "next";
import { OrdersListClient } from "./orders-list-client";

export const metadata: Metadata = { title: "Lịch sử đơn hàng" };

export default function OrdersPage() {
  return (
    <div>
      <div className="mb-5">
        <h2 className="font-semibold text-secondary">Lịch sử mua hàng</h2>
        <p className="text-xs text-text-muted">
          Theo dõi các đơn hàng đã đặt trong tài khoản.
        </p>
      </div>
      <OrdersListClient />
    </div>
  );
}
