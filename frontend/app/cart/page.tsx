import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { PageHeading } from "@/components/page-heading";
import { CartPageClient } from "@/components/cart/cart-page-client";

export const metadata: Metadata = { title: "Giỏ hàng — PCStore" };

export default function CartPage() {
  return (
    <div className="page-shell py-8">
      <Breadcrumbs
        items={[
          { label: "Trang chủ", href: "/" },
          { label: "Giỏ hàng" },
        ]}
      />
      <PageHeading
        eyebrow="Shopping Cart"
        title="Giỏ hàng của bạn"
        description="Kiểm tra sản phẩm, biến thể và số lượng trước khi thanh toán."
      />
      <CartPageClient />
    </div>
  );
}
