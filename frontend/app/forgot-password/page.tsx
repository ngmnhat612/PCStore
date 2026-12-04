"use client";

import Link from "next/link";
import { useState } from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiClient, ApiError } from "@/lib/api-client";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrors([]);
    setLoading(true);
    try {
      await apiClient.post("/auth/forgot-password", { email });
      // Luôn hiển thị thông báo chung — không tiết lộ email có tồn tại hay không
      setSent(true);
    } catch (err) {
      if (err instanceof ApiError && err.status !== 0) {
        // Lỗi validation (email không đúng định dạng)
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
      title="Khôi phục mật khẩu"
      description="Nhập email đã đăng ký để nhận hướng dẫn đặt lại mật khẩu."
      footer={<Link href="/login" className="font-bold text-primary hover:underline">Quay lại đăng nhập</Link>}
    >
      {sent ? (
        <div className="rounded-lg border border-success/30 bg-success/5 px-5 py-6 text-center">
          <p className="text-sm font-semibold text-secondary">Kiểm tra hộp thư của bạn</p>
          <p className="mt-2 text-sm leading-6 text-text-secondary">
            Nếu email <span className="font-medium">{email}</span> đã đăng ký, chúng tôi đã gửi hướng dẫn đặt lại mật khẩu.
            Link có hiệu lực trong <span className="font-medium">15 phút</span>.
          </p>
          <p className="mt-3 text-xs text-text-muted">Không thấy email? Kiểm tra thư mục Spam hoặc thử lại.</p>
          <button
            type="button"
            onClick={() => { setSent(false); setEmail(""); }}
            className="mt-4 text-sm font-semibold text-primary hover:underline"
          >
            Gửi lại
          </button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label htmlFor="forgot-email" className="field-label">Địa chỉ email</label>
            <Input
              id="forgot-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="you@example.com"
              autoComplete="email"
              disabled={loading}
            />
          </div>

          {errors.length > 0 && (
            <div className="rounded-lg border border-danger/30 bg-danger/5 px-4 py-3">
              {errors.map((msg, i) => (
                <p key={i} className="text-sm text-danger">{msg}</p>
              ))}
            </div>
          )}

          <Button className="w-full" size="lg" disabled={loading}>
            {loading ? "Đang gửi…" : "Gửi hướng dẫn"}
          </Button>
        </form>
      )}
    </AuthShell>
  );
}
