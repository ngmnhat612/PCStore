"use client";

import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useApp } from "@/components/providers";
import { apiClient, ApiError } from "@/lib/api-client";

interface ProfileMini {
  provider: string | null;
  password_set: boolean; // dựa vào thông tin trả về
}

export default function ChangePasswordPage() {
  const { toast } = useApp();

  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  // Kiểm tra provider để hiển thị cảnh báo tài khoản Google
  const [provider, setProvider] = useState<string | null>(null);
  const [checkingProvider, setCheckingProvider] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data } = await apiClient.get<{ provider: string | null }>("/users/me");
        if (!cancelled) setProvider(data.provider);
      } catch {
        // lỗi mạng — vẫn cho submit, Backend sẽ trả lỗi phù hợp
      } finally {
        if (!cancelled) setCheckingProvider(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrors([]);

    // Validate frontend
    if (next !== confirm) {
      setErrors(["Mật khẩu xác nhận không khớp."]);
      return;
    }
    if (next === current) {
      setErrors(["Mật khẩu mới phải khác mật khẩu hiện tại."]);
      return;
    }
    if (!/(?=.*[A-Za-z])(?=.*\d)/.test(next)) {
      setErrors(["Mật khẩu phải có cả chữ và số."]);
      return;
    }

    setLoading(true);
    try {
      await apiClient.patch("/users/me/password", {
        current_password: current,
        new_password: next,
      });
      toast("Đổi mật khẩu thành công", "Vui lòng đăng nhập lại bằng mật khẩu mới nếu cần.");
      setCurrent("");
      setNext("");
      setConfirm("");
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
    <Card className="max-w-2xl p-5 sm:p-6">
      <div className="mb-6">
        <h2 className="font-semibold text-secondary">Đổi mật khẩu</h2>
        <p className="text-xs text-text-muted">Sử dụng mật khẩu mạnh và không chia sẻ với người khác.</p>
      </div>

      {/* Thông báo tài khoản Google chưa có mật khẩu */}
      {!checkingProvider && provider === "google" && (
        <div className="mb-5 rounded-lg border border-info/30 bg-info/5 px-4 py-4">
          <p className="text-sm font-semibold text-secondary">Tài khoản đăng nhập qua Google</p>
          <p className="mt-1 text-sm text-text-secondary">
            Tài khoản này chưa có mật khẩu. Bạn vẫn có thể thử đặt mật khẩu mới bên dưới —
            trường "Mật khẩu hiện tại" có thể để bất kỳ giá trị nào nhưng Backend sẽ từ chối
            cho đến khi hỗ trợ tạo mật khẩu lần đầu được triển khai.
          </p>
          <p className="mt-2 text-xs text-text-muted">
            Nếu cần đặt mật khẩu cho tài khoản Google, vui lòng liên hệ hỗ trợ.
          </p>
        </div>
      )}

      {checkingProvider ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => <div key={i} className="h-10 animate-pulse rounded-lg bg-surface-muted" />)}
        </div>
      ) : (
        <form onSubmit={submit} className="max-w-lg space-y-4">
          {/* Mật khẩu hiện tại */}
          <div>
            <label htmlFor="cp-current" className="field-label">Mật khẩu hiện tại</label>
            <Input
              id="cp-current"
              type={showPasswords ? "text" : "password"}
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
              required
              autoComplete="current-password"
              disabled={loading}
            />
          </div>

          {/* Mật khẩu mới */}
          <div>
            <label htmlFor="cp-new" className="field-label">Mật khẩu mới</label>
            <Input
              id="cp-new"
              type={showPasswords ? "text" : "password"}
              value={next}
              onChange={(e) => setNext(e.target.value)}
              required
              minLength={8}
              placeholder="Tối thiểu 8 ký tự, có chữ và số"
              autoComplete="new-password"
              disabled={loading}
            />
          </div>

          {/* Xác nhận mật khẩu */}
          <div>
            <label htmlFor="cp-confirm" className="field-label">Xác nhận mật khẩu mới</label>
            <Input
              id="cp-confirm"
              type={showPasswords ? "text" : "password"}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              required
              minLength={8}
              autoComplete="new-password"
              disabled={loading}
            />
          </div>

          {/* Toggle hiện/ẩn */}
          <label className="flex cursor-pointer items-center gap-2 text-xs text-text-secondary">
            <input
              type="checkbox"
              checked={showPasswords}
              onChange={(e) => setShowPasswords(e.target.checked)}
              className="rounded"
            />
            Hiện mật khẩu
          </label>

          {/* Lỗi */}
          {errors.length > 0 && (
            <div className="rounded-lg border border-danger/30 bg-danger/5 px-4 py-3">
              {errors.map((msg, i) => (
                <p key={i} className="text-sm text-danger">{msg}</p>
              ))}
            </div>
          )}

          <Button type="submit" disabled={loading}>
            {loading ? "Đang cập nhật…" : "Cập nhật mật khẩu"}
          </Button>
        </form>
      )}
    </Card>
  );
}
