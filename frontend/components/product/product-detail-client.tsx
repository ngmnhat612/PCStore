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
import { ProductReviews } from "@/components/product/product-reviews";

export function ProductDetailClient({ product }: { product: Product }) {
  const { addItem, toast } = useApp();

  // --- Variant selection ---
  const defaultVariantId = product.variants[0]?.id ?? "";
  const [variantId, setVariantId] = useState(defaultVariantId);
  const [quantity, setQuantity] = useState(1);
  const [imageIndex, setImageIndex] = useState(0);
  const [isAdding, setIsAdding] = useState(false);

  const selectedVariant = useMemo(
    () => product.variants.find((v) => v.id === variantId) ?? product.variants[0],
    [product.variants, variantId]
  );

  // --- Images: shared + variant-specific ---
  const displayImages = useMemo(() => {
    if (product.variantImages && variantId && product.variantImages[variantId]?.length) {
      // Merge: variant-specific images first, then shared images as fallback
      const variantSpecific = product.variantImages[variantId];
      const shared = product.images;
      const merged = [...variantSpecific, ...shared.filter((img) => !variantSpecific.includes(img))];
      return merged.length > 0 ? merged : product.images;
    }
    return product.images;
  }, [product.images, product.variantImages, variantId]);

  // Reset image index when variant changes
  function selectVariant(id: string) {
    setVariantId(id);
    setQuantity(1);
    setImageIndex(0);
  }

  // --- Stock & price ---
  const currentPrice = selectedVariant?.price ?? product.price;
  const currentOriginalPrice = selectedVariant?.originalPrice ?? product.originalPrice;
  const currentStock = selectedVariant?.stock ?? 0;
  const canAdd = currentStock > 0 && Boolean(selectedVariant);
  const discount =
    currentOriginalPrice && currentOriginalPrice > currentPrice
      ? Math.round((1 - currentPrice / currentOriginalPrice) * 100)
      : 0;

  // --- Add to cart ---
  async function handleAddToCart() {
    if (!canAdd || !selectedVariant) return;
    setIsAdding(true);
    try {
      await addItem(product.id, selectedVariant.id, quantity);
    } catch {
      // toast already called inside addItem
    } finally {
      setIsAdding(false);
    }
  }

  // --- Specs: only fields with real data ---
  const visibleSpecs = product.specs.filter(
    (s) => s.value && s.value.trim() !== "" && s.value !== "undefined" && s.value !== "null"
  );

  // --- Description: real lines from backend ---
  const descriptionLines = product.description.filter(Boolean);

  if (!selectedVariant) {
    return (
      <div className="rounded-2xl border border-border bg-surface-muted p-10 text-center">
        <p className="text-text-secondary">Sản phẩm này chưa có phiên bản để mua.</p>
      </div>
    );
  }

  return (
    <div>
      {/* ── Top section: Images + Info ── */}
      <div className="grid gap-10 lg:grid-cols-[1.05fr_.95fr]">
        {/* Images */}
        <div className="lg:sticky lg:top-36 lg:self-start">
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-border bg-surface-muted">
            <SafeImage
              src={displayImages[imageIndex]}
              alt={`${product.name} – hình ${imageIndex + 1}`}
              priority
              className="p-10"
              sizes="(max-width: 1024px) 100vw, 55vw"
            />
          </div>

          {displayImages.length > 1 && (
            <div className="mt-3 grid grid-cols-3 gap-3">
              {displayImages.map((img, index) => (
                <button
                  key={`${img}-${index}`}
                  onClick={() => setImageIndex(index)}
                  aria-pressed={index === imageIndex}
                  aria-label={`Chọn ảnh ${index + 1}`}
                  className={`relative aspect-[4/3] overflow-hidden rounded-xl bg-surface-muted transition ${
                    index === imageIndex
                      ? "ring-2 ring-primary ring-offset-2"
                      : "opacity-70 hover:opacity-100"
                  }`}
                >
                  <SafeImage
                    src={img}
                    alt={`${product.name} thumbnail ${index + 1}`}
                    className="p-3"
                    sizes="160px"
                  />
                </button>
              ))}
            </div>
          )}

          {displayImages.length === 0 && (
            <p className="mt-3 text-center text-xs text-text-muted">Chưa có hình ảnh sản phẩm.</p>
          )}
        </div>

        {/* Info */}
        <div>
          {/* Category / badge / brand */}
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <Badge>{product.categoryLabel}</Badge>
            {product.badge && <Badge variant="success">{product.badge}</Badge>}
            <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">
              {product.brand}
            </span>
          </div>

          <h1 className="text-3xl font-bold leading-tight tracking-tight text-secondary sm:text-4xl">
            {product.name}
          </h1>

          <p className="mt-3 text-sm text-text-muted">
            <span className="font-semibold text-secondary">{product.rating.toFixed(1)}</span>/5 ·{" "}
            {product.reviewCount} đánh giá · Mã{" "}
            <span className="font-mono">{product.id.slice(-8).toUpperCase()}</span>
          </p>

          {/* Tags */}
          {product.tags && product.tags.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {product.tags.map((tag) => (
                <Link
                  key={tag}
                  href={`/products?q=${encodeURIComponent(tag)}`}
                  className="rounded-full bg-surface-muted px-3 py-1 text-xs font-medium text-text-secondary transition hover:bg-primary-soft hover:text-primary"
                >
                  #{tag}
                </Link>
              ))}
            </div>
          )}

          {/* Price + short description */}
          <div className="mt-6 border-y border-border py-6">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <p className="price text-4xl text-primary">{formatPrice(currentPrice)}</p>
              {currentOriginalPrice && currentOriginalPrice > currentPrice && (
                <p className="text-sm text-text-muted line-through">
                  {formatPrice(currentOriginalPrice)}
                </p>
              )}
              {discount > 0 && <Badge variant="danger">-{discount}%</Badge>}
            </div>

            {/* Stock status */}
            <p className={`mt-2 text-sm font-medium ${currentStock > 0 ? "text-success" : "text-danger"}`}>
              {currentStock <= 0
                ? "Tạm hết hàng"
                : currentStock <= 5
                ? `Sắp hết · còn ${currentStock} sản phẩm`
                : `Còn hàng (${currentStock} sản phẩm)`}
            </p>

            {product.shortDescription && (
              <p className="mt-3 text-sm leading-6 text-text-secondary">{product.shortDescription}</p>
            )}
          </div>

          {/* Variant selector */}
          <div className="mt-6 space-y-6">
            {product.variants.length > 1 && (
              <div>
                <p className="field-label">Chọn phiên bản</p>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {product.variants.map((variant) => {
                    const selected = variantId === variant.id;
                    const outOfStock = variant.stock <= 0;
                    return (
                      <button
                        key={variant.id}
                        onClick={() => selectVariant(variant.id)}
                        aria-pressed={selected}
                        disabled={false} /* still selectable but shows "hết hàng" */
                        className={`rounded-xl border p-4 text-left transition ${
                          selected
                            ? "border-primary bg-primary-soft ring-1 ring-primary"
                            : "border-border bg-white hover:border-slate-300"
                        } ${outOfStock ? "opacity-60" : ""}`}
                      >
                        <span className="block text-sm font-semibold text-secondary">
                          {variant.label}
                        </span>
                        <span className="price mt-1 block text-sm text-primary">
                          {formatPrice(variant.price)}
                        </span>
                        <span
                          className={`mt-1.5 block text-xs font-medium ${
                            outOfStock ? "text-danger" : "text-success"
                          }`}
                        >
                          {outOfStock
                            ? "Hết hàng"
                            : variant.stock <= 5
                            ? `Sắp hết · còn ${variant.stock}`
                            : `Còn ${variant.stock}`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Quantity */}
            <div className="flex items-center justify-between">
              <p className="field-label !mb-0">Số lượng</p>
              <div className="flex h-11 items-center rounded-lg border border-border bg-white">
                <button
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="h-11 w-11 text-lg text-secondary transition hover:bg-surface-muted"
                  aria-label="Giảm số lượng"
                  disabled={quantity <= 1}
                >
                  −
                </button>
                <span className="w-10 text-center text-sm font-semibold tabular-nums">
                  {quantity}
                </span>
                <button
                  onClick={() => setQuantity((q) => Math.min(currentStock || 1, q + 1))}
                  className="h-11 w-11 text-lg text-secondary transition hover:bg-surface-muted"
                  aria-label="Tăng số lượng"
                  disabled={quantity >= currentStock}
                >
                  +
                </button>
              </div>
            </div>

            {/* Add to cart */}
            <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
              <Button
                size="lg"
                disabled={!canAdd || isAdding}
                onClick={handleAddToCart}
              >
                {isAdding ? "Đang thêm…" : canAdd ? "Thêm vào giỏ hàng" : "Tạm hết hàng"}
              </Button>
              <Button
                size="lg"
                variant="outline"
                onClick={() =>
                  toast("Đã lưu sản phẩm", "Tính năng yêu thích sẽ được kết nối với tài khoản.", "info")
                }
              >
                Yêu thích
              </Button>
            </div>
          </div>

          <ul className="mt-8 space-y-2 rounded-xl bg-surface-muted p-4 text-xs leading-5 text-text-secondary">
            <li>Thông tin giao hàng được xác nhận tại bước thanh toán.</li>
            <li>Chính sách bảo hành theo thông tin của sản phẩm.</li>
          </ul>
        </div>
      </div>

      {/* ── Bottom section: Description + Specs ── */}
      <div className="mt-16 grid gap-10 lg:grid-cols-[1.1fr_.9fr]">
        <section>
          <h2 className="mb-5 text-2xl font-bold tracking-tight text-secondary">Mô tả & Thông số</h2>
          <Card className="p-6">
            {/* Description lines */}
            {descriptionLines.length > 0 && (
              <div className="space-y-3 text-sm leading-7 text-text-secondary">
                {descriptionLines.map((line, i) => (
                  <p key={i}>{line}</p>
                ))}
              </div>
            )}

            {/* Specs table */}
            {visibleSpecs.length > 0 && (
              <>
                <h3 className="mb-2 mt-8 text-sm font-semibold text-secondary">Thông số kỹ thuật</h3>
                <dl className="divide-y divide-border">
                  {visibleSpecs.map((spec) => (
                    <div
                      key={spec.label}
                      className="grid grid-cols-[100px_1fr] gap-3 py-3 text-sm sm:grid-cols-[140px_1fr]"
                    >
                      <dt className="text-text-muted">{spec.label}</dt>
                      <dd className="font-medium text-secondary">{spec.value}</dd>
                    </div>
                  ))}
                </dl>
              </>
            )}

            {descriptionLines.length === 0 && visibleSpecs.length === 0 && (
              <p className="text-sm text-text-muted">Chưa có thông tin mô tả chi tiết.</p>
            )}
          </Card>
        </section>

        {/* Reviews — checklist 2.5.1: API thật, không dùng state cục bộ */}
        <ProductReviews
          productId={product.id}
          initialRating={product.rating}
          initialReviewCount={product.reviewCount}
        />
      </div>
    </div>
  );
}
