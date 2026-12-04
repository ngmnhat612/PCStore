"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { adminFetch } from "@/lib/admin-auth";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost/api";

interface Variant {
  _id?: string;
  sku: string;
  variant_name: string;
  color: string;
  size: string;
  selling_price: number;
  discount_price: number | null;
  stock_quantity: number;
  status: boolean;
}

interface ProductForm {
  name: string;
  brand_name: string;
  category_name: string;
  short_description: string;
  tags: string;
  is_new: boolean;
  is_best_seller: boolean;
  status: boolean;
  variants: Variant[];
}

const EMPTY_VARIANT: Variant = {
  sku: "", variant_name: "", color: "", size: "",
  selling_price: 0, discount_price: null, stock_quantity: 0, status: true,
};

const EMPTY_FORM: ProductForm = {
  name: "", brand_name: "", category_name: "",
  short_description: "", tags: "",
  is_new: false, is_best_seller: false, status: true,
  variants: [{ ...EMPTY_VARIANT }],
};

export default function ProductEditPage() {
  const { id }   = useParams<{ id: string }>();
  const router   = useRouter();
  const isNew    = id === "new";

  const [form, setForm]       = useState<ProductForm>(EMPTY_FORM);
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving]   = useState(false);
  const [error, setError]     = useState("");

  useEffect(() => {
    if (isNew) return;
    adminFetch(`${API}/admin/products/${id}`)
      .then((r) => r.json())
      .then((d) => {
        setForm({
          name:              d.name ?? "",
          brand_name:        d.brand_name ?? "",
          category_name:     d.category_name ?? "",
          short_description: d.short_description ?? "",
          tags:              (d.tags ?? []).join(", "),
          is_new:            d.is_new ?? false,
          is_best_seller:    d.is_best_seller ?? false,
          status:            d.status ?? true,
          variants:          d.variants?.length ? d.variants : [{ ...EMPTY_VARIANT }],
        });
      })
      .finally(() => setLoading(false));
  }, [id]);

  function setVariant(idx: number, key: keyof Variant, value: any) {
    setForm((prev) => {
      const vs = [...prev.variants];
      vs[idx] = { ...vs[idx], [key]: value };
      return { ...prev, variants: vs };
    });
  }

  function addVariant() {
    setForm((prev) => ({
      ...prev,
      variants: [...prev.variants, { ...EMPTY_VARIANT }],
    }));
  }

  function removeVariant(idx: number) {
    setForm((prev) => ({
      ...prev,
      variants: prev.variants.filter((_, i) => i !== idx),
    }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (form.variants.length === 0) {
      setError("Cần ít nhất 1 variant");
      return;
    }
    setSaving(true);
    const payload = {
      ...form,
      tags: form.tags.split(",").map((t) => t.trim()).filter(Boolean),
    };
    const url    = isNew ? `${API}/admin/products` : `${API}/admin/products/${id}`;
    const method = isNew ? "POST" : "PATCH";
    const r = await adminFetch(url, { method, body: JSON.stringify(payload) });
    if (!r.ok) {
      const d = await r.json().catch(() => ({}));
      setError(d?.message ?? "Lỗi lưu sản phẩm");
      setSaving(false);
      return;
    }
    router.push("/admin/products");
  }

  if (loading) {
    return (
      <div className="text-center py-20 text-text-muted text-sm">Đang tải…</div>
    );
  }

  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => router.push("/admin/products")}
          className="p-2 rounded-lg hover:bg-surface-muted text-text-muted transition-colors"
          aria-label="Quay lại danh sách sản phẩm"
        >
          <ArrowLeft size={18} />
        </button>
        <h1 className="text-2xl font-bold text-secondary">
          {isNew ? "Thêm sản phẩm" : "Sửa sản phẩm"}
        </h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Thông tin chung */}
        <div className="bg-white rounded-xl border border-border shadow-sm p-5 space-y-4">
          <h2 className="font-semibold text-secondary">Thông tin chung</h2>

          <Field label="Tên sản phẩm *">
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className={CTRL}
              placeholder="ASUS ROG Strix G16 2024"
            />
          </Field>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Thương hiệu *">
              <input
                required
                value={form.brand_name}
                onChange={(e) => setForm({ ...form, brand_name: e.target.value })}
                className={CTRL}
                placeholder="ASUS"
              />
            </Field>
            <Field label="Danh mục *">
              <input
                required
                value={form.category_name}
                onChange={(e) => setForm({ ...form, category_name: e.target.value })}
                className={CTRL}
                placeholder="Laptop"
              />
            </Field>
          </div>

          <Field label="Mô tả ngắn (≥5 dòng, dùng Enter xuống dòng) *">
            <textarea
              required
              rows={6}
              value={form.short_description}
              onChange={(e) => setForm({ ...form, short_description: e.target.value })}
              className={CTRL + " resize-none"}
            />
          </Field>

          <Field label="Tags (cách nhau bởi dấu phẩy)">
            <input
              value={form.tags}
              onChange={(e) => setForm({ ...form, tags: e.target.value })}
              className={CTRL}
              placeholder="gaming, laptop, rog"
            />
          </Field>

          <div className="flex gap-6 flex-wrap">
            <Checkbox label="Sản phẩm mới" checked={form.is_new}
              onChange={(v) => setForm({ ...form, is_new: v })} />
            <Checkbox label="Best seller" checked={form.is_best_seller}
              onChange={(v) => setForm({ ...form, is_best_seller: v })} />
            <Checkbox label="Đang bán" checked={form.status}
              onChange={(v) => setForm({ ...form, status: v })} />
          </div>
        </div>

        {/* Variants */}
        <div className="bg-white rounded-xl border border-border shadow-sm p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-secondary">
              Variants ({form.variants.length})
            </h2>
            <button
              type="button"
              onClick={addVariant}
              className="flex items-center gap-1.5 text-sm text-primary
                         hover:text-primary-hover font-semibold transition-colors"
            >
              <Plus size={15} aria-hidden="true" /> Thêm variant
            </button>
          </div>

          {form.variants.map((v, idx) => (
            <div key={idx} className="border border-border rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-text-secondary">
                  Variant #{idx + 1}
                </span>
                {form.variants.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeVariant(idx)}
                    className="p-1 rounded-lg hover:bg-danger/10 text-text-muted
                               hover:text-danger transition-colors"
                    aria-label={`Xoá variant ${idx + 1}`}
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Field label="SKU *">
                  <input required value={v.sku}
                    onChange={(e) => setVariant(idx, "sku", e.target.value)}
                    className={CTRL} placeholder="ROG-G16-I9-4070" />
                </Field>
                <Field label="Tên variant *">
                  <input required value={v.variant_name}
                    onChange={(e) => setVariant(idx, "variant_name", e.target.value)}
                    className={CTRL} placeholder="Core i9 / 16GB / 1TB" />
                </Field>
                <Field label="Màu sắc">
                  <input value={v.color}
                    onChange={(e) => setVariant(idx, "color", e.target.value)}
                    className={CTRL} placeholder="Eclipse Gray" />
                </Field>
                <Field label="Kích thước / Dung lượng">
                  <input value={v.size}
                    onChange={(e) => setVariant(idx, "size", e.target.value)}
                    className={CTRL} placeholder='16"' />
                </Field>
                <Field label="Giá bán (VND) *">
                  <input required type="number" min={0} value={v.selling_price}
                    onChange={(e) => setVariant(idx, "selling_price", Number(e.target.value))}
                    className={CTRL} />
                </Field>
                <Field label="Giá giảm (VND, để trống nếu không có)">
                  <input type="number" min={0}
                    value={v.discount_price ?? ""}
                    onChange={(e) =>
                      setVariant(idx, "discount_price",
                        e.target.value === "" ? null : Number(e.target.value))
                    }
                    className={CTRL} placeholder="Không giảm" />
                </Field>
                <Field label="Tồn kho *">
                  <input required type="number" min={0} value={v.stock_quantity}
                    onChange={(e) => setVariant(idx, "stock_quantity", Number(e.target.value))}
                    className={CTRL} />
                </Field>
                <div className="flex items-end pb-2">
                  <Checkbox label="Đang bán" checked={v.status}
                    onChange={(val) => setVariant(idx, "status", val)} />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Error */}
        {error && (
          <p className="rounded-lg bg-danger/5 border border-danger/20
                        px-4 py-2.5 text-sm text-danger" role="alert">
            {error}
          </p>
        )}

        {/* Actions */}
        <div className="flex gap-3">
          <button
            type="submit"
            disabled={saving}
            className="bg-primary hover:bg-primary-hover disabled:opacity-60
                       text-white font-semibold px-6 py-2.5 rounded-lg
                       text-sm transition-colors"
          >
            {saving ? "Đang lưu…" : isNew ? "Tạo sản phẩm" : "Lưu thay đổi"}
          </button>
          <button
            type="button"
            onClick={() => router.push("/admin/products")}
            className="bg-surface-muted hover:bg-border text-text-secondary font-semibold
                       px-6 py-2.5 rounded-lg text-sm transition-colors"
          >
            Huỷ
          </button>
        </div>
      </form>
    </div>
  );
}

// ── Helpers ──────────────────────────────────────────────────
const CTRL =
  "w-full h-11 border border-border rounded-lg px-3 text-sm text-secondary bg-white " +
  "placeholder:text-text-muted transition hover:border-slate-300 " +
  "focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/10";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="field-label">{label}</label>
      {children}
    </div>
  );
}

function Checkbox({
  label, checked, onChange,
}: {
  label: string; checked: boolean; onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex items-center gap-2 cursor-pointer select-none text-sm text-text-secondary">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="rounded border-border text-primary focus:ring-primary/20"
      />
      {label}
    </label>
  );
}
