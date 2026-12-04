"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { saveAdminToken } from "@/lib/admin-auth";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw]     = useState(false);
  const [error, setError]       = useState("");
  const [loading, setLoading]   = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch(`${API}/admin/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.message ?? "Sai email hoặc mật khẩu");
      }
      const { access_token, admin } = await res.json();
      saveAdminToken(access_token, admin);
      router.push("/admin/dashboard");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    // bg-background + căn giữa — đồng bộ với AuthShell của customer
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <div className="surface-card w-full max-w-sm p-8">
        {/* Logo — cùng style với site-header */}
        <div className="mb-6 text-center">
          <span className="text-2xl font-extrabold tracking-tight text-secondary">
            PC<span className="text-primary">STORE</span>
          </span>
          <p className="mt-1 text-sm text-text-muted">Trang quản trị</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="admin-email" className="field-label">
              Email
            </label>
            <input
              id="admin-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="admin@pcstore.vn"
              autoComplete="email"
              className="select-control"
            />
          </div>

          <div>
            <label htmlFor="admin-password" className="field-label">
              Mật khẩu
            </label>
            <div className="relative">
              <input
                id="admin-password"
                type={showPw ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="••••••••"
                autoComplete="current-password"
                className="select-control pr-16"
              />
              <button
                type="button"
                onClick={() => setShowPw(!showPw)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold
                           text-text-secondary hover:text-primary transition-colors"
                aria-label={showPw ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
              >
                {showPw ? "Ẩn" : "Hiện"}
              </button>
            </div>
          </div>

          {/* Error — đồng bộ màu danger của design system */}
          {error && (
            <p className="rounded-control bg-danger/5 border border-danger/20
                          px-3 py-2 text-sm text-danger" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-control bg-primary hover:bg-primary-hover
                       disabled:opacity-60 text-white font-semibold py-2.5 text-sm
                       transition-colors"
          >
            {loading ? "Đang xử lý…" : "Đăng nhập"}
          </button>
        </form>
      </div>
    </div>
  );
}
