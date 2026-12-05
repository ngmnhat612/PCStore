"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { useApp } from "@/components/providers";
import { useCategories } from "@/lib/api/hooks";

export function SiteHeader() {
  const { cartCount, user, logout } = useApp();
  const [query, setQuery] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const { data: categories = [], isLoading: catLoading } = useCategories();

  function search(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    router.push(`/products?q=${encodeURIComponent(query.trim())}`);
    setMobileOpen(false);
  }

  const navLink = (href: string) =>
    `relative py-3 text-[13px] font-medium transition hover:text-primary ${
      pathname === href || pathname.startsWith(`${href}/`)
        ? "text-primary after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:rounded-full after:bg-primary"
        : "text-text-secondary"
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-white/90 backdrop-blur-md">
      <div className="page-shell flex h-16 items-center gap-4 md:gap-8">
        <Link
          href="/"
          className="shrink-0 text-[22px] font-extrabold tracking-tight text-secondary"
          aria-label="PCStore trang chủ"
        >
          PC<span className="text-primary">STORE</span>
        </Link>

        <form onSubmit={search} className="hidden min-w-0 flex-1 md:block" role="search">
          <div className="mx-auto flex h-10 max-w-xl items-center rounded-full bg-surface-muted pl-5 pr-1 ring-1 ring-transparent transition focus-within:bg-white focus-within:ring-2 focus-within:ring-primary/30">
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Tìm theo tên sản phẩm hoặc từ khóa: laptop, CPU, GPU, RAM..."
              className="h-full min-w-0 flex-1 bg-transparent text-sm outline-none focus-visible:outline-none placeholder:text-text-muted"
              aria-label="Tìm kiếm sản phẩm"
            />
            <button className="h-8 rounded-full bg-secondary px-4 text-xs font-semibold text-white transition hover:bg-primary">
              Tìm kiếm
            </button>
          </div>
        </form>

        <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
          <div className="group relative hidden sm:block">
            <Link
              href={user ? "/account/profile" : "/login"}
              className="flex h-10 items-center rounded-lg px-3 text-[13px] font-medium text-secondary transition hover:bg-surface-muted"
            >
              {user ? <span className="max-w-28 truncate">{user.name}</span> : "Đăng nhập"}
            </Link>
            <div className="invisible absolute right-0 top-full z-50 w-52 pt-1 opacity-0 transition group-hover:visible group-hover:opacity-100">
              <div className="rounded-xl border border-border bg-white p-1.5 shadow-lift">
                {user ? (
                  <>
                    <Link href="/account/profile" className="block rounded-lg px-3 py-2 text-sm hover:bg-surface-muted">
                      Hồ sơ cá nhân
                    </Link>
                    <Link href="/account/orders" className="block rounded-lg px-3 py-2 text-sm hover:bg-surface-muted">
                      Đơn hàng của tôi
                    </Link>
                    <button
                      onClick={logout}
                      className="w-full rounded-lg px-3 py-2 text-left text-sm text-danger hover:bg-danger-soft"
                    >
                      Đăng xuất
                    </button>
                  </>
                ) : (
                  <>
                    <Link href="/login" className="block rounded-lg px-3 py-2 text-sm hover:bg-surface-muted">
                      Đăng nhập
                    </Link>
                    <Link href="/register" className="block rounded-lg px-3 py-2 text-sm hover:bg-surface-muted">
                      Tạo tài khoản
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
          <Link
            href="/cart"
            className="flex h-10 items-center gap-2 rounded-lg bg-secondary px-4 text-[13px] font-semibold text-white transition hover:bg-primary"
            aria-label={`Giỏ hàng, ${cartCount} sản phẩm`}
          >
            Giỏ hàng
            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-white/20 px-1.5 text-[11px] font-bold tabular-nums">
              {cartCount}
            </span>
          </Link>
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="h-10 rounded-lg border border-border px-3 text-[13px] font-medium text-secondary md:hidden"
            aria-expanded={mobileOpen}
            aria-label="Mở menu"
          >
            {mobileOpen ? "Đóng" : "Menu"}
          </button>
        </div>
      </div>

      {/* Desktop category nav */}
      <div className="hidden border-t border-slate-100 md:block">
        <nav
          className="page-shell flex items-center gap-7 overflow-x-auto overflow-y-hidden whitespace-nowrap [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          aria-label="Danh mục chính"
        >
          <Link href="/products" className={navLink("/products")}>
            Tất cả sản phẩm
          </Link>
          {catLoading ? (
            // Skeleton placeholders while loading
            Array.from({ length: 5 }).map((_, i) => (
              <span key={i} className="h-3 w-16 animate-pulse rounded bg-slate-100 py-3" />
            ))
          ) : (
            categories.map((category) => (
              <Link
                key={category.slug}
                href={`/categories/${category.slug}`}
                className={navLink(`/categories/${category.slug}`)}
              >
                {category.name}
              </Link>
            ))
          )}
          <Link
            href="/account/orders"
            className="ml-auto py-3 text-[13px] font-medium text-text-secondary transition hover:text-primary"
          >
            Tra cứu đơn hàng
          </Link>
        </nav>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="animate-fade-up border-t border-border bg-white p-4 md:hidden">
          <form onSubmit={search} className="mb-4 flex gap-2" role="search">
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Tìm theo tên sản phẩm hoặc từ khóa..."
              aria-label="Tìm kiếm sản phẩm"
              className="h-11 min-w-0 flex-1 rounded-full bg-surface-muted px-5 text-sm outline-none focus-visible:outline-none focus:ring-2 focus:ring-primary/30"
            />
            <button type="submit" className="h-11 rounded-full bg-secondary px-5 text-sm font-semibold text-white">
              Tìm
            </button>
          </form>
          <div className="grid grid-cols-2 gap-2">
            {catLoading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <span key={i} className="h-10 animate-pulse rounded-lg bg-slate-100" />
              ))
            ) : (
              categories.map((category) => (
                <Link
                  key={category.slug}
                  href={`/categories/${category.slug}`}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg bg-surface-muted px-3 py-2.5 text-sm font-medium"
                >
                  {category.name}
                </Link>
              ))
            )}
            <Link
              href={user ? "/account/profile" : "/login"}
              onClick={() => setMobileOpen(false)}
              className="rounded-lg bg-primary-soft px-3 py-2.5 text-sm font-semibold text-primary"
            >
              {user ? "Tài khoản" : "Đăng nhập"}
            </Link>
            <Link
              href="/account/orders"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg bg-surface-muted px-3 py-2.5 text-sm font-medium"
            >
              Đơn hàng
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
