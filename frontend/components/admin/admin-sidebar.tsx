"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  FolderOpen,
  Warehouse,
  Users,
  ShoppingCart,
  Tag,
  LogOut,
} from "lucide-react";
import { clearAdminAuth, getAdminUser } from "@/lib/admin-auth";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/admin/dashboard", label: "Dashboard",     icon: LayoutDashboard },
  { href: "/admin/products",    label: "Sản phẩm",    icon: Package },
  { href: "/admin/categories", label: "Danh mục",     icon: FolderOpen },
  { href: "/admin/inventory",  label: "Tồn kho",      icon: Warehouse },
  { href: "/admin/users",      label: "Người dùng",   icon: Users },
  { href: "/admin/orders",    label: "Đơn hàng",      icon: ShoppingCart },
  { href: "/admin/coupons",   label: "Mã giảm giá",   icon: Tag },
];

export function AdminSidebar() {
  const pathname = usePathname();
  const router   = useRouter();
  const user     = getAdminUser();

  function logout() {
    clearAdminAuth();
    router.push("/admin/login");
  }

  return (
    <aside className="w-60 h-screen sticky top-0 bg-secondary text-white flex flex-col overflow-hidden">
      {/* Logo */}
      <div className="px-6 py-5 border-b border-white/10 flex-shrink-0">
        <span className="text-lg font-extrabold tracking-tight">
          PC<span className="text-primary">STORE</span>{" "}
          <span className="text-sm font-medium text-white/50">Admin</span>
        </span>
      </div>

      {/* Nav — scrollable if many items */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto" aria-label="Điều hướng quản trị">
        {NAV.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
              pathname.startsWith(href)
                ? "bg-primary text-white"
                : "text-white/70 hover:bg-white/10 hover:text-white",
            )}
          >
            <Icon size={18} aria-hidden="true" />
            {label}
          </Link>
        ))}
      </nav>

      {/* User + logout — pinned to footer */}
      <div className="px-4 py-4 border-t border-white/10 flex-shrink-0">
        <p className="text-xs text-white/40 truncate mb-2.5">{user?.email}</p>
        <button
          onClick={logout}
          className="flex items-center gap-2 text-sm text-white/70
                     hover:text-white transition-colors"
        >
          <LogOut size={16} aria-hidden="true" /> Đăng xuất
        </button>
      </div>
    </aside>
  );
}