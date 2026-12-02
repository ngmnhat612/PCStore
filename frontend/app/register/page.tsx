"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { useApp } from "@/components/providers";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function RegisterPage() {
  const [name, setName] = useState(""); const [email, setEmail] = useState(""); const [address, setAddress] = useState(""); const { login, toast } = useApp(); const router = useRouter();
  function submit(event: React.FormEvent<HTMLFormElement>) { event.preventDefault(); login(email, name, address); toast("Tạo tài khoản demo thành công", "Hồ sơ mẫu đã được tạo trên trình duyệt."); router.push("/account/profile"); }
  return <AuthShell title="Tạo tài khoản PCStore" description="Đăng ký nhanh để theo dõi đơn hàng và quản lý địa chỉ giao hàng." footer={<>Đã có tài khoản? <Link href="/login" className="font-bold text-primary hover:underline">Đăng nhập</Link></>}>
    <form onSubmit={submit} className="space-y-4"><label className="block"><span className="field-label">Họ và tên</span><Input value={name} onChange={(event) => setName(event.target.value)} required placeholder="Nguyễn Văn A" autoComplete="name"/></label><label className="block"><span className="field-label">Email</span><Input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required placeholder="you@example.com" autoComplete="email"/></label><label className="block"><span className="field-label">Địa chỉ giao hàng</span><Input value={address} onChange={(event) => setAddress(event.target.value)} required placeholder="Số nhà, đường, phường/xã..." autoComplete="street-address"/></label><Button type="submit" size="lg" className="w-full">Tạo tài khoản</Button></form><p className="mt-4 text-center text-[11px] leading-5 text-text-muted">Theo yêu cầu dự án, biểu mẫu đăng ký chỉ gồm email, họ tên và địa chỉ giao hàng. Quy trình thiết lập thông tin đăng nhập sẽ do backend xác định.</p>
  </AuthShell>;
}
