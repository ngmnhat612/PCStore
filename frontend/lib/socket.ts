/**
 * socket.ts — Quản lý kết nối Socket.IO tập trung cho PCStore frontend.
 *
 * Hợp đồng backend (app.gateway.ts):
 *  - URL: gốc của backend (bỏ prefix /api)
 *  - Namespace: "/" (mặc định, không có namespace riêng)
 *  - Auth: { token?: string } trong socket.handshake.auth
 *    + Có token → room cart:user:{userId}
 *    + Không có → room cart:session:{sessionId}  (cần gửi sessionId khi join)
 *  - join:cart  → { sessionId?: string }
 *  - cart:updated → { items: ApiCartItem[] }
 */

import { io, Socket } from "socket.io-client";
import { tokenStore, getSessionId, API_URL } from "@/lib/api-client";
import type { ApiCartItem } from "@/lib/api/cart";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Lấy URL gốc của Socket server từ API_URL (bỏ /api ở cuối). */
function getSocketUrl(): string {
  return API_URL.replace(/\/api\/?$/, "");
}

// ---------------------------------------------------------------------------
// Singleton socket instance
// ---------------------------------------------------------------------------

let socket: Socket | null = null;

/**
 * Lấy hoặc tạo socket connection.
 * Mỗi lần gọi với token khác nhau sẽ disconnect socket cũ và tạo lại.
 * Token được snapshot tại thời điểm kết nối — khi refresh token không tạo lại socket.
 */
export function getSocket(): Socket {
  const token = tokenStore.getAccess() ?? undefined;
  const url = getSocketUrl();

  // Tạo lại nếu chưa có
  if (!socket) {
    socket = io(url, {
      auth: token ? { token } : {},
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 10_000,
      transports: ["websocket", "polling"],
    });
  }

  return socket;
}

/**
 * Ngắt kết nối và xóa singleton — dùng khi logout hoặc đổi tài khoản.
 * Lần gọi getSocket() tiếp theo sẽ tạo kết nối mới với token mới.
 */
export function resetSocket(): void {
  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
    socket = null;
  }
}

// ---------------------------------------------------------------------------
// join:cart
// ---------------------------------------------------------------------------

/**
 * Tham gia room giỏ hàng.
 * - Người dùng đã đăng nhập: token trong handshake auth đủ để backend xác định userId
 * - Khách: truyền sessionId để backend join vào cart:session:{sessionId}
 */
export function joinCartRoom(sock: Socket): void {
  const isLoggedIn = Boolean(tokenStore.getAccess());
  if (isLoggedIn) {
    // Backend đọc token từ handshake → không cần sessionId
    sock.emit("join:cart", {});
  } else {
    sock.emit("join:cart", { sessionId: getSessionId() });
  }
}

// ---------------------------------------------------------------------------
// join:product / leave:product
// ---------------------------------------------------------------------------

/**
 * Tham gia room của sản phẩm đang xem.
 * Backend: client.join(`product:${data.productId}`)
 */
export function joinProductRoom(sock: Socket, productId: string): void {
  sock.emit("join:product", { productId });
}

/**
 * Rời room của sản phẩm.
 * Backend: client.leave(`product:${data.productId}`)
 */
export function leaveProductRoom(sock: Socket, productId: string): void {
  sock.emit("leave:product", { productId });
}

// ---------------------------------------------------------------------------
// Payload types
// ---------------------------------------------------------------------------

export type CartUpdatedPayload = {
  items: ApiCartItem[];
};

/** Payload của event review:new — phát tới room product:{productId} */
export type ReviewNewPayload = {
  productId: string;
  review: {
    _id: string;
    guest_name: string | null;
    comment: string | null;
    rating: number | null;
    created_at: string;
  };
};

/** Payload của event rating:updated — phát tới room product:{productId} */
export type RatingUpdatedPayload = {
  productId: string;
  avg_rating: number;
  review_count: number;
};
