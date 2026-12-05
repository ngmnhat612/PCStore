"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { useApp } from "@/components/providers";
import { apiClient, ApiError } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { SafeImage } from "@/components/ui/safe-image";
import { formatPrice } from "@/lib/utils";
import {
  SavedAddressSelector,
  type SavedAddress,
} from "./saved-address-selector";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type AddressForm = {
  fullName: string;
  email: string;
  phone: string;
  province: string;
  district: string;
  ward: string;
  addressLine: string;
  note: string;
};

type AddressErrors = Partial<Record<keyof AddressForm, string>>;

/** Response from POST /discounts/validate */
type CouponValidateResult = {
  code: string;
  discount_percent: number;
  remaining_usage: number;
  discount_amount?: number;
};

/** State of the coupon section */
type CouponState =
  | { status: "idle" }
  | { status: "validating" }
  | { status: "applied"; data: CouponValidateResult }
  | { status: "error"; message: string };

type PreviewItem = {
  product_id: string;
  variant_id: string;
  product_name: string;
  variant_name: string;
  image_path: string | null;
  quantity: number;
  unit_price: number;
  total_price: number;
};

type PreviewResult = {
  items: PreviewItem[];
  subtotal: number;
  vat_percent: number;
  vat: number;
  shipping_charge: number;
  coupon: { code: string; discount_percent: number } | null;
  discount_amount: number;
  points_used: number;
  points_discount: number;
  points_balance: number | null;
  total: number;
  points_earned: number;
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const STEP_LABELS = ["Địa chỉ giao hàng", "Ưu đãi & điểm", "Xác nhận đơn"];

function resolveImage(path: string | null | undefined): string {
  if (!path) return "/products/cpu.svg";
  if (/^https?:\/\//.test(path)) return path;
  // Ảnh nằm trong frontend/public (không phục vụ từ backend); seed lưu path không có "/" đầu.
  const base = process.env.NEXT_PUBLIC_IMAGE_BASE_URL?.replace(/\/$/, "") || "";
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}

function validatePhone(phone: string): boolean {
  return /^(0|\+84)[0-9]{8,10}$/.test(phone.trim());
}

function validateEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

/**
 * Validate address form.
 * @param strictSubdivisions – when false, ward and district are not required
 *   (used when a saved address was selected: backend only stores address_line + city).
 */
function validateAddressForm(
  form: AddressForm,
  strictSubdivisions = true
): AddressErrors {
  const errors: AddressErrors = {};
  if (!form.fullName.trim()) errors.fullName = "Vui lòng nhập họ và tên";
  if (!form.email.trim()) errors.email = "Vui lòng nhập email";
  else if (!validateEmail(form.email))
    errors.email = "Email không đúng định dạng";
  if (!form.phone.trim()) errors.phone = "Vui lòng nhập số điện thoại";
  else if (!validatePhone(form.phone))
    errors.phone = "Số điện thoại không hợp lệ (09xx... hoặc +84...)";
  if (!form.province.trim()) errors.province = "Vui lòng nhập tỉnh/thành phố";
  if (strictSubdivisions) {
    if (!form.district.trim()) errors.district = "Vui lòng nhập quận/huyện";
    if (!form.ward.trim()) errors.ward = "Vui lòng nhập phường/xã";
  }
  if (!form.addressLine.trim())
    errors.addressLine = "Vui lòng nhập địa chỉ chi tiết";
  return errors;
}

/** Extract a user-safe error message from an API error */
function extractErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof ApiError) return err.messages.join(" ");
  if (err instanceof Error) return err.message;
  return fallback;
}

// ---------------------------------------------------------------------------
// Step indicator
// ---------------------------------------------------------------------------

function StepIndicator({ step }: { step: number }) {
  return (
    <ol className="mb-6 grid grid-cols-3 gap-2" aria-label="Các bước thanh toán">
      {STEP_LABELS.map((label, index) => (
        <li key={label} aria-current={step === index ? "step" : undefined}>
          <div
            className={`h-1.5 rounded-full transition-all duration-300 ${step >= index ? "bg-primary" : "bg-slate-200"
              }`}
          />
          <p
            className={`mt-2 text-xs font-semibold ${step === index
                ? "text-primary"
                : step > index
                  ? "text-success"
                  : "text-text-muted"
              }`}
          >
            <span className="tabular-nums">{index + 1}.</span> {label}
            {step > index ? " ✓" : ""}
          </p>
        </li>
      ))}
    </ol>
  );
}

// ---------------------------------------------------------------------------
// Field component
// ---------------------------------------------------------------------------

function Field({
  label,
  required,
  error,
  children,
  className,
}: {
  label: string;
  required?: boolean;
  error?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={`block ${className ?? ""}`}>
      <span className="field-label">
        {label}
        {required && <span className="text-danger ml-0.5">*</span>}
      </span>
      {children}
      {error && <p className="mt-1 text-xs text-danger">{error}</p>}
    </label>
  );
}

// ---------------------------------------------------------------------------
// Step 1 — Address
// ---------------------------------------------------------------------------

function StepAddress({
  form,
  errors,
  onChange,
  onSubmit,
  user,
  selectedAddressId,
  onSelectSavedAddress,
  onUseManual,
  showManualForm,
}: {
  form: AddressForm;
  errors: AddressErrors;
  onChange: (field: keyof AddressForm, value: string) => void;
  onSubmit: () => void;
  user: { name: string; email: string } | null;
  selectedAddressId: string | null;
  onSelectSavedAddress: (addr: SavedAddress) => void;
  onUseManual: () => void;
  showManualForm: boolean;
}) {
  return (
    <>
      <h2 className="text-xl font-semibold tracking-tight text-secondary">
        Thông tin người nhận
      </h2>
      <p className="mt-1 text-sm text-text-secondary">
        {user
          ? "Chọn địa chỉ đã lưu hoặc nhập địa chỉ mới."
          : "Bạn có thể mua hàng mà không cần đăng nhập."}
      </p>

      {/* Saved addresses — only for logged-in users */}
      {user && (
        <div className="mt-5">
          <SavedAddressSelector
            selectedId={selectedAddressId}
            onSelect={onSelectSavedAddress}
            onManual={onUseManual}
          />
        </div>
      )}

      {/* Manual form: always shown for guests; toggled for logged-in users */}
      {(!user || showManualForm) && (
        <>
          {user && (
            <p className="mb-3 text-xs text-text-muted">
              Nhập địa chỉ giao hàng mới (sẽ không được lưu tự động).
            </p>
          )}
        </>
      )}

      <form
        className={`${(!user || showManualForm) ? "" : "hidden"} mt-5 grid gap-4 sm:grid-cols-2`}
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit();
        }}
        noValidate
      >
        <Field label="Họ và tên" required error={errors.fullName}>
          <Input
            value={form.fullName}
            onChange={(e) => onChange("fullName", e.target.value)}
            placeholder="Nguyễn Văn A"
            autoComplete="name"
          />
        </Field>

        <Field label="Email" required error={errors.email}>
          <Input
            type="email"
            value={form.email}
            onChange={(e) => onChange("email", e.target.value)}
            placeholder="email@example.com"
            autoComplete="email"
          />
        </Field>

        <Field label="Số điện thoại" required error={errors.phone}>
          <Input
            type="tel"
            value={form.phone}
            onChange={(e) => onChange("phone", e.target.value)}
            placeholder="09xxxxxxxx"
            autoComplete="tel"
          />
        </Field>

        <Field label="Tỉnh/Thành phố" required error={errors.province}>
          <Input
            value={form.province}
            onChange={(e) => onChange("province", e.target.value)}
            placeholder="Hà Nội"
          />
        </Field>

        <Field label="Quận/Huyện" required error={errors.district}>
          <Input
            value={form.district}
            onChange={(e) => onChange("district", e.target.value)}
            placeholder="Cầu Giấy"
          />
        </Field>

        <Field label="Phường/Xã" required error={errors.ward}>
          <Input
            value={form.ward}
            onChange={(e) => onChange("ward", e.target.value)}
            placeholder="Dịch Vọng Hậu"
          />
        </Field>

        <Field
          label="Địa chỉ chi tiết"
          required
          error={errors.addressLine}
          className="sm:col-span-2"
        >
          <Input
            value={form.addressLine}
            onChange={(e) => onChange("addressLine", e.target.value)}
            placeholder="Số nhà, tên đường"
            autoComplete="street-address"
          />
        </Field>

        <Field label="Ghi chú giao hàng" className="sm:col-span-2">
          <Input
            value={form.note}
            onChange={(e) => onChange("note", e.target.value)}
            placeholder="Giao giờ hành chính, để lại tại bảo vệ, v.v."
          />
        </Field>

        <div className="sm:col-span-2 flex justify-end">
          <Button type="submit" size="lg">
            Tiếp tục
          </Button>
        </div>
      </form>

      {/* Button when saved address is selected and manual form is hidden */}
      {user && selectedAddressId && !showManualForm && (
        <div className="mt-5 flex justify-end">
          <Button size="lg" onClick={onSubmit}>
            Tiếp tục
          </Button>
        </div>
      )}
    </>
  );
}

// ---------------------------------------------------------------------------
// Coupon section (inside Step 2)
// ---------------------------------------------------------------------------

function CouponSection({
  couponInput,
  onCouponInputChange,
  couponState,
  onApply,
  onCancel,
  subtotal,
}: {
  couponInput: string;
  onCouponInputChange: (v: string) => void;
  couponState: CouponState;
  onApply: () => void;
  onCancel: () => void;
  subtotal: number;
}) {
  const isApplied = couponState.status === "applied";
  const isValidating = couponState.status === "validating";

  return (
    <div className="rounded-xl border border-border p-5">
      <p className="mb-3 text-sm font-semibold text-secondary">Mã giảm giá</p>

      {isApplied ? (
        /* Applied state */
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3 rounded-lg bg-success/10 px-4 py-3">
            <div>
              <p className="text-sm font-semibold text-success">
                ✓ Mã{" "}
                <span className="font-mono tracking-widest">
                  {couponState.data.code}
                </span>{" "}
                đã được áp dụng
              </p>
              <p className="mt-0.5 text-xs text-text-secondary">
                Giảm {couponState.data.discount_percent}%
                {couponState.data.discount_amount !== undefined && (
                  <>
                    {" "}
                    · tiết kiệm{" "}
                    <strong>{formatPrice(couponState.data.discount_amount)}</strong>
                  </>
                )}
                {" "}· còn {couponState.data.remaining_usage} lượt sử dụng
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={onCancel}
              className="shrink-0 text-xs text-danger border-danger/40 hover:bg-danger/5"
            >
              Hủy
            </Button>
          </div>
        </div>
      ) : (
        /* Input state */
        <div className="space-y-2">
          <div className="flex gap-2">
            <Input
              value={couponInput}
              onChange={(e) =>
                onCouponInputChange(
                  e.target.value
                    .replace(/[^a-zA-Z0-9]/g, "")
                    .slice(0, 5)
                    .toUpperCase()
                )
              }
              maxLength={5}
              placeholder="Nhập mã 5 ký tự"
              aria-label="Mã giảm giá"
              className="font-mono uppercase tracking-widest"
              disabled={isValidating}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  onApply();
                }
              }}
            />
            <Button
              variant="outline"
              onClick={onApply}
              disabled={isValidating || couponInput.trim().length === 0}
              className="shrink-0"
            >
              {isValidating ? (
                <span className="flex items-center gap-1.5">
                  <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
                  Đang kiểm tra
                </span>
              ) : (
                "Áp dụng"
              )}
            </Button>
          </div>

          {couponState.status === "error" && (
            <p className="text-xs text-danger" role="alert">
              {couponState.message}
            </p>
          )}

          {/* Hint about format */}
          <p className="text-xs text-text-muted">
            Mã gồm đúng 5 ký tự chữ hoặc số. Tính hợp lệ sẽ được xác nhận với máy chủ.
          </p>

          {/* Show estimated discount from previous validate if subtotal available */}
          {subtotal > 0 && couponState.status === "idle" && couponInput.length === 5 && (
            <p className="text-xs text-text-muted">
              Nhấn Áp dụng để kiểm tra mã.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Points section (inside Step 2)
// ---------------------------------------------------------------------------

/**
 * Clamp and floor a raw points string to a valid integer in [0, max].
 * Returns NaN if the input is not a valid number.
 */
function parsePoints(raw: string, max: number): number {
  const n = Math.floor(Number(raw));
  if (!isFinite(n) || isNaN(n)) return NaN;
  return Math.min(Math.max(0, n), max);
}

function PointsSection({
  pointsInput,
  onPointsChange,
  pointsBalance,
  userLoggedIn,
  hydrated,
}: {
  pointsInput: string;
  onPointsChange: (raw: string) => void;
  pointsBalance: number;
  userLoggedIn: boolean;
  hydrated: boolean;
}) {
  const parsedPoints = parsePoints(pointsInput, pointsBalance);
  const pointsDiscount = isNaN(parsedPoints) ? 0 : parsedPoints * 1000;

  // Validation feedback
  let pointsError: string | null = null;
  if (pointsInput !== "" && pointsInput !== "0") {
    const raw = Number(pointsInput);
    if (!isFinite(raw) || isNaN(raw)) {
      pointsError = "Số điểm không hợp lệ";
    } else if (raw < 0) {
      pointsError = "Số điểm không được âm";
    } else if (raw !== Math.floor(raw)) {
      pointsError = "Số điểm phải là số nguyên";
    } else if (raw > pointsBalance) {
      pointsError = `Bạn chỉ có ${pointsBalance} điểm`;
    }
  }

  return (
    <div className="rounded-xl border border-border p-5">
      <p className="mb-3 text-sm font-semibold text-secondary">
        Điểm tích lũy
      </p>

      {!hydrated ? (
        /* Loading skeleton */
        <div className="space-y-2 animate-pulse">
          <div className="h-4 w-48 rounded bg-surface-muted" />
          <div className="h-10 rounded-lg bg-surface-muted" />
        </div>
      ) : !userLoggedIn ? (
        <p className="text-sm text-text-muted">
          <Link
            href="/login"
            className="text-primary underline underline-offset-2"
          >
            Đăng nhập
          </Link>{" "}
          để sử dụng điểm tích lũy.
        </p>
      ) : pointsBalance === 0 ? (
        <p className="text-sm text-text-muted">
          Tài khoản chưa có điểm tích lũy. Điểm sẽ được cộng sau khi hoàn tất
          đơn hàng.
        </p>
      ) : (
        <>
          {/* Balance display */}
          <div className="flex items-center justify-between">
            <p className="text-sm text-text-secondary">
              Số điểm hiện có:{" "}
              <strong className="text-secondary">
                {pointsBalance.toLocaleString("vi-VN")} điểm
              </strong>
            </p>
            <span className="text-xs text-text-muted">
              = {formatPrice(pointsBalance * 1000)}
            </span>
          </div>
          <p className="mt-1 text-xs text-text-muted">
            1 điểm = 1.000đ · sử dụng toàn bộ hoặc một phần điểm
          </p>

          {/* Input row */}
          <div className="mt-3 flex gap-2">
            <div className="flex-1">
              <Input
                id="points-input"
                type="number"
                min={0}
                max={pointsBalance}
                step={1}
                value={pointsInput}
                onChange={(e) => onPointsChange(e.target.value)}
                placeholder="0"
                aria-label="Số điểm muốn sử dụng"
                aria-describedby={pointsError ? "points-error" : undefined}
              />
              {pointsError && (
                <p id="points-error" className="mt-1 text-xs text-danger" role="alert">
                  {pointsError}
                </p>
              )}
            </div>
            <Button
              variant="outline"
              size="sm"
              className="shrink-0"
              onClick={() => onPointsChange(String(pointsBalance))}
              disabled={parsedPoints === pointsBalance}
              title="Dùng toàn bộ điểm"
            >
              Dùng tất cả
            </Button>
            {parsedPoints > 0 && !pointsError && (
              <Button
                variant="outline"
                size="sm"
                className="shrink-0 text-danger border-danger/40 hover:bg-danger/5"
                onClick={() => onPointsChange("0")}
                title="Không dùng điểm"
              >
                Bỏ
              </Button>
            )}
          </div>

          {/* Live preview of discount */}
          {parsedPoints > 0 && !pointsError && (
            <p className="mt-2 text-xs text-success">
              Sử dụng {parsedPoints.toLocaleString("vi-VN")} điểm → giảm{" "}
              <strong>{formatPrice(pointsDiscount)}</strong> (xác nhận chính
              xác ở bước tiếp theo)
            </p>
          )}
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Step 2 — Discounts & Points
// ---------------------------------------------------------------------------

function StepDiscounts({
  couponInput,
  onCouponInputChange,
  couponState,
  onApplyCoupon,
  onCancelCoupon,
  pointsInput,
  onPointsChange,
  pointsBalance,
  userLoggedIn,
  hydrated,
  subtotal,
  onBack,
  onNext,
}: {
  couponInput: string;
  onCouponInputChange: (v: string) => void;
  couponState: CouponState;
  onApplyCoupon: () => void;
  onCancelCoupon: () => void;
  pointsInput: string;
  onPointsChange: (raw: string) => void;
  pointsBalance: number;
  userLoggedIn: boolean;
  hydrated: boolean;
  subtotal: number;
  onBack: () => void;
  onNext: () => void;
}) {
  return (
    <>
      <h2 className="text-xl font-semibold tracking-tight text-secondary">
        Mã giảm giá & điểm tích lũy
      </h2>
      <p className="mt-1 text-sm text-text-secondary">
        Áp dụng ưu đãi trước khi xác nhận đơn hàng. Tổng tiền chính xác sẽ
        được xác nhận ở bước tiếp theo.
      </p>

      <div className="mt-6 space-y-4">
        {/* Coupon */}
        <CouponSection
          couponInput={couponInput}
          onCouponInputChange={onCouponInputChange}
          couponState={couponState}
          onApply={onApplyCoupon}
          onCancel={onCancelCoupon}
          subtotal={subtotal}
        />

        {/* Points */}
        <PointsSection
          pointsInput={pointsInput}
          onPointsChange={onPointsChange}
          pointsBalance={pointsBalance}
          userLoggedIn={userLoggedIn}
          hydrated={hydrated}
        />
      </div>

      <div className="mt-6 flex justify-between">
        <Button variant="outline" onClick={onBack}>
          Quay lại
        </Button>
        <Button size="lg" onClick={onNext}>
          Tiếp tục
        </Button>
      </div>
    </>
  );
}

// ---------------------------------------------------------------------------
// Step 3 — Confirmation
// ---------------------------------------------------------------------------

function StepConfirmation({
  preview,
  address,
  couponState,
  onBack,
  loading,
  apiError,
  onRetry,
  onPlaceOrder,
  submitting,
  orderError,
}: {
  preview: PreviewResult | null;
  address: AddressForm;
  couponState: CouponState;
  onBack: () => void;
  loading: boolean;
  apiError: string | null;
  onRetry: () => void;
  onPlaceOrder: () => void;
  submitting: boolean;
  orderError: string | null;
}) {
  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-16">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        <p className="text-sm text-text-secondary">Đang tính toán đơn hàng…</p>
      </div>
    );
  }

  if (apiError || !preview) {
    return (
      <div className="flex flex-col items-center gap-4 py-12 text-center">
        <div className="rounded-full bg-danger/10 p-4 text-3xl">⚠️</div>
        <h3 className="text-lg font-semibold text-secondary">
          Không thể tải thông tin đơn hàng
        </h3>
        <p className="max-w-sm text-sm text-text-secondary">
          {apiError || "Đã xảy ra lỗi không xác định."}
        </p>
        <div className="flex gap-3">
          <Button variant="outline" onClick={onBack}>
            Quay lại
          </Button>
          <Button onClick={onRetry}>Thử lại</Button>
        </div>
      </div>
    );
  }

  /* Coupon was submitted but backend didn't apply it */
  const couponNotApplied =
    couponState.status === "applied" && !preview.coupon;

  return (
    <>
      <h2 className="text-xl font-semibold tracking-tight text-secondary">
        Xác nhận đơn hàng
      </h2>
      <p className="mt-1 text-sm text-text-secondary">
        Kiểm tra thông tin trước khi đặt hàng. Giá và ưu đãi đã được xác nhận
        bởi hệ thống.
      </p>

      {couponNotApplied && (
        <div className="mt-3 rounded-lg border border-warning/30 bg-warning/5 px-3 py-2 text-xs text-warning-dark">
          Mã{" "}
          <span className="font-mono font-semibold">
            {couponState.status === "applied" ? couponState.data.code : ""}
          </span>{" "}
          không được áp dụng vào đơn này. Quay lại để kiểm tra lại hoặc tiếp
          tục không dùng mã.
        </div>
      )}

      <div className="mt-5 space-y-5">
        {/* Receiver info */}
        <div className="rounded-xl bg-surface-muted p-4">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-text-muted">
            Thông tin người nhận
          </p>
          <p className="font-semibold text-secondary">{address.fullName}</p>
          <p className="mt-1 text-sm text-text-secondary">
            {address.email} · {address.phone}
          </p>
          <p className="text-sm text-text-secondary">
            {address.addressLine}, {address.ward}, {address.district},{" "}
            {address.province}
          </p>
          {address.note && (
            <p className="mt-1 text-xs text-text-muted">
              Ghi chú: {address.note}
            </p>
          )}
        </div>

        {/* Product list */}
        <div className="rounded-xl border border-border p-4">
          <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-text-muted">
            Sản phẩm ({preview.items.length})
          </p>
          <div className="divide-y divide-border">
            {preview.items.map((item) => (
              <div
                key={`${item.product_id}-${item.variant_id}`}
                className="flex gap-3 py-3 text-sm"
              >
                <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-surface-muted">
                  <SafeImage
                    src={resolveImage(item.image_path)}
                    alt={item.product_name}
                    className="p-1"
                    sizes="56px"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-1 font-semibold text-secondary">
                    {item.product_name}
                  </p>
                  <p className="text-xs text-text-muted">
                    {item.variant_name} · SL {item.quantity}
                  </p>
                  <p className="price mt-1 text-xs">
                    {formatPrice(item.unit_price)}
                  </p>
                </div>
                <span className="shrink-0 font-semibold tabular-nums">
                  {formatPrice(item.total_price)}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Price breakdown — entirely from backend */}
        <div className="rounded-xl border border-border p-4">
          <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-text-muted">
            Chi tiết thanh toán
          </p>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-text-secondary">Tạm tính</span>
              <span className="tabular-nums">
                {formatPrice(preview.subtotal)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-secondary">
                VAT ({preview.vat_percent}%)
              </span>
              <span className="tabular-nums">{formatPrice(preview.vat)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-secondary">Phí vận chuyển</span>
              <span className="tabular-nums">
                {preview.shipping_charge === 0
                  ? "Miễn phí"
                  : formatPrice(preview.shipping_charge)}
              </span>
            </div>
            {preview.discount_amount > 0 && (
              <div className="flex justify-between text-success">
                <span>
                  Mã giảm giá{" "}
                  {preview.coupon && (
                    <span className="font-mono text-xs">
                      ({preview.coupon.code} −{preview.coupon.discount_percent}
                      %)
                    </span>
                  )}
                </span>
                <span className="tabular-nums">
                  −{formatPrice(preview.discount_amount)}
                </span>
              </div>
            )}
            {preview.points_discount > 0 && (
              <div className="flex justify-between text-success">
                <span>Điểm tích lũy ({preview.points_used} điểm)</span>
                <span className="tabular-nums">
                  −{formatPrice(preview.points_discount)}
                </span>
              </div>
            )}
            <div className="border-t border-border pt-3">
              <div className="flex items-baseline justify-between">
                <span className="font-semibold text-secondary">
                  Tổng thanh toán
                </span>
                <span className="price text-2xl text-primary">
                  {formatPrice(preview.total)}
                </span>
              </div>
            </div>
            {preview.points_earned > 0 && (
              <p className="text-xs text-success">
                +{preview.points_earned} điểm sẽ được cộng vào tài khoản sau
                khi đơn hoàn tất.
              </p>
            )}
          </div>
        </div>

        {/* Payment method */}
        <div>
          <p className="field-label">Phương thức thanh toán</p>
          <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-primary bg-primary-soft p-3.5 text-sm font-medium">
            <input
              type="radio"
              defaultChecked
              readOnly
              className="accent-primary"
            />
            Thanh toán khi nhận hàng (COD)
          </label>
        </div>
      </div>

      {orderError && (
        <div className="mt-4 rounded-lg border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger" role="alert">
          {orderError}
        </div>
      )}

      <div className="mt-6 flex flex-col-reverse justify-between gap-3 sm:flex-row">
        <Button variant="outline" onClick={onBack} disabled={submitting}>
          Quay lại
        </Button>
        <Button
          size="lg"
          onClick={onPlaceOrder}
          disabled={submitting}
        >
          {submitting ? (
            <span className="flex items-center gap-2">
              <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
              Đang đặt hàng…
            </span>
          ) : (
            "Đặt hàng"
          )}
        </Button>
      </div>
    </>
  );
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

export function CheckoutClient() {
  const { cart, subtotal, user, hydrated, clearCart, refreshUser } = useApp();
  const router = useRouter();

  // --- Step ---
  const [step, setStep] = useState(0);

  // --- Step 1: Address ---
  const [addressForm, setAddressForm] = useState<AddressForm>({
    fullName: user?.name ?? "",
    email: user?.email ?? "",
    phone: user?.phone ?? "",
    province: "",
    district: "",
    ward: "",
    addressLine: "",
    note: "",
  });
  const [addressErrors, setAddressErrors] = useState<AddressErrors>({});

  // Saved-address selector state (only used when user is logged in)
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);
  // showManualForm: true when user clicks "+ Nhập địa chỉ khác" or no saved addresses
  const [showManualForm, setShowManualForm] = useState(false);

  // Pre-fill from user when user data loads
  useEffect(() => {
    if (user) {
      setAddressForm((prev) => ({
        ...prev,
        fullName: prev.fullName || user.name,
        email: prev.email || user.email,
        phone: prev.phone || user.phone || "",
      }));
    }
  }, [user]);

  function handleAddressChange(field: keyof AddressForm, value: string) {
    setAddressForm((prev) => ({ ...prev, [field]: value }));
    // Clear selected saved address when user edits manually
    if (selectedAddressId) setSelectedAddressId(null);
    if (addressErrors[field]) {
      setAddressErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  }

  /**
   * User picks a saved address from the selector.
   * Maps SavedAddress fields → AddressForm:
   *   recipient_name → fullName
   *   phone          → phone
   *   address_line   → addressLine  (backend has no ward/district split)
   *   city           → province
   * ward and district are cleared (not stored separately in backend).
   */
  function handleSelectSavedAddress(addr: SavedAddress) {
    setSelectedAddressId(addr._id);
    setShowManualForm(false);
    setAddressErrors({});
    setAddressForm((prev) => ({
      ...prev,
      fullName: addr.recipient_name,
      phone: addr.phone,
      addressLine: addr.address_line,
      ward: "",
      district: "",
      province: addr.city,
    }));
  }

  function handleUseManual() {
    setSelectedAddressId(null);
    setShowManualForm(true);
  }

  function handleAddressSubmit() {
    // Saved address: backend has no ward/district split, so relax that validation
    const usingSaved = !!(user && selectedAddressId && !showManualForm);
    const errors = validateAddressForm(addressForm, !usingSaved);
    if (Object.keys(errors).length > 0) {
      if (usingSaved) setShowManualForm(true); // reveal form so user sees errors
      setAddressErrors(errors);
      return;
    }
    setAddressErrors({});
    setStep(1);
  }

  // --- Step 2: Discounts ---
  const [couponInput, setCouponInput] = useState("");
  const [couponState, setCouponState] = useState<CouponState>({ status: "idle" });
  const [pointsInput, setPointsInput] = useState("0");

  // Prevent duplicate concurrent validate requests
  const validateInFlight = useRef(false);

  /**
   * Call POST /discounts/validate with the current couponInput.
   * Also passes subtotal so backend can return discount_amount preview.
   */
  const handleApplyCoupon = useCallback(async () => {
    const code = couponInput.trim().toUpperCase();
    if (!code || validateInFlight.current) return;

    validateInFlight.current = true;
    setCouponState({ status: "validating" });

    const body: { code: string; subtotal?: number } = { code };
    if (subtotal > 0) body.subtotal = subtotal;

    try {
      const res = await apiClient.post<CouponValidateResult>(
        "/discounts/validate",
        body
      );
      setCouponState({ status: "applied", data: res.data });
    } catch (err: unknown) {
      const message = extractErrorMessage(
        err,
        "Không thể xác thực mã giảm giá. Vui lòng thử lại."
      );
      setCouponState({ status: "error", message });
    } finally {
      validateInFlight.current = false;
    }
  }, [couponInput, subtotal]);

  /** Remove applied coupon and reset state */
  function handleCancelCoupon() {
    setCouponInput("");
    setCouponState({ status: "idle" });
    // If we're on step 2, preview will be re-triggered on next "Tiếp tục"
    // If preview was already shown, invalidate it
    setPreview(null);
  }

  // --- Step 3: Preview ---
  const [preview, setPreview] = useState<PreviewResult | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const previewAbortRef = useRef<AbortController | null>(null);

  const callPreview = useCallback(async () => {
    // Cancel any in-flight request
    previewAbortRef.current?.abort();
    const ctrl = new AbortController();
    previewAbortRef.current = ctrl;

    setPreviewLoading(true);
    setPreviewError(null);

    const body: Record<string, unknown> = {};

    // Only send coupon_code if it was successfully validated (applied status)
    if (couponState.status === "applied") {
      body.coupon_code = couponState.data.code;
    }

    // Only send points_used if user is logged in and input is a valid positive integer
    if (user) {
      const pts = parsePoints(pointsInput, user.points ?? 0);
      if (!isNaN(pts) && pts > 0) body.points_used = pts;
    }

    try {
      const res = await apiClient.post<PreviewResult>(
        "/checkout/preview",
        body,
        { signal: ctrl.signal }
      );
      if (!ctrl.signal.aborted) {
        setPreview(res.data);
        setPreviewError(null);
      }
    } catch (err: unknown) {
      if ((err as { name?: string })?.name === "CanceledError") return;
      if (ctrl.signal.aborted) return;
      const message = extractErrorMessage(
        err,
        "Không thể tính toán đơn hàng. Vui lòng thử lại."
      );
      setPreviewError(message);
      setPreview(null);
    } finally {
      if (!ctrl.signal.aborted) setPreviewLoading(false);
    }
  }, [couponState, pointsInput, user]);

  function goToConfirmation() {
    setStep(2);
    callPreview();
  }

  // --- Step 3: Place order ---
  const [submitting, setSubmitting] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);

  /** POST /orders — build DTO from addressForm, couponState, pointsInput */
  const placeOrder = useCallback(async () => {
    if (submitting) return;
    setSubmitting(true);
    setOrderError(null);

    // Build shipping.address_line from addressLine + ward + district
    const shippingAddressLine = [
      addressForm.addressLine,
      addressForm.ward,
      addressForm.district,
    ]
      .filter(Boolean)
      .join(", ");

    const body: Record<string, unknown> = {
      email: addressForm.email.trim().toLowerCase(),
      shipping: {
        recipient_name: addressForm.fullName.trim(),
        phone: addressForm.phone.trim(),
        address_line: shippingAddressLine,
        city: addressForm.province.trim() || undefined,
      },
    };

    // Only send coupon_code if applied
    if (couponState.status === "applied") {
      body.coupon_code = couponState.data.code;
    }

    // Only send points_used if logged-in user has valid positive integer
    if (user) {
      const pts = parsePoints(pointsInput, user.points ?? 0);
      if (!isNaN(pts) && pts > 0) body.points_used = pts;
    }

    try {
      const res = await apiClient.post<Record<string, unknown>>("/orders", body);
      const order = res.data;

      // Store minimal order info in sessionStorage for the success page
      try {
        sessionStorage.setItem(
          "pcstore-last-order",
          JSON.stringify({
            name: addressForm.fullName,
            email: addressForm.email,
            total: order.total ?? 0,
            earnedPoints: order.loyalty_points_earned ?? 0,
          })
        );
      } catch {
        // sessionStorage may be unavailable; success page falls back gracefully
      }

      // Clear cart (server-side already cleaned, sync client state too)
      await clearCart();

      // Refresh loyalty points balance only for logged-in users
      if (user) {
        await refreshUser();
      }

      // Navigate to success page with real order _id
      const orderId = String(order._id ?? "");
      router.push(`/checkout/success?order=${encodeURIComponent(orderId)}`);
    } catch (err: unknown) {
      const message = extractErrorMessage(
        err,
        "Đặt hàng không thành công. Vui lòng thử lại."
      );
      setOrderError(message);
      setSubmitting(false);
    }
  }, [
    submitting,
    addressForm,
    couponState,
    pointsInput,
    user,
    clearCart,
    refreshUser,
    router,
  ]);

  // --- Hydration loading guard (tránh flash "giỏ trống" trước khi cart load xong) ---
  if (!hydrated) {
    return (
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]" aria-busy="true">
        <div className="animate-pulse space-y-4 rounded-card border border-border bg-white p-6">
          <div className="h-4 w-1/3 rounded bg-slate-100" />
          <div className="h-10 rounded bg-slate-100" />
          <div className="h-10 rounded bg-slate-100" />
          <div className="h-10 w-2/3 rounded bg-slate-100" />
        </div>
        <div className="animate-pulse space-y-4 rounded-card border border-border bg-white p-6 lg:sticky lg:top-36 lg:self-start">
          <div className="h-4 w-1/2 rounded bg-slate-100" />
          <div className="h-20 rounded bg-slate-100" />
          <div className="h-10 rounded bg-slate-100" />
        </div>
      </div>
    );
  }

  // --- Empty cart guard ---
  if (cart.length === 0) {
    return (
      <Card className="p-12 text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-surface-muted text-3xl">
          🛒
        </div>
        <h2 className="text-xl font-semibold tracking-tight text-secondary">
          Chưa có sản phẩm để thanh toán
        </h2>
        <p className="mt-2 text-sm text-text-secondary">
          Thêm sản phẩm vào giỏ hàng trước khi tiếp tục.
        </p>
        <Button asChild className="mt-5" size="lg">
          <Link href="/products">Khám phá sản phẩm</Link>
        </Button>
      </Card>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
      {/* ── Main panel ── */}
      <div>
        <StepIndicator step={step} />

        <Card className="p-6 sm:p-8">
          {step === 0 && (
            <StepAddress
              form={addressForm}
              errors={addressErrors}
              onChange={handleAddressChange}
              onSubmit={handleAddressSubmit}
              user={user}
              selectedAddressId={selectedAddressId}
              onSelectSavedAddress={handleSelectSavedAddress}
              onUseManual={handleUseManual}
              showManualForm={showManualForm}
            />
          )}
          {step === 1 && (
            <StepDiscounts
              couponInput={couponInput}
              onCouponInputChange={setCouponInput}
              couponState={couponState}
              onApplyCoupon={handleApplyCoupon}
              onCancelCoupon={handleCancelCoupon}
              pointsInput={pointsInput}
              onPointsChange={setPointsInput}
              pointsBalance={user?.points ?? 0}
              userLoggedIn={!!user}
              hydrated={hydrated}
              subtotal={subtotal}
              onBack={() => setStep(0)}
              onNext={goToConfirmation}
            />
          )}
          {step === 2 && (
            <StepConfirmation
              preview={preview}
              address={addressForm}
              couponState={couponState}
              onBack={() => setStep(1)}
              loading={previewLoading}
              apiError={previewError}
              onRetry={callPreview}
              onPlaceOrder={placeOrder}
              submitting={submitting}
              orderError={orderError}
            />
          )}
        </Card>
      </div>

      {/* ── Order summary sidebar ── */}
      <div className="lg:sticky lg:top-36 lg:self-start">
        <Card className="p-6">
          <h2 className="text-lg font-semibold tracking-tight text-secondary">
            Tóm tắt đơn hàng
          </h2>

          {/* Cart items */}
          <div className="mt-4 max-h-48 space-y-3 overflow-y-auto pr-1 text-sm">
            {cart.map((item) => (
              <div
                key={`${item.productId}-${item.variantId}`}
                className="flex gap-3"
              >
                <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded bg-surface-muted">
                  <SafeImage
                    src={item.image}
                    alt={item.name}
                    className="p-1"
                    sizes="40px"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-1 text-xs font-medium text-secondary">
                    {item.name}
                  </p>
                  <p className="text-xs text-text-muted">
                    {item.variantLabel} · ×{item.quantity}
                  </p>
                </div>
                <span className="shrink-0 text-xs font-semibold tabular-nums">
                  {formatPrice(item.price * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          {/* Applied coupon badge in sidebar */}
          {couponState.status === "applied" && (
            <div className="mt-3 flex items-center gap-2 rounded-lg bg-success/10 px-3 py-2 text-xs text-success">
              <span>✓</span>
              <span>
                Mã{" "}
                <span className="font-mono font-semibold">
                  {couponState.data.code}
                </span>{" "}
                −{couponState.data.discount_percent}%
              </span>
            </div>
          )}

          {/* Totals — show preview result if available, else cart-based estimate */}
          {preview ? (
            <div className="mt-4 space-y-2 border-t border-border pt-4 text-sm">
              <div className="flex justify-between text-text-secondary">
                <span>Tạm tính</span>
                <span className="tabular-nums">
                  {formatPrice(preview.subtotal)}
                </span>
              </div>
              <div className="flex justify-between text-text-secondary">
                <span>VAT ({preview.vat_percent}%)</span>
                <span className="tabular-nums">{formatPrice(preview.vat)}</span>
              </div>
              <div className="flex justify-between text-text-secondary">
                <span>Vận chuyển</span>
                <span className="tabular-nums">
                  {preview.shipping_charge === 0
                    ? "Miễn phí"
                    : formatPrice(preview.shipping_charge)}
                </span>
              </div>
              {preview.discount_amount > 0 && (
                <div className="flex justify-between text-success">
                  <span>Giảm giá</span>
                  <span className="tabular-nums">
                    −{formatPrice(preview.discount_amount)}
                  </span>
                </div>
              )}
              {preview.points_discount > 0 && (
                <div className="flex justify-between text-success">
                  <span>Điểm tích lũy</span>
                  <span className="tabular-nums">
                    −{formatPrice(preview.points_discount)}
                  </span>
                </div>
              )}
              <div className="border-t border-border pt-3">
                <div className="flex items-baseline justify-between">
                  <span className="font-semibold text-secondary">
                    Tổng cộng
                  </span>
                  <span className="price text-xl text-primary">
                    {formatPrice(preview.total)}
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-4 border-t border-border pt-4 text-sm">
              <div className="flex items-baseline justify-between">
                <span className="text-text-secondary">
                  Tổng tạm tính (
                  {cart.reduce((s, i) => s + i.quantity, 0)} sp)
                </span>
                <span className="font-semibold tabular-nums text-secondary">
                  {formatPrice(
                    cart.reduce((s, i) => s + i.price * i.quantity, 0)
                  )}
                </span>
              </div>
              <p className="mt-2 text-[11px] text-text-muted">
                Thuế, phí vận chuyển và ưu đãi sẽ được tính ở bước xác nhận.
              </p>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
