"use client";

import { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { isAdminLoggedIn } from "@/lib/admin-auth";
import { AdminSidebar } from "@/components/admin/admin-sidebar";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router   = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!isAdminLoggedIn() && pathname !== "/admin/login") {
      router.replace("/admin/login");
    }
  }, [pathname, router]);

  // Trang login không cần sidebar
  if (pathname === "/admin/login") {
    return <>{children}</>;
  }

  return (
    // bg-background đồng bộ với nền tổng thể của toàn site
    <div className="flex min-h-screen bg-background">
      <AdminSidebar />
      <main className="flex-1 overflow-auto">
        {/* p-6 → space-6 (24 px) theo design token */}
        <div className="p-6">{children}</div>
      </main>
    </div>
  );
}
