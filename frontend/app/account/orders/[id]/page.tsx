import type { Metadata } from "next";
import { OrderDetailClient } from "./order-detail-client";

export const metadata: Metadata = { title: "Chi tiết đơn hàng" };

export default function OrderDetailPage({
  params,
}: {
  params: { id: string };
}) {
  return <OrderDetailClient id={params.id} />;
}
