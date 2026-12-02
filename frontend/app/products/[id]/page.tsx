import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { ProductDetailClient } from "@/components/product/product-detail-client";
import { getProductBySlug } from "@/lib/products";

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const product = getProductBySlug(params.id);
  return { title: product?.name || "Sản phẩm" };
}

export default function ProductDetailPage({ params }: { params: { id: string } }) {
  const product = getProductBySlug(params.id);
  if (!product) notFound();
  return <div className="page-shell py-8"><Breadcrumbs items={[{ label: "Trang chủ", href: "/" }, { label: "Sản phẩm", href: "/products" }, { label: product.categoryLabel, href: `/categories/${product.category}` }, { label: product.name }]}/><ProductDetailClient product={product}/></div>;
}
