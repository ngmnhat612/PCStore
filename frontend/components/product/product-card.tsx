"use client";

import Link from "next/link";
import type { Product } from "@/lib/types";
import { formatPrice } from "@/lib/utils";
import { useApp } from "@/components/providers";
import { Badge } from "@/components/ui/badge";
import { SafeImage } from "@/components/ui/safe-image";

export function ProductCard({ product }: { product: Product }) {
  const { addItem } = useApp();
  const variant = product.variants[0];
  const inStock = variant.stock > 0;
  const discount = product.originalPrice && product.originalPrice > variant.price ? Math.round((1 - variant.price / product.originalPrice) * 100) : 0;
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-card border border-border bg-white transition duration-200 hover:border-slate-300 hover:shadow-lift">
      <Link href={`/products/${product.slug}`} className="relative block aspect-[4/3] overflow-hidden bg-surface-muted" aria-label={product.name}>
        <SafeImage src={product.image} alt={product.name} sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw" className="p-6 transition duration-500 group-hover:scale-[1.04]"/>
        <div className="absolute left-3 top-3 flex gap-1.5">{product.badge && <Badge className="bg-white text-secondary shadow-sm">{product.badge}</Badge>}{discount > 0 && <Badge variant="danger">-{discount}%</Badge>}</div>
      </Link>
      <div className="flex flex-1 flex-col p-4">
        <p className="text-[11px] font-medium uppercase tracking-wider text-text-muted">{product.brand} · {product.categoryLabel}</p>
        <Link href={`/products/${product.slug}`} className="mt-1.5 line-clamp-2 min-h-10 text-sm font-semibold leading-5 text-secondary transition hover:text-primary">{product.name}</Link>
        <p className="mt-1.5 line-clamp-2 text-xs leading-5 text-text-secondary">{product.shortDescription}</p>
        <p className="mt-2 text-xs text-text-muted"><span className="font-semibold text-secondary">{product.rating.toFixed(1)}</span>/5 · {product.reviewCount} đánh giá</p>
        <div className="mt-3 flex flex-wrap items-baseline gap-x-2">
          <p className="price text-lg text-primary">{formatPrice(variant.price)}</p>
          {product.originalPrice && <p className="text-xs text-text-muted line-through">{formatPrice(product.originalPrice)}</p>}
        </div>
        <p className={`mt-1 text-xs font-medium ${inStock ? "text-success" : "text-danger"}`}>{inStock ? "Còn hàng" : "Hết hàng"}</p>
        <div className="mt-auto pt-4">
          <button onClick={() => addItem(product.id, variant.id)} disabled={!inStock} className="h-10 w-full rounded-control bg-secondary text-[13px] font-semibold text-white transition hover:bg-primary active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500">Thêm vào giỏ</button>
        </div>
      </div>
    </article>
  );
}
