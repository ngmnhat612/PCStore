import Link from "next/link";
import { Button } from "@/components/ui/button";
export default function NotFound() {
  return <div className="page-shell flex min-h-[60vh] flex-col items-center justify-center py-16 text-center"><p className="text-7xl font-extrabold tracking-tighter text-slate-200">404</p><h1 className="mt-4 text-2xl font-bold tracking-tight text-secondary">Không tìm thấy nội dung</h1><p className="mt-2 text-sm text-text-secondary">Trang hoặc sản phẩm bạn đang tìm có thể không tồn tại.</p><Button asChild size="lg" className="mt-7"><Link href="/">Về trang chủ</Link></Button></div>;
}
