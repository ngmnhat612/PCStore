import Link from "next/link";

const linkClass = "block text-slate-400 transition hover:text-white";

export function SiteFooter() {
  return (
    <footer className="mt-20 bg-secondary text-slate-300">
      <div className="page-shell grid gap-12 py-14 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr]">
        <div>
          <p className="text-2xl font-extrabold tracking-tight text-white">PC<span className="text-blue-400">STORE</span></p>
          <p className="mt-4 max-w-md text-sm leading-7 text-slate-400">Không gian mua sắm máy tính và linh kiện dành cho học tập, làm việc, gaming và sáng tạo nội dung.</p>
          <dl className="mt-6 space-y-1.5 text-xs text-slate-400">
            <div className="flex gap-2"><dt className="w-16 shrink-0 text-slate-500">Địa chỉ</dt><dd>Đang cập nhật</dd></div>
            <div className="flex gap-2"><dt className="w-16 shrink-0 text-slate-500">Hotline</dt><dd>Đang cập nhật</dd></div>
            <div className="flex gap-2"><dt className="w-16 shrink-0 text-slate-500">Email</dt><dd>Đang cập nhật</dd></div>
          </dl>
        </div>
        <div><h3 className="mb-4 text-xs font-semibold uppercase tracking-[0.14em] text-white">Danh mục</h3><div className="space-y-2.5 text-sm"><Link className={linkClass} href="/categories/laptop">Laptop</Link><Link className={linkClass} href="/categories/gpu">Card đồ họa</Link><Link className={linkClass} href="/categories/cpu">Bộ vi xử lý</Link><Link className={linkClass} href="/categories/ram">RAM</Link><Link className={linkClass} href="/categories/ssd">Ổ cứng SSD</Link></div></div>
        <div><h3 className="mb-4 text-xs font-semibold uppercase tracking-[0.14em] text-white">Hỗ trợ khách hàng</h3><div className="space-y-2.5 text-sm"><Link className={linkClass} href="/account/orders">Tra cứu đơn hàng</Link><Link className={linkClass} href="/account/profile">Tài khoản của tôi</Link><Link className={linkClass} href="/cart">Giỏ hàng</Link><Link className={linkClass} href="/login">Đăng nhập</Link></div></div>
      </div>
      <div className="border-t border-white/10"><div className="page-shell flex flex-col gap-2 py-5 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between"><span>© {new Date().getFullYear()} PCStore. Giao diện học phần Web Programming with Node.js.</span><span>Modern Technology E-commerce</span></div></div>
    </footer>
  );
}
