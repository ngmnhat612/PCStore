"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/account/profile", label: "Hồ sơ cá nhân" },
  { href: "/account/change-password", label: "Đổi mật khẩu" },
  { href: "/account/addresses", label: "Địa chỉ giao hàng" },
  { href: "/account/orders", label: "Lịch sử đơn hàng" }
];

export function AccountNav() {
  const pathname = usePathname();
  return <nav aria-label="Menu tài khoản" className="flex gap-1 overflow-x-auto rounded-card border border-border bg-white p-1.5 lg:flex-col lg:overflow-visible">{links.map((link) => { const active = pathname === link.href || (link.href === "/account/orders" && pathname.startsWith("/account/orders/")); return <Link key={link.href} href={link.href} aria-current={active ? "page" : undefined} className={`whitespace-nowrap rounded-lg px-3.5 py-2.5 text-sm font-medium transition ${active ? "bg-secondary text-white" : "text-text-secondary hover:bg-surface-muted hover:text-secondary"}`}>{link.label}</Link>; })}<div className="my-1 hidden border-t border-border lg:block"/><Link href="/products" className="whitespace-nowrap rounded-lg px-3.5 py-2.5 text-sm font-medium text-text-secondary transition hover:bg-surface-muted hover:text-secondary">Tiếp tục mua sắm</Link></nav>;
}
