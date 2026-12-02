"use client";

import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useApp } from "@/components/providers";

export default function ChangePasswordPage() {
  const [current, setCurrent] = useState(""); const [next, setNext] = useState(""); const [confirm, setConfirm] = useState(""); const { toast } = useApp();
  function submit(event: React.FormEvent<HTMLFormElement>) { event.preventDefault(); if (next !== confirm) { toast("Mật khẩu xác nhận không khớp", "Vui lòng kiểm tra lại.", "error"); return; } toast("Biểu mẫu hợp lệ", "Cần kết nối API đổi mật khẩu để lưu thay đổi thật.", "info"); setCurrent(""); setNext(""); setConfirm(""); }
  return <Card className="max-w-2xl p-5 sm:p-6"><div className="mb-6"><div><h2 className="font-semibold text-secondary">Đổi mật khẩu</h2><p className="text-xs text-text-muted">Sử dụng mật khẩu mạnh và không chia sẻ với người khác.</p></div></div><form onSubmit={submit} className="max-w-lg space-y-4"><label className="block"><span className="field-label">Mật khẩu hiện tại</span><Input type="password" value={current} onChange={(event) => setCurrent(event.target.value)} required autoComplete="current-password"/></label><label className="block"><span className="field-label">Mật khẩu mới</span><Input type="password" value={next} onChange={(event) => setNext(event.target.value)} required minLength={8} autoComplete="new-password"/></label><label className="block"><span className="field-label">Xác nhận mật khẩu mới</span><Input type="password" value={confirm} onChange={(event) => setConfirm(event.target.value)} required minLength={8} autoComplete="new-password"/></label><Button type="submit">Cập nhật mật khẩu</Button></form><p className="mt-4 text-xs text-text-muted">Chưa lưu mật khẩu thật trong scaffold; cần tích hợp endpoint bảo mật từ backend.</p></Card>;
}
