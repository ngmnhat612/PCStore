"use client";

import Link from "next/link";
import { useState } from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useApp } from "@/components/providers";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState(""); const [sent, setSent] = useState(false); const { toast } = useApp();
  function submit(event: React.FormEvent<HTMLFormElement>) { event.preventDefault(); setSent(true); toast("Đã ghi nhận yêu cầu", "Backend cần gửi email khôi phục mật khẩu trong môi trường tích hợp.", "info"); }
  return <AuthShell title="Khôi phục mật khẩu" description="Nhập email đã đăng ký để nhận hướng dẫn đặt lại mật khẩu." footer={<Link href="/login" className="font-bold text-primary hover:underline">Quay lại đăng nhập</Link>}>
    <form onSubmit={submit} className="space-y-4"><label htmlFor="forgot-email" className="field-label">Địa chỉ email</label><div><Input id="forgot-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required placeholder="you@example.com"/></div><Button className="w-full" size="lg">Gửi hướng dẫn</Button>{sent && <div className="rounded-lg bg-success-soft p-3.5 text-sm text-green-800">Yêu cầu demo đã được ghi nhận. Kiểm tra email thật sẽ hoạt động sau khi kết nối dịch vụ backend.</div>}</form><p className="mt-4 text-center text-[11px] text-text-muted">Trang đặt lại mật khẩu: <Link href="/reset-password" className="font-semibold text-primary">Mở giao diện Reset Password</Link></p>
  </AuthShell>;
}
