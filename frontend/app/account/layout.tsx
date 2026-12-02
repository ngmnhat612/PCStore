import { AccountNav } from "@/components/account/account-nav";
import { RequireLogin } from "@/components/account/require-login";

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return <div className="page-shell py-10"><div className="mb-8"><p className="eyebrow">Customer Center</p><h1 className="mt-2 text-3xl font-bold tracking-tight text-secondary sm:text-4xl">Tài khoản của tôi</h1><p className="mt-2 text-sm text-text-secondary">Quản lý thông tin cá nhân, địa chỉ và các đơn hàng đã đặt.</p></div><div className="grid gap-6 lg:grid-cols-[230px_minmax(0,1fr)]"><aside className="lg:sticky lg:top-36 lg:self-start"><AccountNav/></aside><div className="min-w-0"><RequireLogin>{children}</RequireLogin></div></div></div>;
}
