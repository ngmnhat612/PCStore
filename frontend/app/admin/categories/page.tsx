"use client";

import { useEffect, useState } from "react";
import { adminFetch } from "@/lib/admin-auth";
import { Pagination } from "@/components/ui/pagination";
import { Plus, Pencil, Trash2, Search, X, Check } from "lucide-react";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost/api";

const PAGE_SIZE = 10;

interface Category {
  _id: string;
  name: string;
  slug: string;
}

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  // Add modal
  const [showAdd, setShowAdd] = useState(false);
  const [addName, setAddName] = useState("");
  const [addLoading, setAddLoading] = useState(false);
  const [addError, setAddError] = useState("");

  // Edit inline
  const [editId, setEditId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState("");

  // Delete
  const [deleting, setDeleting] = useState<string | null>(null);

  // Toast
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  function showToast(msg: string, ok = true) {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3000);
  }

  async function load() {
    setLoading(true);
    try {
      const r = await adminFetch(`${API}/admin/categories`);
      const d = await r.json();
      setCategories(Array.isArray(d) ? d : (d.items ?? []));
    } catch {
      showToast("Không thể tải danh mục", false);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function handleAdd() {
    const name = addName.trim();
    if (!name) { setAddError("Tên không được để trống"); return; }
    setAddLoading(true);
    setAddError("");
    try {
      const r = await adminFetch(`${API}/admin/categories`, {
        method: "POST",
        body: JSON.stringify({ name }),
      });
      if (!r.ok) {
        const e = await r.json();
        setAddError(e.message ?? "Lỗi khi tạo danh mục");
        return;
      }
      setShowAdd(false);
      setAddName("");
      showToast("Thêm danh mục thành công");
      load();
    } catch {
      setAddError("Lỗi kết nối");
    } finally {
      setAddLoading(false);
    }
  }

  function startEdit(cat: Category) {
    setEditId(cat._id);
    setEditName(cat.name);
    setEditError("");
  }

  async function handleEdit() {
    if (!editId) return;
    const name = editName.trim();
    if (!name) { setEditError("Tên không được để trống"); return; }
    setEditLoading(true);
    setEditError("");
    try {
      const r = await adminFetch(`${API}/admin/categories/${editId}`, {
        method: "PATCH",
        body: JSON.stringify({ name }),
      });
      if (!r.ok) {
        const e = await r.json();
        setEditError(e.message ?? "Lỗi khi cập nhật");
        return;
      }
      setEditId(null);
      showToast("Cập nhật thành công");
      load();
    } catch {
      setEditError("Lỗi kết nối");
    } finally {
      setEditLoading(false);
    }
  }

  async function handleDelete(id: string, name: string) {
    if (!confirm(`Xóa danh mục "${name}"?`)) return;
    setDeleting(id);
    try {
      const r = await adminFetch(`${API}/admin/categories/${id}`, { method: "DELETE" });
      if (!r.ok) {
        const e = await r.json();
        showToast(e.message ?? "Không thể xóa danh mục", false);
        return;
      }
      showToast("Đã xóa danh mục");
      load();
    } catch {
      showToast("Lỗi kết nối", false);
    } finally {
      setDeleting(null);
    }
  }

  const filtered = categories.filter((c) =>
    c.name.toLowerCase().includes(search.toLowerCase()),
  );
  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const currentPage = Math.min(page, Math.max(totalPages, 1));
  const pageItems = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <div className="space-y-4">
      {/* Toast */}
      {toast && (
        <div
          className={`fixed top-4 right-4 z-50 px-4 py-2.5 rounded-lg text-white text-sm font-medium shadow-lg
            ${toast.ok ? "bg-success" : "bg-danger"}`}
        >
          {toast.msg}
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-secondary">Danh mục</h1>
        <button
          onClick={() => { setShowAdd(true); setAddName(""); setAddError(""); }}
          className="flex items-center gap-2 bg-primary hover:bg-primary-hover
                     text-white text-sm font-semibold px-4 py-2 rounded-control
                     transition-colors"
        >
          <Plus size={16} aria-hidden="true" /> Thêm danh mục
        </button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search
          size={16}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none"
          aria-hidden="true"
        />
        <input
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          placeholder="Tìm theo tên danh mục…"
          aria-label="Tìm kiếm danh mục"
          className="select-control pl-9"
        />
      </div>

      {/* Add modal */}
      {showAdd && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-sm p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-secondary">Thêm danh mục</h2>
              <button onClick={() => setShowAdd(false)} className="text-text-muted hover:text-secondary">
                <X size={18} />
              </button>
            </div>
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1">Tên danh mục</label>
              <input
                autoFocus
                value={addName}
                onChange={(e) => setAddName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAdd()}
                className="select-control w-full"
                placeholder="VD: Laptop Gaming"
              />
              {addError && <p className="text-danger text-xs mt-1">{addError}</p>}
              <p className="text-xs text-text-muted mt-1">Slug sẽ được tự động tạo từ tên.</p>
            </div>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setShowAdd(false)}
                className="px-4 py-2 text-sm rounded-control border border-border hover:bg-surface-muted transition-colors"
              >
                Hủy
              </button>
              <button
                onClick={handleAdd}
                disabled={addLoading}
                className="px-4 py-2 text-sm rounded-control bg-primary hover:bg-primary-hover text-white font-semibold transition-colors disabled:opacity-50"
              >
                {addLoading ? "Đang lưu…" : "Thêm"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="surface-card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-surface-muted text-text-secondary text-left border-b border-border">
            <tr>
              <th className="px-4 py-3 font-semibold">Tên danh mục</th>
              <th className="px-4 py-3 font-semibold">Slug</th>
              <th className="px-4 py-3 font-semibold text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {loading ? (
              <tr>
                <td colSpan={3} className="text-center py-10 text-text-muted">Đang tải…</td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={3} className="text-center py-10 text-text-muted">
                  {search ? "Không tìm thấy danh mục phù hợp" : "Chưa có danh mục nào"}
                </td>
              </tr>
            ) : (
              pageItems.map((cat) => (
                <tr key={cat._id} className="hover:bg-surface-muted transition-colors">
                  {/* Name cell — inline edit */}
                  <td className="px-4 py-3 font-medium text-secondary">
                    {editId === cat._id ? (
                      <div className="space-y-1">
                        <input
                          autoFocus
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          onKeyDown={(e) => { if (e.key === "Enter") handleEdit(); if (e.key === "Escape") setEditId(null); }}
                          className="select-control w-full max-w-xs"
                        />
                        {editError && <p className="text-danger text-xs">{editError}</p>}
                      </div>
                    ) : (
                      cat.name
                    )}
                  </td>

                  <td className="px-4 py-3 text-text-muted font-mono text-xs">{cat.slug}</td>

                  {/* Actions */}
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      {editId === cat._id ? (
                        <>
                          <button
                            onClick={handleEdit}
                            disabled={editLoading}
                            className="p-1.5 rounded-lg hover:bg-success/10 text-text-muted hover:text-success disabled:opacity-40 transition-colors"
                            aria-label="Lưu"
                          >
                            <Check size={15} />
                          </button>
                          <button
                            onClick={() => setEditId(null)}
                            className="p-1.5 rounded-lg hover:bg-surface-muted text-text-muted transition-colors"
                            aria-label="Hủy"
                          >
                            <X size={15} />
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            onClick={() => startEdit(cat)}
                            className="p-1.5 rounded-lg hover:bg-primary-soft text-text-muted hover:text-primary transition-colors"
                            aria-label={`Sửa ${cat.name}`}
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            onClick={() => handleDelete(cat._id, cat.name)}
                            disabled={deleting === cat._id}
                            className="p-1.5 rounded-lg hover:bg-danger/10 text-text-muted hover:text-danger disabled:opacity-40 transition-colors"
                            aria-label={`Xóa ${cat.name}`}
                          >
                            <Trash2 size={15} />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Pagination
        page={currentPage}
        totalPages={totalPages}
        total={filtered.length}
        itemLabel="danh mục"
        className="mt-0"
        onPageChange={setPage}
      />
    </div>
  );
}
