import type { Metadata } from "next";
import { PageHeading } from "@/components/page-heading";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { ProductsBrowser } from "@/components/product/products-browser";

export const metadata: Metadata = { title: "Tất cả sản phẩm" };

export default function ProductsPage({ searchParams }: { searchParams?: { q?: string; sort?: string } }) {
  return <div className="page-shell py-8"><Breadcrumbs items={[{ label: "Trang chủ", href: "/" }, { label: "Sản phẩm" }]}/><PageHeading eyebrow="PCStore Catalog" title="Tất cả sản phẩm" description="Tìm kiếm, lọc và sắp xếp máy tính cùng linh kiện theo nhu cầu của bạn."/><ProductsBrowser key={`${searchParams?.q || ""}|${searchParams?.sort || ""}`} initialQuery={searchParams?.q || ""} initialSort={searchParams?.sort}/></div>;
}
