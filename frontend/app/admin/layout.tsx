"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { adminFetch, clearAdminAuth, getAdminToken } from "@/lib/admin-auth";
import { AdminSidebar } from "@/components/admin/admin-sidebar";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001/api";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router   = useRouter();
  const pathname = usePathname();
  const isLoginPage = pathname === "/admin/login";

  // null = đang xác minh, true = đã xác minh, false = không hợp lệ
  const [verified, setVerified] = useState<boolean | null>(isLoginPage ? true : null);

  useEffect(() => {
    // Trang login không cần xác minh
    if (isLoginPage) {
      setVerified(true);
      return;
    }

    const token = getAdminToken();
    if (!token) {
      // Không có token → redirect ngay
      router.replace("/admin/login");
      return;
    }

    // Xác minh token thực qua Backend (kiểm tra cả chữ ký lẫn role ADMIN)
    adminFetch(`${API}/admin/auth/me`)
      .then((res) => {
        if (res.ok) {
          setVerified(true);
        } else {
          // 401 (token hết hạn/không hợp lệ) hoặc 403 (sai role)
          clearAdminAuth();
          router.replace("/admin/login");
        }
      })
      .catch(() => {
        // Lỗi mạng — xóa auth và redirect
        clearAdminAuth();
        router.replace("/admin/login");
      });
  }, [pathname, isLoginPage, router]);

  // Trang login: render trực tiếp không cần sidebar
  if (isLoginPage) {
    return <>{children}</>;
  }

  // Đang xác minh: hiển thị loading skeleton, không render nội dung
  if (verified !== true) {
    return (
      <div className="flex h-screen bg-background items-center justify-center">
        <div className="text-text-muted text-sm animate-pulse">Đang xác minh quyền truy cập…</div>
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <AdminSidebar />
      <main className="flex-1 overflow-auto">
        <div className="p-6">{children}</div>
      </main>
    </div>
  );
}
