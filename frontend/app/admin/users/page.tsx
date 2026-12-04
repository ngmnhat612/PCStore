"use client";

import { useEffect, useState, useCallback } from "react";
import { adminFetch } from "@/lib/admin-auth";
import { Search, Ban, CheckCircle, Eye, Pencil, X, Check } from "lucide-react";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost/api";

interface User {
  _id: string;
  full_name: string;
  email: string;
  phone: string | null;
  provider: string | null;
  account_source?: number;
  loyalty_points: number;
  is_banned: boolean;
  email_verified_at?: string | null;
  created_at: string;
  updated_at?: string;
}

interface Pagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ total: 0, page: 1, limit: 10, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [working, setWorking] = useState<string | null>(null);

  // Detail / edit modal
  const [detailUser, setDetailUser] = useState<User | null>(null);
  const [modalMode, setModalMode] = useState<"view" | "edit">("view");
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editPoints, setEditPoints] = useState(0);
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState("");

  // Toast
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  function showToast(msg: string, ok = true) {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3000);
  }

  const load = useCallback(async (page = 1, q = search) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: "10" });
      if (q) params.set("search", q);
      const r = await adminFetch(`${API}/admin/users?${params}`);
      if (!r.ok) { showToast("Không thể tải danh sách người dùng", false); return; }
      const d = await r.json();
      setUsers(d.items ?? []);
      setPagination({ total: d.total ?? 0, page: d.page ?? page, limit: d.limit ?? 10, totalPages: d.totalPages ?? 0 });
    } catch {
      showToast("Lỗi kết nối", false);
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => { load(1, ""); }, []);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setSearch(searchInput);
    load(1, searchInput);
  }

  async function toggleBan(user: User) {
    const action = user.is_banned ? "Bỏ chặn" : "Chặn";
    if (!confirm(`${action} tài khoản "${user.email}"?`)) return;
    setWorking(user._id);
    try {
      const r = await adminFetch(`${API}/admin/users/${user._id}/ban`, {
        method: "PATCH",
        body: JSON.stringify({ is_banned: !user.is_banned }),
      });
      if (!r.ok) { const e = await r.json(); showToast(e.message ?? "Thao tác thất bại", false); return; }
      showToast(`${action} thành công`);
      load(pagination.page, search);
    } catch {
      showToast("Lỗi kết nối", false);
    } finally {
      setWorking(null);
    }
  }

  async function openDetail(id: string) {
    setEditError("");
    try {
      const r = await adminFetch(`${API}/admin/users/${id}`);
      if (!r.ok) { showToast("Không thể tải chi tiết người dùng", false); return; }
      const u: User = await r.json();
      setDetailUser(u);
      setModalMode("view");
      setEditName(u.full_name);
      setEditPhone(u.phone ?? "");
      setEditPoints(u.loyalty_points);
    } catch {
      showToast("Lỗi kết nối", false);
    }
  }

  async function handleSave() {
    if (!detailUser) return;
    if (!editName.trim()) { setEditError("Họ tên không được để trống"); return; }
    setEditLoading(true);
    setEditError("");
    try {
      const body: Record<string, unknown> = {
        full_name: editName.trim(),
        phone: editPhone.trim() || null,
        loyalty_points: editPoints,
      };
      const r = await adminFetch(`${API}/admin/users/${detailUser._id}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      });
      if (!r.ok) { const e = await r.json(); setEditError(e.message ?? "Cập nhật thất bại"); return; }
      const updated: User = await r.json();
      setDetailUser(updated);
      setModalMode("view");
      showToast("Cập nhật thành công");
      load(pagination.page, search);
    } catch {
      setEditError("Lỗi kết nối");
    } finally {
      setEditLoading(false);
    }
  }

  function fmtDate(s?: string | null) {
    if (!s) return "—";
    return new Date(s).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
  }

  function providerLabel(p: string | null, src?: number) {
    if (p === "google") return "Google";
    if (p === "facebook") return "Facebook";
    if (src === 2) return "Guest checkout";
    return "Email";
  }

  return (
    <div className="space-y-4">
      {/* Toast */}
      {toast && (
        <div className={`fixed top-4 right-4 z-50 px-4 py-2.5 rounded-lg text-white text-sm font-medium shadow-lg
          ${toast.ok ? "bg-success" : "bg-danger"}`}>
          {toast.msg}
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-secondary">
          Người dùng
          {!loading && (
            <span className="ml-2 text-sm font-normal text-text-muted">({pagination.total})</span>
          )}
        </h1>
      </div>

      {/* Search */}
      <form onSubmit={handleSearch} className="relative flex gap-2">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" aria-hidden="true" />
          <input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Tìm theo tên hoặc email…"
            aria-label="Tìm kiếm người dùng"
            className="select-control pl-9 w-full"
          />
        </div>
        <button type="submit" className="px-4 py-2 bg-primary hover:bg-primary-hover text-white text-sm font-semibold rounded-control transition-colors">
          Tìm
        </button>
      </form>

      {/* Table */}
      <div className="surface-card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-surface-muted text-text-secondary text-left border-b border-border">
            <tr>
              <th className="px-4 py-3 font-semibold">Họ tên</th>
              <th className="px-4 py-3 font-semibold">Email</th>
              <th className="px-4 py-3 font-semibold">Điện thoại</th>
              <th className="px-4 py-3 font-semibold">Điểm</th>
              <th className="px-4 py-3 font-semibold">Trạng thái</th>
              <th className="px-4 py-3 font-semibold text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {loading ? (
              <tr><td colSpan={6} className="text-center py-10 text-text-muted">Đang tải…</td></tr>
            ) : users.length === 0 ? (
              <tr><td colSpan={6} className="text-center py-10 text-text-muted">Không tìm thấy người dùng</td></tr>
            ) : (
              users.map((u) => (
                <tr key={u._id} className="hover:bg-surface-muted transition-colors">
                  <td className="px-4 py-3 font-medium text-secondary">{u.full_name}</td>
                  <td className="px-4 py-3 text-text-secondary">{u.email}</td>
                  <td className="px-4 py-3 text-text-secondary">{u.phone || "—"}</td>
                  <td className="px-4 py-3 text-text-secondary tabular-nums">{u.loyalty_points}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-semibold
                      ${u.is_banned ? "bg-danger/10 text-danger" : "bg-success/10 text-success"}`}>
                      {u.is_banned ? "Đã chặn" : "Hoạt động"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => openDetail(u._id)}
                        className="p-1.5 rounded-lg hover:bg-primary-soft text-text-muted hover:text-primary transition-colors"
                        aria-label={`Xem ${u.full_name}`}
                      >
                        <Eye size={15} />
                      </button>
                      <button
                        onClick={() => toggleBan(u)}
                        disabled={working === u._id}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-control
                          text-xs font-semibold transition-colors disabled:opacity-40
                          ${u.is_banned
                            ? "bg-success/10 text-success hover:bg-success/20"
                            : "bg-danger/10 text-danger hover:bg-danger/20"}`}
                      >
                        {u.is_banned
                          ? <><CheckCircle size={12} aria-hidden="true" /> Bỏ chặn</>
                          : <><Ban size={12} aria-hidden="true" /> Chặn</>}
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between text-sm">
          <span className="text-text-muted">
            Trang {pagination.page} / {pagination.totalPages} · {pagination.total} người dùng
          </span>
          <div className="flex gap-1">
            <button
              onClick={() => load(pagination.page - 1, search)}
              disabled={pagination.page <= 1}
              className="px-3 py-1.5 rounded-control border border-border text-text-secondary
                         hover:bg-surface-muted disabled:opacity-40 transition-colors"
            >
              Trước
            </button>
            <button
              onClick={() => load(pagination.page + 1, search)}
              disabled={pagination.page >= pagination.totalPages}
              className="px-3 py-1.5 rounded-control border border-border text-text-secondary
                         hover:bg-surface-muted disabled:opacity-40 transition-colors"
            >
              Sau
            </button>
          </div>
        </div>
      )}

      {/* Detail / Edit modal */}
      {detailUser && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40">
          <div className="bg-surface-card rounded-xl shadow-xl w-full max-w-md p-6 space-y-4">
            {/* Modal header */}
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-secondary">
                {modalMode === "view" ? "Chi tiết người dùng" : "Chỉnh sửa người dùng"}
              </h2>
              <button onClick={() => setDetailUser(null)} className="text-text-muted hover:text-secondary">
                <X size={18} />
              </button>
            </div>

            {modalMode === "view" ? (
              /* View mode */
              <dl className="space-y-2 text-sm">
                {[
                  ["Họ tên", detailUser.full_name],
                  ["Email", detailUser.email],
                  ["Điện thoại", detailUser.phone || "—"],
                  ["Provider", providerLabel(detailUser.provider, detailUser.account_source)],
                  ["Nguồn đăng ký", detailUser.account_source === 2 ? "Guest checkout" : "Tự đăng ký"],
                  ["Điểm tích lũy", String(detailUser.loyalty_points)],
                  ["Trạng thái", detailUser.is_banned ? "Đã chặn" : "Hoạt động"],
                  ["Email xác thực", fmtDate(detailUser.email_verified_at)],
                  ["Ngày đăng ký", fmtDate(detailUser.created_at)],
                ].map(([label, val]) => (
                  <div key={label} className="flex gap-2">
                    <dt className="w-36 text-text-muted shrink-0">{label}</dt>
                    <dd className="font-medium text-secondary">{val}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              /* Edit mode */
              <div className="space-y-3 text-sm">
                {/* Read-only fields */}
                <div className="bg-surface-muted rounded-lg px-3 py-2 space-y-1 text-text-muted">
                  <p><span className="font-medium">Email:</span> {detailUser.email}</p>
                  <p><span className="font-medium">Provider:</span> {providerLabel(detailUser.provider, detailUser.account_source)}</p>
                </div>

                <div>
                  <label className="block text-xs font-medium text-text-secondary mb-1">Họ tên *</label>
                  <input
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="select-control w-full"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-text-secondary mb-1">Số điện thoại</label>
                  <input
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    placeholder="Để trống = xóa"
                    className="select-control w-full"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-text-secondary mb-1">Điểm tích lũy</label>
                  <input
                    type="number"
                    min={0}
                    value={editPoints}
                    onChange={(e) => setEditPoints(Math.max(0, Number(e.target.value)))}
                    className="select-control w-full"
                  />
                </div>
                {editError && <p className="text-danger text-xs">{editError}</p>}
              </div>
            )}

            {/* Footer buttons */}
            <div className="flex justify-end gap-2 pt-2">
              {modalMode === "view" ? (
                <>
                  <button
                    onClick={() => setDetailUser(null)}
                    className="px-4 py-2 text-sm rounded-control border border-border hover:bg-surface-muted transition-colors"
                  >
                    Đóng
                  </button>
                  <button
                    onClick={() => { setModalMode("edit"); setEditError(""); }}
                    className="flex items-center gap-1.5 px-4 py-2 text-sm rounded-control bg-primary hover:bg-primary-hover text-white font-semibold transition-colors"
                  >
                    <Pencil size={14} /> Chỉnh sửa
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={() => setModalMode("view")}
                    className="px-4 py-2 text-sm rounded-control border border-border hover:bg-surface-muted transition-colors"
                  >
                    Hủy
                  </button>
                  <button
                    onClick={handleSave}
                    disabled={editLoading}
                    className="flex items-center gap-1.5 px-4 py-2 text-sm rounded-control bg-primary hover:bg-primary-hover text-white font-semibold transition-colors disabled:opacity-50"
                  >
                    <Check size={14} /> {editLoading ? "Đang lưu…" : "Lưu"}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
