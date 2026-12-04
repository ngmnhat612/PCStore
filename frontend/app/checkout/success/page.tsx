import type { Metadata } from "next";
import { CheckoutSuccessClient } from "@/components/checkout/checkout-success-client";
export const metadata: Metadata = { title: "Đặt hàng thành công" };
export default function CheckoutSuccessPage({ searchParams }: { searchParams?: { order?: string } }) {
  return <CheckoutSuccessClient orderId={searchParams?.order || "PC-DEMO"}/>;
}
