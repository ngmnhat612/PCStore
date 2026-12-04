"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/components/providers";
import { apiClient, tokenStore, ApiError } from "@/lib/api-client";

type State = "loading" | "error";

export default function GoogleCallbackPage() {
  const [state, setState] = useState<State>("loading");
  const [errorMsg, setErrorMsg] = useState("");
  const { signIn } = useApp();
  const router = useRouter();

  useEffect(() => {
    async function handle() {
      // 1. Đọc token từ URL fragment (#access_token=...&refresh_token=...)
      const hash = window.location.hash.slice(1); // bỏ dấu #
      const params = new URLSearchParams(hash);
      const accessToken = params.get("access_token");
      const refreshToken = params.get("refresh_token");

      // Kiểm tra lỗi Google trả về qua query string (?error=...)
      const searchParams = new URLSearchParams(window.location.search);
      const oauthError = searchParams.get("error");
      if (oauthError === "google_cancelled") {
        router.replace("/login");
        return;
      }
      if (oauthError) {
        setErrorMsg("Đăng nhập Google thất bại. Vui lòng thử lại.");
        setState("error");
        return;
      }

      if (!accessToken) {
        setErrorMsg("Không nhận được token từ máy chủ. Vui lòng thử lại.");
        setState("error");
        return;
      }

      // 2. Xóa token khỏi URL ngay lập tức (tránh lưu vào lịch sử)
      window.history.replaceState(null, "", window.location.pathname);

      // 3. Lưu token tạm để apiClient có thể gọi /users/me
      tokenStore.set(accessToken, refreshToken ?? undefined);

      // 4. Fetch profile + cập nhật state qua signIn
      try {
        await signIn(accessToken, refreshToken ?? undefined);
        router.replace("/account/profile");
      } catch (err) {
        const msg = err instanceof ApiError
          ? err.messages.join(", ")
          : "Không lấy được thông tin tài khoản. Vui lòng thử lại.";
        tokenStore.clear();
        setErrorMsg(msg);
        setState("error");
      }
    }

    handle();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (state === "loading") {
    return (
      <div className="page-shell flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="text-sm text-text-secondary">Đang xử lý đăng nhập Google…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page-shell flex min-h-[400px] items-center justify-center">
      <div className="max-w-sm text-center">
        <p className="text-lg font-semibold text-danger">Đăng nhập thất bại</p>
        <p className="mt-2 text-sm text-text-secondary">{errorMsg}</p>
        <a
          href="/login"
          className="mt-6 inline-block rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90"
        >
          Quay lại trang đăng nhập
        </a>
      </div>
    </div>
  );
}