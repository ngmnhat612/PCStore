"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiClient, ApiError } from "@/lib/api-client";

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const [token, setToken] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  useEffect(() => {
    // Thiếu token => "" để hiện màn hình "Link không hợp lệ"
    setToken(searchParams.get("token") ?? "");
  }, [searchParams]);

  // Token thiếu
  if (token === "") {
    return (
      <AuthShell
        title="Link không hợp lệ"
        description="Không tìm thấy token đặt lại mật khẩu trong đường dẫn."
        footer={<Link href="/forgot-password" className="font-bold text-primary hover:underline">Yêu cầu link mới</Link>}
      >
        <div className="rounded-lg border border-danger/30 bg-danger/5 px-5 py-6 text-center">
          <p className="text-sm text-danger">Link không hợp lệ hoặc đã hết hạn.</p>
          <p className="mt-2 text-sm text-text-secondary">Vui lòng yêu cầu gửi lại email khôi phục mật khẩu.</p>
        </div>
      </AuthShell>
    );
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrors([]);

    if (password !== confirm) {
      setErrors(["Mật khẩu xác nhận không khớp."]);
      return;
    }
    if (!token) {
      setErrors(["Thiếu token. Vui lòng mở lại link trong email."]);
      return;
    }

    setLoading(true);
    try {
      await apiClient.post("/auth/reset-password", {
        token,
        new_password: password,
      });
      setDone(true);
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

  return (
    <AuthShell
      title="Đặt lại mật khẩu"
      description="Tạo mật khẩu mới cho tài khoản PCStore."
      footer={<Link href="/login" className="font-bold text-primary hover:underline">Quay lại đăng nhập</Link>}
    >
      {done ? (
        <div className="rounded-lg border border-success/30 bg-success/5 px-5 py-6 text-center">
          <p className="text-sm font-semibold text-secondary">Đặt lại mật khẩu thành công!</p>
          <p className="mt-2 text-sm text-text-secondary">Bạn có thể đăng nhập bằng mật khẩu mới.</p>
          <Link
            href="/login"
            className="mt-4 inline-block rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90"
          >
            Đăng nhập ngay
          </Link>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          {/* Mật khẩu mới */}
          <div>
            <label htmlFor="rp-password" className="field-label">Mật khẩu mới</label>
            <div className="relative">
              <Input
                id="rp-password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={8}
                className="pr-16"
                placeholder="Tối thiểu 8 ký tự, có chữ và số"
                autoComplete="new-password"
                disabled={loading}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-text-secondary hover:text-primary"
              >
                {showPassword ? "Ẩn" : "Hiện"}
              </button>
            </div>
          </div>

          {/* Xác nhận mật khẩu */}
          <div>
            <label htmlFor="rp-confirm" className="field-label">Xác nhận mật khẩu mới</label>
            <Input
              id="rp-confirm"
              type={showPassword ? "text" : "password"}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              required
              minLength={8}
              placeholder="Nhập lại mật khẩu mới"
              autoComplete="new-password"
              disabled={loading}
            />
          </div>

          {errors.length > 0 && (
            <div className="rounded-lg border border-danger/30 bg-danger/5 px-4 py-3">
              {errors.map((msg, i) => (
                <p key={i} className="text-sm text-danger">{msg}</p>
              ))}
              {errors.some((m) => m.includes("hết hạn") || m.includes("không hợp lệ")) && (
                <Link href="/forgot-password" className="mt-2 inline-block text-sm font-semibold text-primary hover:underline">
                  Yêu cầu link mới
                </Link>
              )}
            </div>
          )}

          <Button className="w-full" size="lg" disabled={loading}>
            {loading ? "Đang cập nhật…" : "Cập nhật mật khẩu"}
          </Button>
        </form>
      )}
    </AuthShell>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={null}>
      <ResetPasswordForm />
    </Suspense>
  );
}
