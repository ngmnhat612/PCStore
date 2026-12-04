"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { useApp } from "@/components/providers";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiClient, ApiError } from "@/lib/api-client";

export default function RegisterPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  const { signIn } = useApp();
  const router = useRouter();

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrors([]);

    // Validate frontend-only: xác nhận mật khẩu
    if (password !== confirmPassword) {
      setErrors(["Mật khẩu xác nhận không khớp."]);
      return;
    }

    setLoading(true);
    try {
      const payload: Record<string, string> = { email, password, full_name: fullName };
      if (phone.trim()) payload.phone = phone.trim();

      const { data } = await apiClient.post<{
        access_token: string;
        refresh_token: string;
      }>("/auth/register", payload);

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

  return (
    <AuthShell
      title="Tạo tài khoản PCStore"
      description="Đăng ký nhanh để theo dõi đơn hàng và quản lý địa chỉ giao hàng."
      footer={<>Đã có tài khoản? <Link href="/login" className="font-bold text-primary hover:underline">Đăng nhập</Link></>}
    >
      <form onSubmit={submit} className="space-y-4">
        {/* Họ tên */}
        <div>
          <label htmlFor="reg-name" className="field-label">Họ và tên</label>
          <Input
            id="reg-name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
            placeholder="Nguyễn Văn A"
            autoComplete="name"
            disabled={loading}
          />
        </div>

        {/* Email */}
        <div>
          <label htmlFor="reg-email" className="field-label">Email</label>
          <Input
            id="reg-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            placeholder="you@example.com"
            autoComplete="email"
            disabled={loading}
          />
        </div>

        {/* Số điện thoại (tùy chọn) */}
        <div>
          <label htmlFor="reg-phone" className="field-label">
            Số điện thoại <span className="font-normal text-text-muted">(tùy chọn)</span>
          </label>
          <Input
            id="reg-phone"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="0901234567"
            autoComplete="tel"
            disabled={loading}
          />
        </div>

        {/* Mật khẩu */}
        <div>
          <label htmlFor="reg-password" className="field-label">Mật khẩu</label>
          <div className="relative">
            <Input
              id="reg-password"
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
              aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
            >
              {showPassword ? "Ẩn" : "Hiện"}
            </button>
          </div>
        </div>

        {/* Xác nhận mật khẩu — chỉ kiểm tra ở FE */}
        <div>
          <label htmlFor="reg-confirm" className="field-label">Xác nhận mật khẩu</label>
          <Input
            id="reg-confirm"
            type={showPassword ? "text" : "password"}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            className="pr-16"
            placeholder="Nhập lại mật khẩu"
            autoComplete="new-password"
            disabled={loading}
          />
        </div>

        {/* Lỗi từ Backend hoặc FE */}
        {errors.length > 0 && (
          <div className="rounded-lg border border-danger/30 bg-danger/5 px-4 py-3">
            {errors.map((msg, i) => (
              <p key={i} className="text-sm text-danger">{msg}</p>
            ))}
          </div>
        )}

        <Button type="submit" size="lg" className="w-full" disabled={loading}>
          {loading ? "Đang tạo tài khoản…" : "Tạo tài khoản"}
        </Button>
      </form>
    </AuthShell>
  );
}
