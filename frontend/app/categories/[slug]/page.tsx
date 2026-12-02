import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { PageHeading } from "@/components/page-heading";
import { ProductsBrowser } from "@/components/product/products-browser";
import { categories } from "@/lib/products";

export default function CategoryPage({ params }: { params: { slug: string } }) {
  const category = categories.find((item) => item.slug === params.slug);
  if (!category) notFound();
  return <div className="page-shell py-8"><Breadcrumbs items={[{ label: "Trang chủ", href: "/" }, { label: "Danh mục", href: "/products" }, { label: category.name }]}/><PageHeading eyebrow="Danh mục sản phẩm" title={category.name} description={category.description}/><ProductsBrowser initialCategory={category.slug}/></div>;
}
