"use client";

import Link from "next/link";
import { useApp } from "@/components/providers";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

/** Chặn khu vực tài khoản khi chưa đăng nhập. Chờ nạp trạng thái từ trình duyệt để không nháy giao diện. */
export function RequireLogin({ children }: { children: React.ReactNode }) {
  const { user, hydrated } = useApp();
  if (!hydrated) return <div className="h-64 animate-pulse rounded-card bg-surface-muted" aria-busy="true"/>;
  if (!user) return <Card className="px-6 py-16 text-center"><h2 className="text-xl font-semibold tracking-tight text-secondary">Bạn cần đăng nhập</h2><p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-text-secondary">Đăng nhập để xem hồ sơ, địa chỉ giao hàng và lịch sử đơn hàng của bạn.</p><div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row"><Button asChild size="lg"><Link href="/login">Đăng nhập</Link></Button><Button asChild variant="outline" size="lg"><Link href="/register">Tạo tài khoản</Link></Button></div></Card>;
  return <>{children}</>;
}
