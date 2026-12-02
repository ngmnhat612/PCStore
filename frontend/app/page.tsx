import Link from "next/link";
import { products, categories } from "@/lib/products";
import { formatPrice } from "@/lib/utils";
import { ProductGrid } from "@/components/product/product-grid";
import { SafeImage } from "@/components/ui/safe-image";
import { Button } from "@/components/ui/button";

function SectionHeader({ eyebrow, title, description, href, linkLabel = "Xem tất cả" }: { eyebrow: string; title: string; description?: string; href?: string; linkLabel?: string }) {
  return <div className="mb-8 flex items-end justify-between gap-4"><div><p className="eyebrow">{eyebrow}</p><h2 className="mt-2 text-2xl font-bold tracking-tight text-secondary sm:text-3xl">{title}</h2>{description && <p className="mt-2 max-w-xl text-sm leading-6 text-text-secondary">{description}</p>}</div>{href && <Link href={href} className="shrink-0 text-sm font-semibold text-primary underline-offset-4 hover:underline">{linkLabel}</Link>}</div>;
}

const featuredCategories = ["laptop", "monitor", "ssd"];

export default function HomePage() {
  const newProducts = products.filter((product) => product.isNew).slice(0, 4);
  const bestSellers = products.filter((product) => product.isBestSeller).slice(0, 4);
  const featured = bestSellers[0] || products[0];
  return <>
    <section className="page-shell pt-6 md:pt-8">
      <div className="relative overflow-hidden rounded-3xl border border-border bg-white">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_80%_at_85%_0%,rgba(37,99,235,0.12),transparent),radial-gradient(40%_60%_at_0%_100%,rgba(12,133,153,0.08),transparent)]" aria-hidden="true"/>
        <div className="relative grid items-center gap-10 px-6 py-12 sm:px-10 md:grid-cols-[1.1fr_.9fr] md:px-14 md:py-20">
          <div>
            <p className="inline-flex rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-primary">PCStore Technology</p>
            <h1 className="mt-5 max-w-xl text-4xl font-extrabold leading-[1.1] tracking-tight text-secondary sm:text-5xl md:text-[56px]">Nâng cấp trải nghiệm <span className="text-primary">công nghệ</span> của bạn.</h1>
            <p className="mt-5 max-w-lg text-base leading-7 text-text-secondary">Laptop, PC và linh kiện máy tính được tuyển chọn cho học tập, làm việc, gaming và sáng tạo.</p>
            <div className="mt-8 flex flex-wrap gap-3"><Button asChild size="lg"><Link href="/products">Khám phá sản phẩm</Link></Button><Button asChild variant="outline" size="lg"><Link href="/products?sort=price-desc">Sản phẩm nổi bật</Link></Button></div>
            <dl className="mt-10 grid max-w-md grid-cols-3 gap-6 border-t border-border pt-6">
              <div><dt className="text-xs text-text-muted">Danh mục</dt><dd className="mt-1 text-2xl font-bold tracking-tight text-secondary">{categories.length}</dd></div>
              <div><dt className="text-xs text-text-muted">Sản phẩm</dt><dd className="mt-1 text-2xl font-bold tracking-tight text-secondary">{products.length}</dd></div>
              <div><dt className="text-xs text-text-muted">Hỗ trợ</dt><dd className="mt-1 text-2xl font-bold tracking-tight text-secondary">8–21h</dd></div>
            </dl>
          </div>
          <Link href={`/products/${featured.slug}`} className="group block rounded-2xl border border-border bg-white/80 p-4 shadow-lift backdrop-blur transition hover:border-slate-300">
            <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-surface-muted"><SafeImage src={featured.image} alt={featured.name} priority sizes="(max-width: 768px) 100vw, 40vw" className="p-8 transition duration-500 group-hover:scale-[1.04]"/></div>
            <div className="flex items-end justify-between gap-4 px-1 pb-1 pt-4"><div className="min-w-0"><p className="text-[11px] font-medium uppercase tracking-wider text-text-muted">Nổi bật · {featured.brand}</p><p className="mt-1 truncate font-semibold text-secondary">{featured.name}</p></div><p className="price shrink-0 text-lg text-primary">{formatPrice(featured.price)}</p></div>
          </Link>
        </div>
      </div>
    </section>

    <section className="page-shell py-10"><div className="grid gap-px overflow-hidden rounded-card border border-border bg-border sm:grid-cols-3">{[["01", "Giao hàng thuận tiện", "Thông tin vận chuyển rõ ràng khi thanh toán."], ["02", "Thông tin minh bạch", "Giá và cấu hình hiển thị đầy đủ, dễ so sánh."], ["03", "Hỗ trợ khách hàng", "Đồng hành cùng bạn chọn cấu hình phù hợp."]].map(([n, t, d]) => <div key={n} className="bg-white p-5"><p className="text-xs font-semibold tabular-nums text-primary">{n}</p><p className="mt-2 text-sm font-semibold text-secondary">{t}</p><p className="mt-1 text-xs leading-5 text-text-muted">{d}</p></div>)}</div></section>

    <section className="page-shell section-space pt-6">
      <SectionHeader eyebrow="Danh mục sản phẩm" title="Khám phá theo nhu cầu" description="Tìm nhanh linh kiện và thiết bị phù hợp với cấu hình của bạn." href="/products" linkLabel="Tất cả sản phẩm"/>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">{categories.map((category) => <Link key={category.slug} href={`/categories/${category.slug}`} className="group flex min-h-32 flex-col justify-between rounded-card border border-border bg-white p-4 transition hover:border-primary/40 hover:bg-primary-soft"><p className="text-xs tabular-nums text-text-muted">{products.filter((product) => product.category === category.slug).length} sản phẩm</p><div><p className="text-[15px] font-semibold text-secondary transition group-hover:text-primary">{category.name}</p><p className="mt-1 line-clamp-2 text-xs leading-5 text-text-muted">{category.description}</p></div></Link>)}</div>
    </section>

    <section className="page-shell section-space border-t border-border"><SectionHeader eyebrow="New Products" title="Sản phẩm mới" description="Những lựa chọn công nghệ mới được cập nhật." href="/products"/><ProductGrid items={newProducts}/></section>

    <section className="page-shell section-space border-t border-border"><SectionHeader eyebrow="Best Sellers" title="Sản phẩm bán chạy" description="Các sản phẩm được khách hàng quan tâm nhiều nhất." href="/products"/><ProductGrid items={bestSellers}/></section>

    {featuredCategories.map((slug) => { const category = categories.find((item) => item.slug === slug); if (!category) return null; return <section key={slug} className="page-shell section-space border-t border-border"><SectionHeader eyebrow="Danh mục" title={category.name} description={category.description} href={`/categories/${slug}`} linkLabel="Xem danh mục"/><ProductGrid items={products.filter((product) => product.category === slug).slice(0, 4)}/></section>; })}
  </>;
}
