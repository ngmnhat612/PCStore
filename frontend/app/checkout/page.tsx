import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { PageHeading } from "@/components/page-heading";
import { CheckoutClient } from "@/components/checkout/checkout-client";
export const metadata: Metadata = { title: "Thanh toán" };
export default function CheckoutPage() { return <div className="page-shell py-8"><Breadcrumbs items={[{ label: "Trang chủ", href: "/" }, { label: "Giỏ hàng", href: "/cart" }, { label: "Thanh toán" }]}/><PageHeading eyebrow="Secure Checkout" title="Thanh toán đơn hàng" description="Hoàn tất thông tin giao hàng, ưu đãi và xác nhận đơn mua."/><CheckoutClient/></div>; }
