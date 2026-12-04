"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useApp } from "@/components/providers";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { apiClient, ApiError } from "@/lib/api-client";

interface ProfileData {
  full_name: string;
  email: string;
  phone: string | null;
  loyalty_points: number;
  provider: string | null;
}

export default function ProfilePage() {
  const { user, refreshUser, toast } = useApp();

  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  // Tải profile từ Backend
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data } = await apiClient.get<ProfileData>("/users/me");
        if (cancelled) return;
        setProfile(data);
        setFullName(data.full_name ?? "");
        setPhone(data.phone ?? "");
      } catch {
        // 401 → interceptor + AUTH_EXPIRED_EVENT xử lý
      } finally {
        if (!cancelled) setLoadingProfile(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrors([]);
    setSaving(true);
    try {
      const payload: { full_name?: string; phone?: string } = {};
      if (fullName.trim()) payload.full_name = fullName.trim();
      if (phone.trim()) payload.phone = phone.trim();

      const { data } = await apiClient.patch<ProfileData>("/users/me", payload);
      setProfile(data);
      setFullName(data.full_name ?? "");
      setPhone(data.phone ?? "");
      // Đồng bộ state dùng chung trong AppProviders
      await refreshUser();
      toast("Cập nhật hồ sơ thành công");
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.messages);
      } else {
        setErrors(["Không kết nối được máy chủ. Vui lòng thử lại."]);
      }
    } finally {
      setSaving(false);
    }
  }

  const displayName = profile?.full_name ?? user?.name ?? "";
  const initial = (displayName.trim()[0] ?? "K").toUpperCase();

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_250px]">
      {/* Form thông tin */}
      <div>
        <Card className="p-5 sm:p-6">
          <div className="mb-5 flex items-center gap-3">
            <div
              className="flex h-11 w-11 items-center justify-center rounded-full bg-secondary text-base font-semibold text-white"
              aria-hidden="true"
            >
              {initial}
            </div>
            <div>
              <h2 className="font-semibold text-secondary">Thông tin cá nhân</h2>
              <p className="text-xs text-text-muted">Cập nhật thông tin tài khoản của bạn.</p>
            </div>
          </div>

          {loadingProfile ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-10 animate-pulse rounded-lg bg-surface-muted" />
              ))}
            </div>
          ) : (
            <form onSubmit={save} className="max-w-xl space-y-4">
              {/* Họ tên */}
              <div>
                <label htmlFor="pf-name" className="field-label">Họ và tên</label>
                <Input
                  id="pf-name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                  disabled={saving}
                />
              </div>

              {/* Email — chỉ đọc */}
              <div>
                <label htmlFor="pf-email" className="field-label">Email</label>
                <Input
                  id="pf-email"
                  type="email"
                  value={profile?.email ?? ""}
                  readOnly
                  className="cursor-not-allowed opacity-60"
                />
                <p className="mt-1 text-xs text-text-muted">Email không thể thay đổi.</p>
              </div>

              {/* Số điện thoại */}
              <div>
                <label htmlFor="pf-phone" className="field-label">Số điện thoại</label>
                <Input
                  id="pf-phone"
                  type="tel"
                  inputMode="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Chưa cập nhật"
                  autoComplete="tel"
                  disabled={saving}
                />
              </div>

              {errors.length > 0 && (
                <div className="rounded-lg border border-danger/30 bg-danger/5 px-4 py-3">
                  {errors.map((msg, i) => (
                    <p key={i} className="text-sm text-danger">{msg}</p>
                  ))}
                </div>
              )}

              <Button type="submit" disabled={saving}>
                {saving ? "Đang lưu…" : "Lưu thay đổi"}
              </Button>
            </form>
          )}
        </Card>
      </div>

      {/* Sidebar */}
      <div className="space-y-4">
        <Card className="p-5">
          <p className="text-sm font-semibold text-secondary">Điểm tích lũy</p>
          <p className="price mt-4 text-4xl text-primary">
            {profile?.loyalty_points ?? user?.points ?? 0}
            <span className="ml-1 text-sm font-semibold text-text-muted">điểm</span>
          </p>
          <p className="mt-1 text-xs text-text-muted">
            Giá trị quy đổi:{" "}
            {new Intl.NumberFormat("vi-VN").format((profile?.loyalty_points ?? user?.points ?? 0) * 1000)}đ
          </p>
          <Badge variant="success" className="mt-3">Đang hoạt động</Badge>
        </Card>

        <Card className="p-5">
          <p className="text-sm font-semibold text-secondary">Bảo mật tài khoản</p>
          <p className="mt-1 text-xs text-text-muted">Thay đổi mật khẩu định kỳ để bảo vệ tài khoản.</p>
          {profile?.provider === "google" && (
            <p className="mt-2 text-xs text-text-muted">
              Tài khoản đăng nhập qua Google.
            </p>
          )}
          <Button asChild variant="outline" className="mt-4 w-full">
            <Link href="/account/change-password">Đổi mật khẩu</Link>
          </Button>
        </Card>
      </div>
    </div>
  );
}
