"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useApp } from "@/components/providers";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default function ProfilePage() {
  const { user, login, toast } = useApp();
  const [name, setName] = useState(user?.name || "Khách hàng PCStore");
  const [email, setEmail] = useState(user?.email || "customer@example.com");
  const [phone, setPhone] = useState(user?.phone || "");
  useEffect(() => { if (user) { setName(user.name); setEmail(user.email); setPhone(user.phone || ""); } }, [user]);
  function save(event: React.FormEvent<HTMLFormElement>) { event.preventDefault(); login(email, name, user?.address, phone); toast("Đã cập nhật hồ sơ demo", "Dữ liệu mẫu đang lưu trong trình duyệt."); }
  return <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_250px]"><div><Card className="p-5 sm:p-6"><div className="mb-5 flex items-center gap-3"><div className="flex h-11 w-11 items-center justify-center rounded-full bg-secondary text-base font-semibold text-white" aria-hidden="true">{(name.trim()[0] || "K").toUpperCase()}</div><div><h2 className="font-semibold text-secondary">Thông tin cá nhân</h2><p className="text-xs text-text-muted">Cập nhật thông tin tài khoản của bạn.</p></div></div><form onSubmit={save} className="max-w-xl space-y-4"><label className="block"><span className="field-label">Họ và tên</span><Input value={name} onChange={(event) => setName(event.target.value)} required/></label><label className="block"><span className="field-label">Email</span><Input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required/></label><div><label className="block"><span className="field-label">Số điện thoại</span><Input type="tel" inputMode="tel" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="Chưa cập nhật" autoComplete="tel"/></label></div><Button type="submit">Lưu thay đổi</Button></form><p className="mt-4 text-xs text-text-muted">Thông tin tài khoản trong bản này đang lưu demo phía trình duyệt; sẽ chuyển sang API User/Profile khi backend sẵn sàng.</p></Card></div><div className="space-y-4"><Card className="p-5"><p className="text-sm font-semibold text-secondary">Điểm tích lũy</p><p className="price mt-4 text-4xl text-primary">{user?.points ?? 100}<span className="ml-1 text-sm font-semibold text-text-muted">điểm</span></p><p className="mt-1 text-xs text-text-muted">Giá trị quy đổi demo: {new Intl.NumberFormat("vi-VN").format((user?.points ?? 100) * 1000)}đ</p><Badge variant="success" className="mt-3">Đang hoạt động</Badge></Card><Card className="p-5"><p className="text-sm font-semibold text-secondary">Bảo mật tài khoản</p><p className="mt-1 text-xs text-text-muted">Thay đổi mật khẩu định kỳ để bảo vệ tài khoản.</p><Button asChild variant="outline" className="mt-4 w-full"><Link href="/account/change-password">Đổi mật khẩu</Link></Button></Card></div></div>;
}
