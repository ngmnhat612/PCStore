"use client";

import Link from "next/link";
import { useState } from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useApp } from "@/components/providers";

export default function ResetPasswordPage() {
  const [password, setPassword] = useState(""); const [confirm, setConfirm] = useState(""); const [done, setDone] = useState(false); const { toast } = useApp();
  function submit(event: React.FormEvent<HTMLFormElement>) { event.preventDefault(); if (password !== confirm) { toast("Mật khẩu xác nhận không khớp", "Vui lòng nhập lại.", "error"); return; } setDone(true); toast("Đã kiểm tra biểu mẫu", "Cần xác thực token khôi phục ở backend để đổi mật khẩu thật.", "info"); }
  return <AuthShell title="Đặt lại mật khẩu" description="Tạo mật khẩu mới cho tài khoản PCStore." footer={<Link href="/login" className="font-bold text-primary hover:underline">Quay lại đăng nhập</Link>}><form onSubmit={submit} className="space-y-4"><label className="block"><span className="field-label">Mật khẩu mới</span><Input type="password" minLength={6} required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Tối thiểu 6 ký tự"/></label><label className="block"><span className="field-label">Xác nhận mật khẩu</span><Input type="password" minLength={6} required value={confirm} onChange={(event) => setConfirm(event.target.value)} placeholder="Nhập lại mật khẩu mới"/></label><Button className="w-full" size="lg">Cập nhật mật khẩu</Button>{done && <p className="rounded-lg bg-success-soft p-3.5 text-sm text-green-800">Giao diện đã hoàn tất kiểm tra dữ liệu. Chưa cập nhật mật khẩu trên server.</p>}</form></AuthShell>;
}
