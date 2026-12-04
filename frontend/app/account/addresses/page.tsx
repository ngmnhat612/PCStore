"use client";

import { useEffect, useState, useCallback } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useApp } from "@/components/providers";
import { apiClient } from "@/lib/api-client";
import { ApiError } from "@/lib/api-client";

// ---- Types ----
type Address = {
  _id: string;
  recipient_name: string;
  phone: string;
  address_line: string;
  city: string;
  is_default: boolean;
};

type AddressListResponse = { items: Address[] };

type FormValues = {
  recipient_name: string;
  phone: string;
  address_line: string;
  city: string;
  is_default: boolean;
};

const EMPTY_FORM: FormValues = {
  recipient_name: "",
  phone: "",
  address_line: "",
  city: "",
  is_default: false,
};

// ---- Skeleton ----
function AddressSkeleton() {
  return (
    <div className="space-y-3">
      {[1, 2].map((i) => (
        <Card key={i} className="p-4 sm:p-5 animate-pulse">
          <div className="h-4 w-40 rounded bg-muted mb-2" />
          <div className="h-3 w-28 rounded bg-muted mb-1" />
          <div className="h-3 w-56 rounded bg-muted" />
        </Card>
      ))}
    </div>
  );
}

// ---- Delete confirm dialog ----
function DeleteConfirm({ onConfirm, onCancel, loading }: { onConfirm: () => void; onCancel: () => void; loading: boolean }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <Card className="w-full max-w-sm p-6 space-y-4">
        <h3 className="font-semibold text-secondary">Xác nhận xóa địa chỉ</h3>
        <p className="text-sm text-text-secondary">Địa chỉ này sẽ bị xóa vĩnh viễn. Bạn có chắc không?</p>
        <div className="flex gap-2 justify-end">
          <Button variant="outline" size="sm" onClick={onCancel} disabled={loading}>Hủy</Button>
          <Button size="sm" className="bg-danger text-white hover:bg-danger/90" onClick={onConfirm} disabled={loading}>
            {loading ? "Đang xóa…" : "Xóa"}
          </Button>
        </div>
      </Card>
    </div>
  );
}

// ---- Main page ----
export default function AddressesPage() {
  const { toast } = useApp();

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormValues>(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof FormValues, string>>>({});
  const [submitting, setSubmitting] = useState(false);

  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const [settingDefaultId, setSettingDefaultId] = useState<string | null>(null);

  // ---- Fetch ----
  const fetchAddresses = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.get<AddressListResponse>("/users/me/addresses");
      setAddresses(res.data.items ?? []);
    } catch (err) {
      const msg = err instanceof ApiError ? err.messages.join(", ") : "Không tải được danh sách địa chỉ.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAddresses(); }, [fetchAddresses]);

  // ---- Form helpers ----
  function openAddForm() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFieldErrors({});
    setFormOpen(true);
  }

  function openEditForm(item: Address) {
    setEditingId(item._id);
    setForm({
      recipient_name: item.recipient_name,
      phone: item.phone,
      address_line: item.address_line,
      city: item.city,
      is_default: item.is_default,
    });
    setFieldErrors({});
    setFormOpen(true);
  }

  function closeForm() {
    setFormOpen(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFieldErrors({});
  }

  function setField<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    setForm((f) => ({ ...f, [key]: value }));
    if (fieldErrors[key]) setFieldErrors((e) => ({ ...e, [key]: undefined }));
  }

  // ---- Client-side validate ----
  function validate(): boolean {
    const errors: Partial<Record<keyof FormValues, string>> = {};
    if (!form.recipient_name.trim()) errors.recipient_name = "Vui lòng nhập tên người nhận.";
    if (!form.phone.trim()) {
      errors.phone = "Vui lòng nhập số điện thoại.";
    } else if (!/^[0-9+\s-]{9,15}$/.test(form.phone.trim())) {
      errors.phone = "Số điện thoại không hợp lệ (9–15 ký tự số).";
    }
    if (!form.address_line.trim()) errors.address_line = "Vui lòng nhập địa chỉ đường/số nhà.";
    if (!form.city.trim()) errors.city = "Vui lòng nhập tỉnh/thành phố.";
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  // ---- Submit (add / edit) ----
  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      const payload = {
        recipient_name: form.recipient_name.trim(),
        phone: form.phone.trim(),
        address_line: form.address_line.trim(),
        city: form.city.trim(),
        is_default: form.is_default,
      };

      let res: { data: AddressListResponse };
      if (editingId) {
        res = await apiClient.patch<AddressListResponse>(`/users/me/addresses/${editingId}`, payload);
        toast("Đã cập nhật địa chỉ");
      } else {
        res = await apiClient.post<AddressListResponse>("/users/me/addresses", payload);
        toast("Đã thêm địa chỉ mới");
      }
      setAddresses(res.data.items ?? []);
      closeForm();
    } catch (err) {
      const msg = err instanceof ApiError ? err.messages.join(", ") : "Có lỗi xảy ra, vui lòng thử lại.";
      toast(msg, undefined, "error");
    } finally {
      setSubmitting(false);
    }
  }

  // ---- Set default ----
  async function handleSetDefault(id: string) {
    setSettingDefaultId(id);
    try {
      const res = await apiClient.patch<AddressListResponse>(`/users/me/addresses/${id}`, { is_default: true });
      setAddresses(res.data.items ?? []);
      toast("Đã đặt địa chỉ mặc định");
    } catch (err) {
      const msg = err instanceof ApiError ? err.messages.join(", ") : "Không thể đặt mặc định.";
      toast(msg, undefined, "error");
    } finally {
      setSettingDefaultId(null);
    }
  }

  // ---- Delete ----
  async function handleDelete() {
    if (!deletingId) return;
    setDeleteLoading(true);
    try {
      const res = await apiClient.delete<AddressListResponse>(`/users/me/addresses/${deletingId}`);
      setAddresses(res.data.items ?? []);
      toast("Đã xóa địa chỉ", undefined, "info");
    } catch (err) {
      const msg = err instanceof ApiError ? err.messages.join(", ") : "Không thể xóa địa chỉ.";
      toast(msg, undefined, "error");
    } finally {
      setDeleteLoading(false);
      setDeletingId(null);
    }
  }

  // ---- Render ----
  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold text-secondary">Sổ địa chỉ</h2>
          <p className="text-xs text-text-muted">Thêm, chỉnh sửa và chọn địa chỉ giao hàng mặc định.</p>
        </div>
        <Button size="sm" onClick={openAddForm}>Thêm địa chỉ</Button>
      </div>

      {/* Add / Edit Form */}
      {formOpen && (
        <Card className="p-5">
          <h3 className="mb-4 font-semibold">{editingId ? "Chỉnh sửa địa chỉ" : "Địa chỉ mới"}</h3>
          <form onSubmit={handleSubmit} noValidate className="grid gap-3 sm:grid-cols-2">
            {/* Tên người nhận */}
            <div>
              <label htmlFor="addr-name" className="field-label">Tên người nhận</label>
              <Input
                id="addr-name"
                placeholder="Nguyễn Văn A"
                value={form.recipient_name}
                onChange={(e) => setField("recipient_name", e.target.value)}
                aria-invalid={!!fieldErrors.recipient_name}
              />
              {fieldErrors.recipient_name && <p className="mt-1 text-xs text-danger">{fieldErrors.recipient_name}</p>}
            </div>

            {/* Số điện thoại */}
            <div>
              <label htmlFor="addr-phone" className="field-label">Số điện thoại</label>
              <Input
                id="addr-phone"
                placeholder="0901234567"
                value={form.phone}
                onChange={(e) => setField("phone", e.target.value)}
                aria-invalid={!!fieldErrors.phone}
              />
              {fieldErrors.phone && <p className="mt-1 text-xs text-danger">{fieldErrors.phone}</p>}
            </div>

            {/* Địa chỉ */}
            <div className="sm:col-span-2">
              <label htmlFor="addr-line" className="field-label">Địa chỉ đường / số nhà</label>
              <Input
                id="addr-line"
                placeholder="123 Lê Lợi, Phường Bến Nghé"
                value={form.address_line}
                onChange={(e) => setField("address_line", e.target.value)}
                aria-invalid={!!fieldErrors.address_line}
              />
              {fieldErrors.address_line && <p className="mt-1 text-xs text-danger">{fieldErrors.address_line}</p>}
            </div>

            {/* Tỉnh/thành phố */}
            <div className="sm:col-span-2">
              <label htmlFor="addr-city" className="field-label">Tỉnh / Thành phố</label>
              <Input
                id="addr-city"
                placeholder="TP. Hồ Chí Minh"
                value={form.city}
                onChange={(e) => setField("city", e.target.value)}
                aria-invalid={!!fieldErrors.city}
              />
              {fieldErrors.city && <p className="mt-1 text-xs text-danger">{fieldErrors.city}</p>}
            </div>

            {/* Địa chỉ mặc định */}
            <div className="flex items-center gap-2 sm:col-span-2">
              <input
                id="addr-default"
                type="checkbox"
                checked={form.is_default}
                onChange={(e) => setField("is_default", e.target.checked)}
                className="h-4 w-4 rounded border-border accent-primary"
              />
              <label htmlFor="addr-default" className="text-sm text-text-secondary cursor-pointer">
                Đặt làm địa chỉ mặc định
              </label>
            </div>

            <div className="flex gap-2 sm:col-span-2">
              <Button type="submit" disabled={submitting}>
                {submitting ? "Đang lưu…" : "Lưu địa chỉ"}
              </Button>
              <Button type="button" variant="outline" onClick={closeForm} disabled={submitting}>
                Hủy
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* Loading */}
      {loading && <AddressSkeleton />}

      {/* Error */}
      {!loading && error && (
        <Card className="p-5 border-danger/40 bg-danger-soft text-sm text-danger space-y-2">
          <p>{error}</p>
          <Button size="sm" variant="outline" onClick={fetchAddresses}>Thử lại</Button>
        </Card>
      )}

      {/* Empty */}
      {!loading && !error && addresses.length === 0 && (
        <Card className="p-8 text-center text-text-secondary">
          <p className="mb-3 text-sm">Bạn chưa có địa chỉ giao hàng nào.</p>
          <Button size="sm" onClick={openAddForm}>Thêm địa chỉ đầu tiên</Button>
        </Card>
      )}

      {/* Address list */}
      {!loading && !error && addresses.map((item) => (
        <Card key={item._id} className="p-4 sm:p-5">
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-semibold text-secondary">{item.recipient_name}</p>
                {item.is_default && <Badge variant="success">Mặc định</Badge>}
              </div>
              <p className="mt-1 text-sm text-text-secondary">{item.phone}</p>
              <p className="mt-1 text-sm text-text-secondary">{item.address_line}, {item.city}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {!item.is_default && (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={settingDefaultId === item._id}
                    onClick={() => handleSetDefault(item._id)}
                  >
                    {settingDefaultId === item._id ? "Đang đặt…" : "Đặt mặc định"}
                  </Button>
                )}
                <Button size="sm" variant="outline" onClick={() => openEditForm(item)}>Sửa</Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-danger hover:bg-danger-soft"
                  onClick={() => setDeletingId(item._id)}
                >
                  Xóa
                </Button>
              </div>
            </div>
          </div>
        </Card>
      ))}

      {/* Delete confirm */}
      {deletingId && (
        <DeleteConfirm
          onConfirm={handleDelete}
          onCancel={() => setDeletingId(null)}
          loading={deleteLoading}
        />
      )}
    </div>
  );
}
