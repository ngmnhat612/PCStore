"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { useApp } from "@/components/providers";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function LoginPage() {
  const [email, setEmail] = useState(""); const [password, setPassword] = useState(""); const [showPassword, setShowPassword] = useState(false);
  const { login, toast } = useApp(); const router = useRouter();
  function submit(event: React.FormEvent<HTMLFormElement>) { event.preventDefault(); login(email); toast("Đăng nhập demo thành công", "Đã tạo phiên người dùng mẫu trên trình duyệt."); router.push("/account/profile"); }
  return <AuthShell title="Chào mừng trở lại" description="Đăng nhập để quản lý tài khoản và đơn hàng của bạn." footer={<>Chưa có tài khoản? <Link href="/register" className="font-bold text-primary hover:underline">Đăng ký ngay</Link></>}>
    <form onSubmit={submit} className="space-y-4"><div><label htmlFor="login-email" className="field-label">Email</label><Input id="login-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required placeholder="you@example.com" autoComplete="email"/></div><div><div className="mb-1.5 flex items-center justify-between"><label htmlFor="login-password" className="text-[13px] font-semibold text-secondary">Mật khẩu</label><Link href="/forgot-password" className="text-xs font-semibold text-primary hover:underline">Quên mật khẩu?</Link></div><div className="relative"><Input id="login-password" type={showPassword ? "text" : "password"} value={password} onChange={(event) => setPassword(event.target.value)} className="pr-16" required minLength={6} placeholder="Nhập mật khẩu" autoComplete="current-password"/><button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-text-secondary hover:text-primary" aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}>{showPassword ? "Ẩn" : "Hiện"}</button></div></div><Button type="submit" className="w-full" size="lg">Đăng nhập</Button></form>
    <div className="my-5 flex items-center gap-3 text-xs text-text-muted"><span className="h-px flex-1 bg-border"/>HOẶC<span className="h-px flex-1 bg-border"/></div>
    <Button variant="outline" size="lg" className="w-full" onClick={() => toast("Google OAuth chưa được kết nối", "Backend cần cung cấp endpoint Passport/Google OAuth trước khi bật đăng nhập thật.", "info")}>Tiếp tục với Google</Button>
    <p className="mt-4 text-center text-[11px] leading-5 text-text-muted">Đây là luồng đăng nhập demo để kiểm tra UI. Cần tích hợp API xác thực và Google OAuth của backend trước khi triển khai.</p>
  </AuthShell>;
}
