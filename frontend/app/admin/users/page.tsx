"use client";

import { useEffect, useState } from "react";
import { adminFetch } from "@/lib/admin-auth";
import { Search, Ban, CheckCircle } from "lucide-react";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost/api";

interface User {
  _id: string;
  full_name: string;
  email: string;
  phone: string;
  loyalty_points: number;
  is_banned: boolean;
  created_at: string;
}

export default function UsersPage() {
  const [users, setUsers]     = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch]   = useState("");
  const [working, setWorking] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    const r = await adminFetch(`${API}/admin/users?limit=100`);
    const d = await r.json();
    setUsers(Array.isArray(d) ? d : (d.data ?? []));
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  async function toggleBan(user: User) {
    const action = user.is_banned ? "unban" : "ban";
    if (!confirm(`${user.is_banned ? "Bỏ chặn" : "Chặn"} tài khoản "${user.email}"?`)) return;
    setWorking(user._id);
    await adminFetch(`${API}/admin/users/${user._id}/${action}`, { method: "PATCH" });
    setWorking(null);
    load();
  }

  const filtered = users.filter(
    (u) =>
      u.full_name.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-secondary">Người dùng</h1>

      <div className="relative">
        <Search
          size={16}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none"
          aria-hidden="true"
        />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Tìm theo tên hoặc email…"
          aria-label="Tìm kiếm người dùng"
          className="select-control pl-9"
        />
      </div>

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
              <tr>
                <td colSpan={6} className="text-center py-10 text-text-muted">Đang tải…</td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="text-center py-10 text-text-muted">Không có dữ liệu</td>
              </tr>
            ) : (
              filtered.map((u) => (
                <tr key={u._id} className="hover:bg-surface-muted transition-colors">
                  <td className="px-4 py-3 font-medium text-secondary">{u.full_name}</td>
                  <td className="px-4 py-3 text-text-secondary">{u.email}</td>
                  <td className="px-4 py-3 text-text-secondary">{u.phone || "—"}</td>
                  <td className="px-4 py-3 text-text-secondary tabular-nums">{u.loyalty_points}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-semibold
                      ${u.is_banned
                        ? "bg-danger/10 text-danger"
                        : "bg-success/10 text-success"}`}>
                      {u.is_banned ? "Đã chặn" : "Hoạt động"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => toggleBan(u)}
                      disabled={working === u._id}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-control
                        text-xs font-semibold transition-colors disabled:opacity-40 ml-auto
                        ${u.is_banned
                          ? "bg-success/10 text-success hover:bg-success/20"
                          : "bg-danger/10 text-danger hover:bg-danger/20"}`}
                    >
                      {u.is_banned
                        ? <><CheckCircle size={13} aria-hidden="true" /> Bỏ chặn</>
                        : <><Ban size={13} aria-hidden="true" /> Chặn</>}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
