"use client";

import Link from "next/link";
import { useApp } from "@/components/providers";
import { formatPrice } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SafeImage } from "@/components/ui/safe-image";

export function CartPageClient() {
  const { cart, subtotal, updateQuantity, removeItem } = useApp();
  const shipping = subtotal >= 10000000 || subtotal === 0 ? 0 : 30000;
  const tax = Math.round(subtotal * 0.1);
  const total = subtotal + shipping + tax;
  if (!cart.length) return <Card className="px-6 py-20 text-center"><h2 className="text-2xl font-bold tracking-tight text-secondary">Giỏ hàng đang trống</h2><p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-text-secondary">Hãy khám phá sản phẩm và thêm những món bạn quan tâm vào giỏ hàng.</p><Button asChild size="lg" className="mt-7"><Link href="/products">Tiếp tục mua sắm</Link></Button></Card>;
  return <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
    <div className="space-y-3">{cart.map((item) => <Card key={`${item.productId}-${item.variantId}`} className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
      <Link href={`/products/${item.slug}`} className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-lg bg-surface-muted sm:h-24 sm:w-32" aria-label={item.name}><SafeImage src={item.image} alt={item.name} className="p-3" sizes="128px"/></Link>
      <div className="min-w-0 flex-1"><Link href={`/products/${item.slug}`} className="line-clamp-2 font-semibold text-secondary transition hover:text-primary">{item.name}</Link><p className="mt-1 text-xs text-text-muted">{item.brand} · {item.variantLabel}</p><p className="price mt-2 text-primary">{formatPrice(item.price)}</p><p className="mt-1 text-xs text-text-muted">Còn tối đa {item.stock} sản phẩm theo biến thể</p></div>
      <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
        <div className="flex h-10 items-center rounded-lg border border-border"><button onClick={() => updateQuantity(item.productId, item.variantId, item.quantity - 1)} className="h-10 w-10 text-lg transition hover:bg-surface-muted" aria-label="Giảm số lượng">−</button><span className="w-8 text-center text-sm font-semibold tabular-nums">{item.quantity}</span><button onClick={() => updateQuantity(item.productId, item.variantId, item.quantity + 1)} disabled={item.quantity >= item.stock} className="h-10 w-10 text-lg transition hover:bg-surface-muted disabled:opacity-40" aria-label="Tăng số lượng">+</button></div>
        <div className="flex items-center gap-4"><span className="price text-sm text-secondary">{formatPrice(item.price * item.quantity)}</span><button onClick={() => removeItem(item.productId, item.variantId)} className="text-xs font-medium text-text-muted transition hover:text-danger" aria-label={`Xóa ${item.name}`}>Xóa</button></div>
      </div>
    </Card>)}</div>
    <Card className="h-fit p-6 lg:sticky lg:top-36"><h2 className="text-lg font-semibold tracking-tight text-secondary">Tóm tắt đơn hàng</h2><div className="mt-5 space-y-3 text-sm"><div className="flex justify-between"><span className="text-text-secondary">Tạm tính</span><span className="font-medium tabular-nums">{formatPrice(subtotal)}</span></div><div className="flex justify-between"><span className="text-text-secondary">Thuế tạm tính (10%)</span><span className="font-medium tabular-nums">{formatPrice(tax)}</span></div><div className="flex justify-between"><span className="text-text-secondary">Phí vận chuyển</span><span className="font-medium tabular-nums">{shipping ? formatPrice(shipping) : "Miễn phí"}</span></div><div className="border-t border-border pt-4"><div className="flex items-baseline justify-between"><span className="font-semibold text-secondary">Tổng thanh toán</span><span className="price text-2xl text-primary">{formatPrice(total)}</span></div><p className="mt-2 text-[11px] leading-5 text-text-muted">Thuế và vận chuyển đang là giá trị minh họa, sẽ được thay bằng chính sách backend.</p></div></div><Button asChild className="mt-6 w-full" size="lg"><Link href="/checkout">Tiến hành thanh toán</Link></Button><Link href="/products" className="mt-4 block text-center text-sm font-medium text-text-secondary transition hover:text-primary">Tiếp tục mua sắm</Link></Card>
  </div>;
}
