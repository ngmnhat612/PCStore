"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { Product } from "@/lib/types";
import { formatPrice } from "@/lib/utils";
import { useApp } from "@/components/providers";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SafeImage } from "@/components/ui/safe-image";
import { Textarea } from "@/components/ui/textarea";

export function ProductDetailClient({ product }: { product: Product }) {
  const { addItem, user, toast } = useApp();
  const [variantId, setVariantId] = useState(product.variants[0].id);
  const [quantity, setQuantity] = useState(1);
  const [imageIndex, setImageIndex] = useState(0);
  const [comment, setComment] = useState("");
  const [rating, setRating] = useState(5);
  const [myRating, setMyRating] = useState<number | null>(null);
  const [comments, setComments] = useState([
    { name: "Minh Anh", date: "12/11/2026", content: "Thông tin sản phẩm rõ ràng, cấu hình phù hợp với nhu cầu của mình." },
    { name: "Hoàng Nam", date: "05/11/2026", content: "Đóng gói tốt, tư vấn cấu hình dễ hiểu." }
  ]);
  const selectedVariant = useMemo(() => product.variants.find((variant) => variant.id === variantId) || product.variants[0], [product.variants, variantId]);
  const canAdd = selectedVariant.stock > 0;
  const ratingCount = product.reviewCount + (myRating ? 1 : 0);
  const ratingAverage = (product.rating * product.reviewCount + (myRating || 0)) / ratingCount;
  const discount = product.originalPrice && product.originalPrice > selectedVariant.price ? Math.round((1 - selectedVariant.price / product.originalPrice) * 100) : 0;

  function submitRating() {
    if (!user) return;
    setMyRating(rating);
    toast("Đã gửi đánh giá", `Bạn đã đánh giá ${rating} sao cho sản phẩm này.`);
  }

  function submitComment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!comment.trim()) return;
    setComments((current) => [{ name: user?.name || "Khách hàng", date: new Date().toLocaleDateString("vi-VN"), content: comment.trim() }, ...current]);
    setComment("");
    toast("Đã gửi bình luận", "Bình luận demo được thêm vào danh sách trên giao diện.");
  }

  return <div>
    <div className="grid gap-10 lg:grid-cols-[1.05fr_.95fr]">
      <div className="lg:sticky lg:top-36 lg:self-start">
        <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-border bg-surface-muted"><SafeImage src={product.images[imageIndex]} alt={`${product.name} – hình ${imageIndex + 1}`} priority className="p-10" sizes="(max-width: 1024px) 100vw, 55vw"/></div>
        <div className="mt-3 grid grid-cols-3 gap-3">{product.images.map((image, index) => <button key={image} onClick={() => setImageIndex(index)} aria-pressed={index === imageIndex} className={`relative aspect-[4/3] overflow-hidden rounded-xl bg-surface-muted transition ${index === imageIndex ? "ring-2 ring-primary ring-offset-2" : "opacity-70 hover:opacity-100"}`} aria-label={`Chọn ảnh ${index + 1}`}><SafeImage src={image} alt={`${product.name} thumbnail ${index + 1}`} className="p-3" sizes="160px"/></button>)}</div>
      </div>

      <div>
        <div className="mb-3 flex flex-wrap items-center gap-2"><Badge>{product.categoryLabel}</Badge>{product.badge && <Badge variant="success">{product.badge}</Badge>}<span className="text-xs font-semibold uppercase tracking-wider text-text-muted">{product.brand}</span></div>
        <h1 className="text-3xl font-bold leading-tight tracking-tight text-secondary sm:text-4xl">{product.name}</h1>
        <p className="mt-3 text-sm text-text-muted"><span className="font-semibold text-secondary">{ratingAverage.toFixed(1)}</span>/5 · {ratingCount} đánh giá · Mã {product.id.toUpperCase()}</p>

        {product.tags && product.tags.length > 0 && <div className="mt-4 flex flex-wrap gap-2">{product.tags.map((tag) => <Link key={tag} href={`/products?q=${encodeURIComponent(tag)}`} className="rounded-full bg-surface-muted px-3 py-1 text-xs font-medium text-text-secondary transition hover:bg-primary-soft hover:text-primary">#{tag}</Link>)}</div>}

        <div className="mt-6 border-y border-border py-6">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1"><p className="price text-4xl text-primary">{formatPrice(selectedVariant.price)}</p>{product.originalPrice && <p className="text-sm text-text-muted line-through">{formatPrice(product.originalPrice)}</p>}{discount > 0 && <Badge variant="danger">-{discount}%</Badge>}</div>
          <p className="mt-3 text-sm leading-6 text-text-secondary">{product.shortDescription}</p>
        </div>

        <div className="mt-6 space-y-6">
          <div>
            <p className="field-label">Chọn phiên bản</p>
            <div className="grid gap-2.5 sm:grid-cols-2">{product.variants.map((variant) => { const selected = variantId === variant.id; const out = variant.stock <= 0; return <button key={variant.id} onClick={() => { setVariantId(variant.id); setQuantity(1); }} aria-pressed={selected} className={`rounded-xl border p-4 text-left transition ${selected ? "border-primary bg-primary-soft ring-1 ring-primary" : "border-border bg-white hover:border-slate-300"} ${out ? "opacity-60" : ""}`}><span className="block text-sm font-semibold text-secondary">{variant.label}</span><span className="price mt-1 block text-sm text-primary">{formatPrice(variant.price)}</span><span className={`mt-1.5 block text-xs font-medium ${out ? "text-danger" : "text-success"}`}>{out ? "Hết hàng" : variant.stock <= 5 ? `Sắp hết · còn ${variant.stock}` : `Còn ${variant.stock} sản phẩm`}</span></button>; })}</div>
          </div>
          <div className="flex items-center justify-between">
            <p className="field-label !mb-0">Số lượng</p>
            <div className="flex h-11 items-center rounded-lg border border-border bg-white"><button onClick={() => setQuantity((value) => Math.max(1, value - 1))} className="h-11 w-11 text-lg text-secondary transition hover:bg-surface-muted" aria-label="Giảm số lượng">−</button><span className="w-10 text-center text-sm font-semibold tabular-nums">{quantity}</span><button onClick={() => setQuantity((value) => Math.min(selectedVariant.stock || 1, value + 1))} className="h-11 w-11 text-lg text-secondary transition hover:bg-surface-muted" aria-label="Tăng số lượng">+</button></div>
          </div>
          <div className="grid gap-2 sm:grid-cols-[1fr_auto]"><Button size="lg" disabled={!canAdd} onClick={() => addItem(product.id, selectedVariant.id, quantity)}>{canAdd ? "Thêm vào giỏ hàng" : "Tạm hết hàng"}</Button><Button size="lg" variant="outline" onClick={() => toast("Đã lưu sản phẩm", "Tính năng yêu thích sẽ được kết nối với tài khoản sau.", "info")}>Yêu thích</Button></div>
        </div>

        <ul className="mt-8 space-y-2 rounded-xl bg-surface-muted p-4 text-xs leading-5 text-text-secondary"><li>Thông tin giao hàng được xác nhận tại bước thanh toán.</li><li>Chính sách bảo hành theo thông tin của sản phẩm.</li></ul>
      </div>
    </div>

    <div className="mt-16 grid gap-10 lg:grid-cols-[1.1fr_.9fr]">
      <section><h2 className="mb-5 text-2xl font-bold tracking-tight text-secondary">Mô tả sản phẩm</h2><Card className="p-6"><div className="space-y-3 text-sm leading-7 text-text-secondary">{product.description.map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div><h3 className="mb-2 mt-8 text-sm font-semibold text-secondary">Thông số kỹ thuật</h3><dl className="divide-y divide-border">{product.specs.map((spec) => <div key={spec.label} className="grid grid-cols-[130px_1fr] gap-3 py-3 text-sm"><dt className="text-text-muted">{spec.label}</dt><dd className="font-medium text-secondary">{spec.value}</dd></div>)}</dl></Card></section>

      <section><h2 className="mb-5 text-2xl font-bold tracking-tight text-secondary">Đánh giá & bình luận</h2><Card className="p-6">
        <div className="mb-6 flex items-end gap-3 rounded-xl bg-surface-muted p-4"><p className="price text-4xl text-secondary">{ratingAverage.toFixed(1)}<span className="text-base font-medium text-text-muted">/5</span></p><p className="pb-1 text-xs text-text-muted">Dựa trên {ratingCount} đánh giá</p></div>
        <div className="mb-6 rounded-xl border border-border p-4"><p className="field-label">Đánh giá sao</p>{user ? <div className="flex flex-wrap items-center gap-2"><div className="flex gap-1.5" role="group" aria-label="Chọn số sao">{[1, 2, 3, 4, 5].map((value) => <button type="button" key={value} onClick={() => setRating(value)} aria-pressed={rating === value} aria-label={`${value} sao`} className={`h-9 w-9 rounded-full text-sm font-semibold transition ${rating === value ? "bg-secondary text-white" : "bg-surface-muted text-text-secondary hover:bg-slate-200"}`}>{value}</button>)}</div><span className="text-xs text-text-muted">sao</span><Button type="button" size="sm" className="ml-auto" onClick={submitRating}>{myRating ? "Cập nhật đánh giá" : "Gửi đánh giá"}</Button></div> : <p className="text-sm text-text-secondary">Bạn cần <Link href="/login" className="font-semibold text-primary hover:underline">đăng nhập</Link> để đánh giá sao. Bình luận không cần đăng nhập.</p>}{myRating && <p className="mt-3 text-xs text-success">Bạn đã đánh giá {myRating} sao.</p>}</div>
        <form onSubmit={submitComment} className="space-y-3"><label htmlFor="comment" className="field-label">Viết bình luận</label><Textarea id="comment" value={comment} onChange={(event) => setComment(event.target.value)} placeholder="Chia sẻ cảm nhận của bạn về sản phẩm..." required/>
          <div className="flex justify-end"><Button type="submit" size="sm">Gửi bình luận</Button></div>
        </form>
        <div className="mt-6 space-y-4 border-t border-border pt-6"><h3 className="text-sm font-semibold text-secondary">Bình luận gần đây</h3>{comments.map((item, index) => <div key={`${item.name}-${index}`} className="border-b border-border pb-4 last:border-0"><div className="flex items-center justify-between gap-3"><p className="text-sm font-semibold text-secondary">{item.name}</p><span className="text-[11px] text-text-muted">{item.date}</span></div><p className="mt-1 text-sm leading-6 text-text-secondary">{item.content}</p></div>)}</div>
        <p className="mt-3 text-[11px] leading-5 text-text-muted">Bản demo giao diện: bình luận đang lưu tạm trong trạng thái trình duyệt. Khi tích hợp, C sẽ kết nối WebSocket để đồng bộ bình luận và đánh giá realtime.</p>
      </Card></section>
    </div>
  </div>;
}
