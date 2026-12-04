import Link from "next/link";
import type { ReactNode } from "react";

export function AuthShell({ title, description, children, footer }: { title: string; description: string; children: ReactNode; footer: ReactNode }) {
  return <div className="page-shell flex min-h-[680px] items-center justify-center py-12"><div className="w-full max-w-md"><div className="mb-8 text-center"><Link href="/" className="text-2xl font-extrabold tracking-tight text-secondary">PC<span className="text-primary">STORE</span></Link><h1 className="mt-6 text-3xl font-bold tracking-tight text-secondary">{title}</h1><p className="mt-2 text-sm leading-6 text-text-secondary">{description}</p></div><div className="rounded-2xl border border-border bg-white p-6 shadow-lift sm:p-8">{children}</div><div className="mt-6 text-center text-sm text-text-secondary">{footer}</div><p className="mt-8 text-center text-xs leading-5 text-text-muted">Bằng việc tiếp tục, bạn đồng ý với các điều khoản sử dụng của PCStore khi nhóm công bố chính thức.</p></div></div>;
}
