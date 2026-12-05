"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { useApp } from "@/components/providers";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiClient, API_URL, ApiError } from "@/lib/api-client";

const OAUTH_ERROR_MESSAGES: Record<string, string> = {
  google_not_configured: "Đăng nhập Google chưa được bật trên hệ thống.",
  google_failed: "Đăng nhập Google thất bại. Vui lòng thử lại.",
  banned: "Tài khoản của bạn đã bị khóa.",
};

function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  const { signIn } = useApp();
  const router = useRouter();
  const searchParams = useSearchParams();

  // Lỗi trả về từ OAuth callback (?error=...)
  const oauthError = searchParams.get("error");
  const oauthErrorMsg =
    oauthError && oauthError !== "google_cancelled"
      ? (OAUTH_ERROR_MESSAGES[oauthError] ?? "Đăng nhập Google thất bại. Vui lòng thử lại.")
      : null;

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrors([]);
    setLoading(true);
    try {
      const { data } = await apiClient.post<{
        access_token: string;
        refresh_token: string;
      }>("/auth/login", { email, password });
      await signIn(data.access_token, data.refresh_token);
      router.push("/account/profile");
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.messages);
      } else {
        setErrors(["Không kết nối được máy chủ. Vui lòng thử lại."]);
      }
    } finally {
      setLoading(false);
    }
  }

  function handleGoogle() {
    // Điều hướng trình duyệt thực sự — không dùng fetch
    window.location.href = `${API_URL}/auth/google`;
  }

  return (
    <AuthShell
      title="Chào mừng trở lại"
      description="Đăng nhập để quản lý tài khoản và đơn hàng của bạn."
      footer={<>Chưa có tài khoản? <Link href="/register" className="font-bold text-primary hover:underline">Đăng ký ngay</Link></>}
    >
      <form onSubmit={submit} className="space-y-4">
        {/* Email */}
        <div>
          <label htmlFor="login-email" className="field-label">Email</label>
          <Input
            id="login-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            placeholder="you@example.com"
            autoComplete="email"
            disabled={loading}
          />
        </div>

        {/* Password */}
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="login-password" className="text-[13px] font-semibold text-secondary">Mật khẩu</label>
            <Link href="/forgot-password" className="text-xs font-semibold text-primary hover:underline">Quên mật khẩu?</Link>
          </div>
          <div className="relative">
            <Input
              id="login-password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="pr-16"
              required
              placeholder="Nhập mật khẩu"
              autoComplete="current-password"
              disabled={loading}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-text-secondary hover:text-primary"
              aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
            >
              {showPassword ? "Ẩn" : "Hiện"}
            </button>
          </div>
        </div>

        {/* Lỗi từ Backend */}
        {errors.length > 0 && (
          <div className="rounded-lg border border-danger/30 bg-danger/5 px-4 py-3">
            {errors.map((msg, i) => (
              <p key={i} className="text-sm text-danger">{msg}</p>
            ))}
          </div>
        )}

        <Button type="submit" className="w-full" size="lg" disabled={loading}>
          {loading ? "Đang đăng nhập…" : "Đăng nhập"}
        </Button>
      </form>

      {/* Lỗi OAuth Google (hiển thị bên dưới form, trên nút Google) */}
      {oauthErrorMsg && (
        <div className="mt-4 rounded-lg border border-danger/30 bg-danger/5 px-4 py-3">
          <p className="text-sm text-danger">{oauthErrorMsg}</p>
        </div>
      )}

      <div className="my-5 flex items-center gap-3 text-xs text-text-muted">
        <span className="h-px flex-1 bg-border" />HOẶC<span className="h-px flex-1 bg-border" />
      </div>

      <Button variant="outline" size="lg" className="w-full" type="button" onClick={handleGoogle}>
        Tiếp tục với Google
      </Button>
    </AuthShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}