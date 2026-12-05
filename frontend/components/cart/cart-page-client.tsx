"use client";

import { useState } from "react";
import Link from "next/link";
import { useApp } from "@/components/providers";
import { formatPrice } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SafeImage } from "@/components/ui/safe-image";

// ---------------------------------------------------------------------------
// Skeleton
// ---------------------------------------------------------------------------

function CartItemSkeleton() {
  return (
    <Card className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center animate-pulse">
      <div className="relative aspect-[4/3] w-full shrink-0 h-44 rounded-lg bg-surface-muted sm:h-24 sm:w-32" />
      <div className="min-w-0 flex-1 space-y-2">
        <div className="h-4 w-3/4 rounded bg-surface-muted" />
        <div className="h-3 w-1/3 rounded bg-surface-muted" />
        <div className="h-4 w-1/4 rounded bg-surface-muted" />
      </div>
      <div className="flex flex-col items-end gap-3">
        <div className="h-10 w-28 rounded-lg bg-surface-muted" />
        <div className="h-4 w-20 rounded bg-surface-muted" />
      </div>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

export function CartPageClient() {
  const { cart, subtotal, cartCount, updateQuantity, removeItem, clearCart, cartLoading } = useApp();

  // Track variantId đang xử lý để tránh spam click
  const [busyVariants, setBusyVariants] = useState<Set<string>>(new Set());
  const [clearing, setClearing] = useState(false);

  // Phân tách sản phẩm còn bán và hết hàng/ngừng bán
  const availableItems = cart.filter((i) => i.stock > 0);
  const unavailableItems = cart.filter((i) => i.stock <= 0);

  // Tính toán chỉ từ sản phẩm còn bán
  const shipping = subtotal >= 10_000_000 || subtotal === 0 ? 0 : 30_000;
  const tax = Math.round(subtotal * 0.1);
  const total = subtotal + shipping + tax;

  function setBusy(variantId: string, busy: boolean) {
    setBusyVariants((prev) => {
      const next = new Set(prev);
      if (busy) next.add(variantId);
      else next.delete(variantId);
      return next;
    });
  }

  async function handleUpdateQuantity(productId: string, variantId: string, quantity: number) {
    if (busyVariants.has(variantId)) return;
    setBusy(variantId, true);
    try {
      await updateQuantity(productId, variantId, quantity);
    } finally {
      setBusy(variantId, false);
    }
  }

  async function handleRemoveItem(productId: string, variantId: string) {
    if (busyVariants.has(variantId)) return;
    setBusy(variantId, true);
    try {
      await removeItem(productId, variantId);
    } finally {
      setBusy(variantId, false);
    }
  }

  async function handleClearCart() {
    if (clearing) return;
    setClearing(true);
    try {
      await clearCart();
    } finally {
      setClearing(false);
    }
  }

  // ---------------------------------------------------------------------------
  // Loading state
  // ---------------------------------------------------------------------------
  if (cartLoading) {
    return (
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-3">
          <CartItemSkeleton />
          <CartItemSkeleton />
          <CartItemSkeleton />
        </div>
        <Card className="h-fit animate-pulse p-6">
          <div className="h-5 w-32 rounded bg-surface-muted" />
          <div className="mt-5 space-y-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex justify-between">
                <div className="h-4 w-24 rounded bg-surface-muted" />
                <div className="h-4 w-20 rounded bg-surface-muted" />
              </div>
            ))}
          </div>
          <div className="mt-6 h-12 rounded-lg bg-surface-muted" />
        </Card>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // Empty state
  // ---------------------------------------------------------------------------
  if (!cart.length) {
    return (
      <Card className="px-6 py-20 text-center">
        <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-surface-muted text-4xl">
          🛒
        </div>
        <h2 className="text-2xl font-bold tracking-tight text-secondary">Giỏ hàng đang trống</h2>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-text-secondary">
          Hãy khám phá sản phẩm và thêm những món bạn quan tâm vào giỏ hàng.
        </p>
        <Button asChild size="lg" className="mt-7">
          <Link href="/products">Tiếp tục mua sắm</Link>
        </Button>
      </Card>
    );
  }

  // ---------------------------------------------------------------------------
  // Cart with items
  // ---------------------------------------------------------------------------
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">

      {/* ── Danh sách sản phẩm ── */}
      <div className="space-y-6">

        {/* Header hàng sản phẩm + nút xóa tất cả */}
        <div className="flex items-center justify-between">
          <p className="text-sm text-text-secondary">
            {cartCount} sản phẩm trong giỏ
          </p>
          <button
            onClick={handleClearCart}
            disabled={clearing}
            className="text-xs font-medium text-text-muted transition hover:text-danger disabled:opacity-40"
          >
            {clearing ? "Đang xóa…" : "Xóa tất cả"}
          </button>
        </div>

        {/* Sản phẩm còn bán */}
        <div className="space-y-3">
          {availableItems.map((item) => {
            const busy = busyVariants.has(item.variantId);
            return (
              <Card
                key={`${item.productId}-${item.variantId}`}
                className={`flex flex-col gap-4 p-4 sm:flex-row sm:items-center transition-opacity ${busy ? "opacity-60 pointer-events-none" : ""}`}
              >
                {/* Ảnh */}
                <Link
                  href={item.slug ? `/products/${item.slug}` : "#"}
                  className="relative aspect-[4/3] w-full shrink-0 h-44 overflow-hidden rounded-lg bg-surface-muted sm:h-24 sm:w-32"
                  aria-label={item.name}
                >
                  <SafeImage src={item.image} alt={item.name} className="p-3" sizes="128px" />
                </Link>

                {/* Thông tin */}
                <div className="min-w-0 flex-1">
                  <Link
                    href={item.slug ? `/products/${item.slug}` : "#"}
                    className="line-clamp-2 font-semibold text-secondary transition hover:text-primary"
                  >
                    {item.name}
                  </Link>
                  <p className="mt-1 text-xs text-text-muted">
                    {item.brand}
                    {item.variantLabel ? ` · ${item.variantLabel}` : ""}
                  </p>
                  <p className="price mt-2 text-primary">{formatPrice(item.price)}</p>
                  <p className="mt-1 text-xs text-text-muted">
                    Còn {item.stock} trong kho
                  </p>
                </div>

                {/* Số lượng + xóa */}
                <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                  <div className="flex h-10 items-center rounded-lg border border-border">
                    <button
                      onClick={() => handleUpdateQuantity(item.productId, item.variantId, item.quantity - 1)}
                      disabled={busy}
                      className="h-10 w-10 text-lg transition hover:bg-surface-muted disabled:opacity-40"
                      aria-label="Giảm số lượng"
                    >
                      −
                    </button>
                    <span className="w-8 text-center text-sm font-semibold tabular-nums">
                      {item.quantity}
                    </span>
                    <button
                      onClick={() => handleUpdateQuantity(item.productId, item.variantId, item.quantity + 1)}
                      disabled={busy || item.quantity >= item.stock}
                      className="h-10 w-10 text-lg transition hover:bg-surface-muted disabled:opacity-40"
                      aria-label="Tăng số lượng"
                    >
                      +
                    </button>
                  </div>

                  <div className="flex items-center gap-4">
                    <span className="price text-sm font-semibold text-secondary">
                      {formatPrice(item.price * item.quantity)}
                    </span>
                    <button
                      onClick={() => handleRemoveItem(item.productId, item.variantId)}
                      disabled={busy}
                      className="text-xs font-medium text-text-muted transition hover:text-danger disabled:opacity-40"
                      aria-label={`Xóa ${item.name}`}
                    >
                      Xóa
                    </button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>

        {/* Sản phẩm hết hàng / ngừng bán */}
        {unavailableItems.length > 0 && (
          <div className="space-y-3">
            <p className="text-sm font-medium text-text-muted">
              Sản phẩm không còn bán ({unavailableItems.length})
            </p>
            {unavailableItems.map((item) => {
              const busy = busyVariants.has(item.variantId);
              return (
                <Card
                  key={`${item.productId}-${item.variantId}`}
                  className="flex flex-col gap-4 p-4 opacity-50 sm:flex-row sm:items-center"
                >
                  <div className="relative aspect-[4/3] w-full shrink-0 h-44 overflow-hidden rounded-lg bg-surface-muted sm:h-24 sm:w-32">
                    <SafeImage src={item.image} alt={item.name} className="p-3" sizes="128px" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 font-semibold text-secondary">{item.name}</p>
                    <p className="mt-1 text-xs text-text-muted">
                      {item.brand}
                      {item.variantLabel ? ` · ${item.variantLabel}` : ""}
                    </p>
                    <p className="mt-2 text-xs font-medium text-danger">Hết hàng hoặc ngừng bán</p>
                  </div>

                  <button
                    onClick={() => handleRemoveItem(item.productId, item.variantId)}
                    disabled={busy}
                    className="self-start text-xs font-medium text-text-muted transition hover:text-danger disabled:opacity-40 sm:self-auto"
                    aria-label={`Xóa ${item.name}`}
                  >
                    Xóa
                  </button>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* ── Tóm tắt đơn hàng ── */}
      <div className="lg:sticky lg:top-36 lg:self-start">
        <Card className="p-6">
          <h2 className="text-lg font-semibold tracking-tight text-secondary">Tóm tắt đơn hàng</h2>

          <div className="mt-5 space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-text-secondary">
                Tạm tính ({availableItems.reduce((s, i) => s + i.quantity, 0)} sản phẩm)
              </span>
              <span className="font-medium tabular-nums">{formatPrice(subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-secondary">Thuế VAT (10%)</span>
              <span className="font-medium tabular-nums">{formatPrice(tax)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-secondary">Phí vận chuyển</span>
              <span className="font-medium tabular-nums">
                {shipping ? formatPrice(shipping) : "Miễn phí"}
              </span>
            </div>
            {shipping === 0 && subtotal > 0 && (
              <p className="rounded-lg bg-surface-muted px-3 py-2 text-xs text-success">
                🎉 Bạn được miễn phí vận chuyển cho đơn từ 10 triệu đồng!
              </p>
            )}
            {shipping > 0 && (
              <p className="rounded-lg bg-surface-muted px-3 py-2 text-xs text-text-muted">
                Miễn phí vận chuyển cho đơn từ {formatPrice(10_000_000)}
              </p>
            )}

            <div className="border-t border-border pt-4">
              <div className="flex items-baseline justify-between">
                <span className="font-semibold text-secondary">Tổng thanh toán</span>
                <span className="price text-2xl text-primary">{formatPrice(total)}</span>
              </div>
              <p className="mt-1.5 text-[11px] leading-5 text-text-muted">
                Đã bao gồm thuế. Phí vận chuyển chính xác xác nhận khi checkout.
              </p>
            </div>
          </div>

          <Button
            asChild
            className="mt-6 w-full"
            size="lg"
            disabled={availableItems.length === 0}
          >
            <Link href="/checkout">Tiến hành thanh toán</Link>
          </Button>

          <Link
            href="/products"
            className="mt-4 block text-center text-sm font-medium text-text-secondary transition hover:text-primary"
          >
            Tiếp tục mua sắm
          </Link>
        </Card>
      </div>
    </div>
  );
}
