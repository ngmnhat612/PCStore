"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { adminFetch, getAdminToken } from "@/lib/admin-auth";
import { ArrowLeft, ArrowDown, ArrowUp, Plus, Trash2, Upload } from "lucide-react";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001/api";

// ─── Slug utility (giống backend src/products/utils/slug.util.ts) ────────────
function toSlug(str: string): string {
  return str
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

// ─── Types ────────────────────────────────────────────────────────────────────
type VariantForm = {
  _id?: string;
  sku: string;
  variant_name: string;
  color: string;
  size: string;
  selling_price: number;
  discount_price: number | null;
  stock_quantity: number;
  status: boolean;
};

type ProductImage = {
  variant_id: string | null;
  /** Rỗng với ảnh vừa chọn từ thiết bị; được điền sau khi upload lên server khi bấm lưu. */
  image_path: string;
  sort_order: number;
  /** File chưa upload (chỉ có ở ảnh vừa chọn từ thiết bị). */
  file?: File;
  /** objectURL để xem trước file chưa upload. */
  preview?: string;
};

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_IMAGES_PER_UPLOAD = 10;
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"];

type LookupItem = { _id: string; name: string };
type ProductForm = {
  name: string;
  brand_id: string;
  category_id: string;
  short_description: string;
  tags: string;
  is_new: boolean;
  is_best_seller: boolean;
  status: boolean;
  variants: VariantForm[];
  images: ProductImage[];
};

const EMPTY_VARIANT: VariantForm = {
  sku: "",
  variant_name: "",
  color: "",
  size: "",
  selling_price: 0,
  discount_price: null,
  stock_quantity: 0,
  status: true,
};

function createEmptyForm(): ProductForm {
  return {
    name: "",
    brand_id: "",
    category_id: "",
    short_description: "",
    tags: "",
    is_new: false,
    is_best_seller: false,
    status: true,
    variants: [{ ...EMPTY_VARIANT }, { ...EMPTY_VARIANT }],
    images: [],
  };
}

function apiMessage(data: unknown, fallback: string): string {
  if (data && typeof data === "object" && "message" in data) {
    const message = (data as { message?: string | string[] }).message;
    if (Array.isArray(message)) return message.join("; ");
    if (typeof message === "string" && message.trim()) return message;
  }
  return fallback;
}

async function getJson<T>(url: string): Promise<T> {
  const response = await adminFetch(url);
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) throw new Error(apiMessage(data, "Không thể tải dữ liệu từ máy chủ."));
  return data as T;
}

function getId(value: unknown): string {
  if (typeof value === "string") return value;
  if (value && typeof value === "object" && "_id" in value) return String((value as { _id: unknown })._id);
  return "";
}

function listFromResponse<T>(response: unknown): T[] {
  if (Array.isArray(response)) return response as T[];
  if (!response || typeof response !== "object") return [];
  const record = response as { items?: T[]; data?: T[] | { items?: T[] } };
  if (Array.isArray(record.items)) return record.items;
  if (Array.isArray(record.data)) return record.data;
  if (record.data && !Array.isArray(record.data)) return record.data.items ?? [];
  return [];
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function ProductEditPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const router = useRouter();
  const isNew = id === "new";

  const [form, setForm] = useState<ProductForm>(() => createEmptyForm());
  const [brands, setBrands] = useState<LookupItem[]>([]);
  const [categories, setCategories] = useState<LookupItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [imagesDirty, setImagesDirty] = useState(false);
  const [newImagePath, setNewImagePath] = useState("");
  const [newImageVariant, setNewImageVariant] = useState("");
  const [uploading, setUploading] = useState(false);

  // Slug của sản phẩm đã tồn tại (lấy từ API); sản phẩm mới sẽ derive từ form.name
  const [savedSlug, setSavedSlug] = useState("");

  // Ref cho hidden file input
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Giữ danh sách ảnh mới nhất để giải phóng objectURL khi rời trang
  const imagesRef = useRef<ProductImage[]>([]);

  const loadPage = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [brandResponse, categoryResponse] = await Promise.all([
        getJson<unknown>(`${API}/brands`),
        getJson<unknown>(`${API}/categories`),
      ]);
      setBrands(listFromResponse<LookupItem>(brandResponse));
      setCategories(listFromResponse<LookupItem>(categoryResponse));

      if (isNew) {
        setForm(createEmptyForm());
        setSavedSlug("");
        setImagesDirty(false);
        return;
      }

      const product = await getJson<Record<string, unknown>>(`${API}/admin/products/${id}`);
      const rawVariants = Array.isArray(product.variants) ? product.variants as Record<string, unknown>[] : [];
      const rawImages = Array.isArray(product.images) ? product.images as Record<string, unknown>[] : [];

      // Lưu slug từ API để dùng khi auto-generate đường dẫn ảnh
      setSavedSlug(String(product.slug ?? ""));

      setForm({
        name: String(product.name ?? ""),
        brand_id: getId(product.brand_id) || getId(product.brand),
        category_id: getId(product.category_id) || getId(product.category),
        short_description: String(product.short_description ?? ""),
        tags: Array.isArray(product.tags) ? product.tags.map(String).join(", ") : "",
        is_new: Boolean(product.is_new),
        is_best_seller: Boolean(product.is_best_seller),
        status: product.status !== false,
        variants: rawVariants.map((variant) => ({
          _id: variant._id ? String(variant._id) : undefined,
          sku: String(variant.sku ?? ""),
          variant_name: String(variant.variant_name ?? ""),
          color: String(variant.color ?? ""),
          size: String(variant.size ?? ""),
          selling_price: Number(variant.selling_price ?? 0),
          discount_price: variant.discount_price == null ? null : Number(variant.discount_price),
          stock_quantity: Number(variant.stock_quantity ?? 0),
          status: variant.status !== false,
        })),
        images: rawImages.map((image, index) => ({
          variant_id: image.variant_id == null ? null : String(image.variant_id),
          image_path: String(image.image_path ?? ""),
          sort_order: Number(image.sort_order ?? index),
        })).sort((a, b) => a.sort_order - b.sort_order),
      });
      setImagesDirty(false);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Không thể tải dữ liệu sản phẩm.");
    } finally {
      setLoading(false);
    }
  }, [id, isNew]);

  useEffect(() => {
    void loadPage();
  }, [loadPage]);

  useEffect(() => {
    imagesRef.current = form.images;
  }, [form.images]);

  useEffect(() => {
    return () => {
      imagesRef.current.forEach((image) => image.preview && URL.revokeObjectURL(image.preview));
    };
  }, []);

  const activeVariantCount = useMemo(
    () => form.variants.filter((variant) => variant.status).length,
    [form.variants],
  );

  function updateVariant(index: number, key: keyof VariantForm, value: string | number | boolean | null) {
    setForm((current) => ({
      ...current,
      variants: current.variants.map((variant, variantIndex) =>
        variantIndex === index ? { ...variant, [key]: value } : variant,
      ),
    }));
  }

  function addVariant() {
    setForm((current) => ({ ...current, variants: [...current.variants, { ...EMPTY_VARIANT }] }));
  }

  function updateImage(index: number, patch: Partial<ProductImage>) {
    setForm((current) => ({
      ...current,
      images: current.images.map((image, imageIndex) => imageIndex === index ? { ...image, ...patch } : image),
    }));
    setImagesDirty(true);
  }

  // ─── Chọn ảnh từ thiết bị (upload thật khi bấm lưu) ─────────────────────────
  function handleFileSelect(event: React.ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(event.target.files ?? []);
    // Reset để chọn lại cùng file vẫn kích hoạt onChange
    event.target.value = "";
    if (picked.length === 0) return;

    const pendingCount = form.images.filter((image) => image.file).length;
    if (pendingCount + picked.length > MAX_IMAGES_PER_UPLOAD) {
      setError(`Mỗi lần lưu chỉ upload tối đa ${MAX_IMAGES_PER_UPLOAD} ảnh mới.`);
      return;
    }
    for (const file of picked) {
      if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
        setError(`"${file.name}" không phải ảnh hợp lệ (chỉ nhận JPG, PNG, WEBP, AVIF, GIF).`);
        return;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        setError(`"${file.name}" vượt quá 5MB.`);
        return;
      }
    }

    setError("");
    setForm((current) => ({
      ...current,
      images: [
        ...current.images,
        ...picked.map((file, offset) => ({
          variant_id: newImageVariant || null,
          image_path: "",
          sort_order: current.images.length + offset,
          file,
          preview: URL.createObjectURL(file),
        })),
      ],
    }));
    setImagesDirty(true);
  }

  /** Thêm ảnh có sẵn bằng URL http(s) hoặc đường dẫn images/products/... */
  function addImage() {
    const imagePath = newImagePath.trim();
    if (!imagePath) {
      setError("Vui lòng nhập URL hoặc đường dẫn ảnh trước khi thêm.");
      return;
    }
    if (imagePath.startsWith("data:")) {
      setError("Không hỗ trợ ảnh Base64. Hãy nhập URL hoặc đường dẫn ảnh đã có.");
      return;
    }
    setError("");
    setForm((current) => ({
      ...current,
      images: [...current.images, {
        variant_id: newImageVariant || null,
        image_path: imagePath,
        sort_order: current.images.length,
      }],
    }));
    setImagesDirty(true);
    setNewImagePath("");
  }

  function removeImage(index: number) {
    setForm((current) => {
      const removed = current.images[index];
      if (removed?.preview) URL.revokeObjectURL(removed.preview);
      return {
        ...current,
        images: current.images
          .filter((_, imageIndex) => imageIndex !== index)
          .map((image, sortOrder) => ({ ...image, sort_order: sortOrder })),
      };
    });
    setImagesDirty(true);
  }

  /** Upload các file chưa lưu lên server, trả về danh sách ảnh với image_path thật. */
  async function uploadPendingImages(images: ProductImage[]): Promise<ProductImage[]> {
    const pending = images.filter((image) => image.file);
    if (pending.length === 0) return images;

    const variantName = form.variants.find((variant) => variant.variant_name.trim())?.variant_name.trim() ?? "";
    const body = new FormData();
    body.append("name", form.name.trim());
    body.append("variant_name", variantName);
    body.append("start_index", String(images.length - pending.length));
    pending.forEach((image) => body.append("files", image.file as File));

    // Không dùng adminFetch vì nó ép Content-Type JSON; multipart cần trình duyệt tự đặt boundary.
    const token = getAdminToken();
    const response = await fetch(`${API}/admin/products/upload-images`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      body,
    });
    const data: unknown = await response.json().catch(() => null);
    if (!response.ok) throw new Error(apiMessage(data, "Không thể upload ảnh."));

    const uploaded = (data as { images?: { image_path: string }[] } | null)?.images ?? [];
    if (uploaded.length !== pending.length) throw new Error("Server trả về số ảnh không khớp, vui lòng thử lại.");

    let cursor = 0;
    return images.map((image) => {
      if (!image.file) return image;
      const { image_path } = uploaded[cursor++];
      if (image.preview) URL.revokeObjectURL(image.preview);
      // Bỏ file/preview: nếu bước lưu sản phẩm lỗi và bấm lưu lại thì không upload trùng
      return { variant_id: image.variant_id, image_path, sort_order: image.sort_order };
    });
  }

  function moveImage(index: number, direction: -1 | 1) {
    setForm((current) => {
      const target = index + direction;
      if (target < 0 || target >= current.images.length) return current;
      const images = [...current.images];
      [images[index], images[target]] = [images[target], images[index]];
      return { ...current, images: images.map((image, sortOrder) => ({ ...image, sort_order: sortOrder })) };
    });
    setImagesDirty(true);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const descriptionLines = form.short_description.split(/\r?\n/).filter((line) => line.trim().length > 0);
    if (!form.name.trim()) return setError("Vui lòng nhập tên sản phẩm.");
    if (!form.brand_id || !form.category_id) return setError("Vui lòng chọn thương hiệu và danh mục từ danh sách.");
    if (descriptionLines.length < 5) return setError("Mô tả cần tối thiểu 5 dòng không trống.");
    if (activeVariantCount < 2) return setError("Sản phẩm phải có tối thiểu 2 variants đang bán.");
    if ((isNew || imagesDirty) && form.images.length < 3) return setError("Sản phẩm phải có tối thiểu 3 hình ảnh khi tạo hoặc thay đổi danh sách ảnh.");

    const skus = form.variants.map((variant) => variant.sku.trim());
    if (skus.some((sku) => !sku)) return setError("Mỗi variant phải có SKU.");
    if (new Set(skus).size !== skus.length) return setError("SKU của các variant không được trùng nhau.");

    for (let index = 0; index < form.variants.length; index++) {
      const variant = form.variants[index];
      if (!variant.variant_name.trim()) return setError(`Variant #${index + 1}: vui lòng nhập tên variant.`);
      if (!Number.isFinite(variant.selling_price) || variant.selling_price < 0) return setError(`Variant #${index + 1}: giá bán phải là số không âm.`);
      if (!Number.isInteger(variant.stock_quantity) || variant.stock_quantity < 0) return setError(`Variant #${index + 1}: tồn kho phải là số nguyên không âm.`);
      if (variant.discount_price !== null && (!Number.isFinite(variant.discount_price) || variant.discount_price < 0 || variant.discount_price >= variant.selling_price)) {
        return setError(`Variant #${index + 1}: giá giảm phải không âm và nhỏ hơn giá bán.`);
      }
    }
    if (form.images.some((image) => !image.file && (!image.image_path.trim() || image.image_path.trim().startsWith("data:")))) {
      return setError("Mỗi ảnh cần URL/đường dẫn hợp lệ; không lưu ảnh Base64.");
    }
    if (form.images.some((image) => image.file) && !form.variants.some((variant) => variant.variant_name.trim())) {
      return setError('Vui lòng nhập tên variant trước (cột "Tên variant") để hệ thống tạo thư mục ảnh.');
    }

    const variantIds = new Set(form.variants.filter((variant) => variant._id).map((variant) => variant._id as string));
    if (form.images.some((image) => image.variant_id && !variantIds.has(image.variant_id))) {
      return setError("Ảnh đang gắn với variant không thuộc sản phẩm này. Hãy chọn ảnh chung hoặc variant hiện có.");
    }

    setSaving(true);
    let finalImages = form.images;
    if (isNew || imagesDirty) {
      try {
        setUploading(true);
        finalImages = await uploadPendingImages(form.images);
        setForm((current) => ({ ...current, images: finalImages }));
      } catch (uploadError) {
        setError(uploadError instanceof Error ? uploadError.message : "Không thể upload ảnh.");
        setSaving(false);
        return;
      } finally {
        setUploading(false);
      }
    }

    const payload: Record<string, unknown> = {
      name: form.name.trim(),
      brand_id: form.brand_id,
      category_id: form.category_id,
      short_description: form.short_description.trim(),
      tags: form.tags.split(",").map((tag) => tag.trim()).filter(Boolean),
      is_new: form.is_new,
      is_best_seller: form.is_best_seller,
      status: form.status,
      variants: form.variants.map((variant) => ({
        ...(variant._id ? { _id: variant._id } : {}),
        sku: variant.sku.trim(),
        variant_name: variant.variant_name.trim(),
        color: variant.color.trim(),
        size: variant.size.trim(),
        selling_price: variant.selling_price,
        discount_price: variant.discount_price,
        stock_quantity: variant.stock_quantity,
        status: variant.status,
      })),
    };

    if (isNew || imagesDirty) {
      payload.images = finalImages.map((image, index) => ({
        image_path: image.image_path.trim(),
        sort_order: index,
        ...(!isNew ? { variant_id: image.variant_id } : {}),
      }));
    }

    try {
      const response = await adminFetch(isNew ? `${API}/admin/products` : `${API}/admin/products/${id}`, {
        method: isNew ? "POST" : "PATCH",
        body: JSON.stringify(payload),
      });
      const data: unknown = await response.json().catch(() => null);
      if (!response.ok) throw new Error(apiMessage(data, "Không thể lưu sản phẩm."));
      router.push("/admin/products");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Không thể lưu sản phẩm.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <div className="py-20 text-center text-sm text-text-muted">Đang tải dữ liệu sản phẩm…</div>;

  // Preview slug sẽ dùng để auto-generate path (hiển thị cho người dùng biết)
  const previewSlug = isNew ? toSlug(form.name) : savedSlug;

  return (
    <div className="w-full space-y-6">
      <div className="flex items-center gap-3">
        <button type="button" onClick={() => router.push("/admin/products")} className="rounded-lg p-2 text-text-muted transition-colors hover:bg-surface-muted" aria-label="Quay lại danh sách sản phẩm">
          <ArrowLeft size={18} />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-secondary">{isNew ? "Thêm sản phẩm" : "Sửa sản phẩm"}</h1>
          <p className="mt-1 text-sm text-text-muted">Tồn kho được quản lý riêng cho từng variant.</p>
        </div>
      </div>

      {error && <p className="rounded-lg border border-danger/20 bg-danger/5 px-4 py-3 text-sm text-danger" role="alert">{error}</p>}

      <form onSubmit={handleSubmit} className="space-y-6">
        <section className="space-y-4 rounded-xl border border-border bg-white p-5 shadow-sm">
          <h2 className="font-semibold text-secondary">Thông tin chung</h2>
          <Field label="Tên sản phẩm *">
            <input required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} className={CTRL} placeholder="ASUS ROG Strix G16" />
          </Field>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Field label="Thương hiệu *">
              <select required value={form.brand_id} onChange={(event) => setForm({ ...form, brand_id: event.target.value })} className={CTRL}>
                <option value="">-- Chọn thương hiệu --</option>
                {brands.map((brand) => <option key={brand._id} value={brand._id}>{brand.name}</option>)}
              </select>
            </Field>
            <Field label="Danh mục *">
              <select required value={form.category_id} onChange={(event) => setForm({ ...form, category_id: event.target.value })} className={CTRL}>
                <option value="">-- Chọn danh mục --</option>
                {categories.map((category) => <option key={category._id} value={category._id}>{category.name}</option>)}
              </select>
            </Field>
          </div>

          <Field label="Mô tả (tối thiểu 5 dòng) *">
            <textarea required rows={6} value={form.short_description} onChange={(event) => setForm({ ...form, short_description: event.target.value })} className={`${CTRL} h-auto resize-y py-3`} placeholder={"Dòng mô tả thứ nhất\nDòng mô tả thứ hai\nDòng mô tả thứ ba\nDòng mô tả thứ tư\nDòng mô tả thứ năm"} />
            <span className="mt-1 block text-xs text-text-muted">Số dòng có nội dung: {form.short_description.split(/\r?\n/).filter((line) => line.trim()).length}/5</span>
          </Field>

          <Field label="Tags (phân tách bằng dấu phẩy)">
            <input value={form.tags} onChange={(event) => setForm({ ...form, tags: event.target.value })} className={CTRL} placeholder="gaming, laptop, rog" />
          </Field>

          <div className="flex flex-wrap gap-x-6 gap-y-3">
            <Checkbox label="Sản phẩm mới" checked={form.is_new} onChange={(value) => setForm({ ...form, is_new: value })} />
            <Checkbox label="Best Seller" checked={form.is_best_seller} onChange={(value) => setForm({ ...form, is_best_seller: value })} />
            <Checkbox label="Đang bán" checked={form.status} onChange={(value) => setForm({ ...form, status: value })} />
          </div>
        </section>

        <section className="space-y-4 rounded-xl border border-border bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-semibold text-secondary">Variants</h2>
              <p className="mt-1 text-xs text-text-muted">{activeVariantCount} variant đang bán / {form.variants.length} tổng · Tồn kho độc lập từng dòng.</p>
            </div>
            <button type="button" onClick={addVariant} className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:text-primary-hover">
              <Plus size={15} /> Thêm variant
            </button>
          </div>

          {form.variants.map((variant, index) => (
            <div key={variant._id ?? `new-${index}`} className="space-y-3 rounded-xl border border-border p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-text-secondary">Variant #{index + 1}{variant._id ? " · Đã lưu" : " · Mới"}</span>
                <Checkbox label="Đang bán" checked={variant.status} onChange={(value) => updateVariant(index, "status", value)} />
              </div>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <Field label="SKU *">
                  <input required value={variant.sku} onChange={(event) => updateVariant(index, "sku", event.target.value)} className={CTRL} placeholder="ROG-G16-I9-4070" />
                </Field>
                <Field label="Tên variant *">
                  <input required value={variant.variant_name} onChange={(event) => updateVariant(index, "variant_name", event.target.value)} className={CTRL} placeholder="Core i9 / 16GB / 1TB" />
                </Field>
                <Field label="Màu sắc">
                  <input value={variant.color} onChange={(event) => updateVariant(index, "color", event.target.value)} className={CTRL} placeholder="Eclipse Gray" />
                </Field>
                <Field label="Kích thước / Dung lượng">
                  <input value={variant.size} onChange={(event) => updateVariant(index, "size", event.target.value)} className={CTRL} placeholder="16 inch / 1TB" />
                </Field>
                <Field label="Giá bán (VND) *">
                  <input required type="number" min={0} step="1" value={variant.selling_price} onChange={(event) => updateVariant(index, "selling_price", Number(event.target.value))} className={CTRL} />
                </Field>
                <Field label="Giá giảm (VND)">
                  <input type="number" min={0} step="1" value={variant.discount_price ?? ""} onChange={(event) => updateVariant(index, "discount_price", event.target.value === "" ? null : Number(event.target.value))} className={CTRL} placeholder="Để trống nếu không giảm" />
                </Field>
                <Field label="Tồn kho (số nguyên) *">
                  <input required type="number" min={0} step="1" value={variant.stock_quantity} onChange={(event) => updateVariant(index, "stock_quantity", Number(event.target.value))} className={CTRL} />
                </Field>
              </div>
              {variant._id && <p className="text-xs text-text-muted">Variant đã tồn tại được giữ nguyên trong cơ sở dữ liệu; bỏ chọn "Đang bán" để ẩn variant, không xóa vật lý.</p>}
            </div>
          ))}
        </section>

        {/* ── Hình ảnh sản phẩm ─────────────────────────────────────────────────── */}
        <section className="space-y-4 rounded-xl border border-border bg-white p-5 shadow-sm">
          <div>
            <h2 className="font-semibold text-secondary">Hình ảnh sản phẩm</h2>
            <p className="mt-1 text-xs text-text-muted">
              Chọn tối thiểu 3 ảnh từ thiết bị. Ảnh được upload lên server và đường dẫn được lưu vào cơ sở dữ liệu,
              sau đó hiển thị ngoài trang bán hàng.
            </p>
          </div>

          {/* Slug preview — giúp người dùng biết hệ thống sẽ dùng slug nào */}
          {previewSlug && (
            <p className="rounded-md bg-surface-muted px-3 py-2 font-mono text-xs text-text-muted">
              Thư mục sẽ dùng:{" "}
              <span className="font-semibold text-secondary">
                images/products/{previewSlug}-{"<variant-slug>"}/
              </span>
            </p>
          )}

          <div className="grid grid-cols-1 gap-3 md:grid-cols-[220px_minmax(0,1fr)]">
            <Field label="Gắn với variant">
              <select value={newImageVariant} onChange={(event) => setNewImageVariant(event.target.value)} className={CTRL}>
                <option value="">Ảnh chung</option>
                {form.variants.filter((variant) => variant._id).map((variant, index) => (
                  <option key={variant._id} value={variant._id}>Variant #{index + 1} · {variant.variant_name || variant.sku}</option>
                ))}
              </select>
            </Field>
            <Field label="Tải ảnh từ thiết bị (chọn được nhiều ảnh)">
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
                className="hidden"
                onChange={handleFileSelect}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-dashed border-primary/50 bg-primary/5 px-4 text-sm font-semibold text-primary transition-colors hover:bg-primary/10"
              >
                <Upload size={16} /> Chọn ảnh từ thiết bị
              </button>
              <p className="mt-1 text-xs text-text-muted">
                JPG, PNG, WEBP, AVIF, GIF · tối đa 5MB/ảnh. Ảnh được upload lên server khi bấm{" "}
                <strong>{isNew ? "Tạo sản phẩm" : "Lưu thay đổi"}</strong>.
              </p>
            </Field>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_auto]">
            <Field label="Hoặc thêm bằng URL / đường dẫn ảnh có sẵn">
              <input
                value={newImagePath}
                onChange={(event) => setNewImagePath(event.target.value)}
                className={CTRL}
                placeholder="https://… hoặc images/products/…/01-ten-file.jpg"
              />
            </Field>
            <div className="flex items-end">
              <button type="button" onClick={addImage} className="inline-flex h-11 items-center gap-2 rounded-lg bg-surface-muted px-4 text-sm font-semibold text-text-secondary hover:bg-border">
                <Plus size={15} /> Thêm URL
              </button>
            </div>
          </div>

          {form.images.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border px-4 py-8 text-center text-sm text-text-muted">Chưa có ảnh. Thêm tối thiểu 3 ảnh trước khi lưu sản phẩm.</p>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {form.images.map((image, index) => {
                const attachedVariant = image.variant_id ? form.variants.find((variant) => variant._id === image.variant_id) : null;
                return (
                  <div key={`${image.preview ?? image.image_path}-${index}`} className="overflow-hidden rounded-xl border border-border">
                    <div className="relative flex h-40 items-center justify-center bg-surface-muted p-2">
                      {/* Dùng objectURL tạm nếu ảnh vừa được chọn từ thiết bị,
                          ngược lại dùng đường dẫn public với / ở đầu */}
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={
                          image.preview ??
                          (/^https?:\/\//i.test(image.image_path)
                            ? image.image_path
                            : `/${image.image_path.replace(/^\/+/, "")}`)
                        }
                        alt={`Ảnh sản phẩm ${index + 1}`}
                        className="h-full max-w-full object-contain"
                        onError={(event) => {
                          event.currentTarget.style.display = "none";
                          const placeholder = event.currentTarget.nextElementSibling as HTMLElement | null;
                          if (placeholder) placeholder.style.display = "flex";
                        }}
                      />
                      {/* Placeholder hiển thị khi ảnh chưa tồn tại trên server */}
                      <div style={{ display: "none" }} className="absolute inset-0 flex flex-col items-center justify-center gap-1 text-text-muted">
                        <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>
                        <span className="text-center text-xs">Không tải được<br />ảnh</span>
                      </div>
                    </div>
                    <div className="space-y-2 p-3">
                      <p className="break-all font-mono text-xs text-text-secondary">{image.file ? `${image.file.name} · chưa upload` : image.image_path}</p>
                      <p className="text-xs text-text-muted">{attachedVariant ? `Variant: ${attachedVariant.variant_name || attachedVariant.sku}` : image.variant_id ? "Variant không xác định" : "Ảnh chung"}</p>
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-text-muted">Thứ tự: {index + 1}</span>
                        <div className="flex items-center gap-1">
                          <button type="button" disabled={index === 0} onClick={() => moveImage(index, -1)} className="rounded p-1 text-text-muted hover:bg-surface-muted disabled:opacity-30" aria-label="Đưa ảnh lên"><ArrowUp size={15} /></button>
                          <button type="button" disabled={index === form.images.length - 1} onClick={() => moveImage(index, 1)} className="rounded p-1 text-text-muted hover:bg-surface-muted disabled:opacity-30" aria-label="Đưa ảnh xuống"><ArrowDown size={15} /></button>
                          <button type="button" onClick={() => removeImage(index)} className="rounded p-1 text-danger hover:bg-danger/10" aria-label="Xóa ảnh khỏi danh sách"><Trash2 size={15} /></button>
                        </div>
                      </div>
                      {form.variants.some((variant) => variant._id) && (
                        <Field label="Liên kết variant">
                          <select value={image.variant_id ?? ""} onChange={(event) => updateImage(index, { variant_id: event.target.value || null })} className={`${CTRL} h-9`}>
                            <option value="">Ảnh chung</option>
                            {form.variants.filter((variant) => variant._id).map((variant, variantIndex) => (
                              <option key={variant._id} value={variant._id}>Variant #{variantIndex + 1} · {variant.variant_name || variant.sku}</option>
                            ))}
                          </select>
                        </Field>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          <p className="text-xs text-text-muted">{form.images.length}/3 ảnh tối thiểu. Nếu sửa sản phẩm mà không thay đổi ảnh, trường images sẽ không được gửi lên API và ảnh cũ được giữ nguyên.</p>
        </section>

        <div className="flex flex-wrap gap-3">
          <button type="submit" disabled={saving} className="rounded-lg bg-primary px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60">
            {saving ? (uploading ? "Đang upload ảnh…" : "Đang lưu…") : isNew ? "Tạo sản phẩm" : "Lưu thay đổi"}
          </button>
          <button type="button" onClick={() => router.push("/admin/products")} className="rounded-lg bg-surface-muted px-6 py-2.5 text-sm font-semibold text-text-secondary hover:bg-border">Hủy</button>
        </div>
      </form>
    </div>
  );
}

const CTRL = "w-full h-11 rounded-lg border border-border bg-white px-3 text-sm text-secondary transition hover:border-slate-300 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/10";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="min-w-0"><label className="field-label">{label}</label>{children}</div>;
}

function Checkbox({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="flex cursor-pointer select-none items-center gap-2 text-sm text-text-secondary">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="rounded border-border text-primary focus:ring-primary/20" />
      {label}
    </label>
  );
}
