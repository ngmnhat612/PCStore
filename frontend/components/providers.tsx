"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { CartItem, Customer } from "@/lib/types";
import { apiClient, tokenStore, getSessionId, AUTH_EXPIRED_EVENT } from "@/lib/api-client";
import {
  fetchCart,
  apiAddItem,
  apiUpdateItem,
  apiRemoveItem,
  apiClearCart,
  mapCartItem,
  type ApiCartResponse,
} from "@/lib/api/cart";
import { getSocket, resetSocket, joinCartRoom, type CartUpdatedPayload } from "@/lib/socket";

type ToastKind = "success" | "error" | "info";
type ToastMessage = { id: number; title: string; description?: string; kind: ToastKind };
type AppContextValue = {
  cart: CartItem[];
  cartCount: number;
  subtotal: number;
  addItem: (productId: string, variantId: string, quantity?: number) => Promise<void>;
  updateQuantity: (productId: string, variantId: string, quantity: number) => Promise<void>;
  removeItem: (productId: string, variantId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  user: Customer | null;
  hydrated: boolean;
  cartLoading: boolean;
  signIn: (accessToken: string, refreshToken?: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  toast: (title: string, description?: string, kind?: ToastKind) => void;
};

const AppContext = createContext<AppContextValue | null>(null);

/** Gọi GET /users/me và trả về Customer, hoặc null nếu lỗi. */
async function fetchMe(): Promise<Customer | null> {
  try {
    const res = await apiClient.get<{
      full_name?: string;
      name?: string;
      email: string;
      loyalty_points?: number;
      address?: string;
      phone?: string;
    }>("/users/me");
    const d = res.data;
    return {
      name: d.full_name ?? d.name ?? "",
      email: d.email,
      points: d.loyalty_points ?? 0,
      address: d.address,
      phone: d.phone,
    };
  } catch {
    return null;
  }
}

/** Áp kết quả API cart vào state. */
function applyCartResponse(data: ApiCartResponse, setCart: (items: CartItem[]) => void, setSubtotal: (n: number) => void) {
  setCart(data.items.map(mapCartItem));
  setSubtotal(data.subtotal);
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [subtotalFromApi, setSubtotalFromApi] = useState(0);
  const [user, setUser] = useState<Customer | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [cartLoading, setCartLoading] = useState(true);
  // Track in-flight requests per variantId to prevent duplicate concurrent calls
  const pendingOps = useRef<Set<string>>(new Set());
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, refetchOnWindowFocus: false, retry: 1 } } })
  );

  /** Lấy giỏ hàng từ API và cập nhật state */
  const loadCart = useCallback(async () => {
    try {
      setCartLoading(true);
      const data = await fetchCart();
      applyCartResponse(data, setCart, setSubtotalFromApi);
    } catch {
      // Giỏ trống hoặc lỗi kết nối — giữ nguyên state
    } finally {
      setCartLoading(false);
    }
  }, []);

  // Khôi phục phiên: đọc access token, nếu có thì gọi /users/me.
  // hydrated chỉ được đặt thành true sau khi quá trình này kết thúc.
  useEffect(() => {
    let cancelled = false;
    async function restoreSession() {
      const token = tokenStore.getAccess();
      if (!token) {
        if (!cancelled) setHydrated(true);
        return;
      }
      try {
        const me = await fetchMe();
        if (!cancelled) setUser(me);
      } finally {
        if (!cancelled) setHydrated(true);
      }
    }
    restoreSession();
    return () => { cancelled = true; };
  }, []);

  // Lấy giỏ hàng từ API khi trang tải lần đầu
  useEffect(() => {
    loadCart();
  }, [loadCart]);

  // Lắng nghe AUTH_EXPIRED_EVENT (phát bởi api-client khi refresh token thất bại).
  useEffect(() => {
    function handleAuthExpired() {
      setUser(null);
      setCart([]);
      setSubtotalFromApi(0);
      // Kết nối lại socket không có token → trở thành guest session
      resetSocket();
      const sock = getSocket();
      if (sock.connected) {
        joinCartRoom(sock);
      } else {
        sock.once("connect", () => joinCartRoom(sock));
      }
    }
    window.addEventListener(AUTH_EXPIRED_EVENT, handleAuthExpired);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, handleAuthExpired);
  }, []);

  // Cleanup socket khi Provider unmount (hiếm gặp nhưng cần thiết)
  useEffect(() => {
    return () => { resetSocket(); };
  }, []);

  // ---------------------------------------------------------------------------
  // Socket.IO — đồng bộ giỏ hàng realtime giữa nhiều tab
  // ---------------------------------------------------------------------------
  useEffect(() => {
    const sock = getSocket();

    function handleCartUpdated(payload: CartUpdatedPayload) {
      // payload.items có cùng shape ApiCartItem[] với buildView() của backend
      const items = payload?.items;
      if (!Array.isArray(items)) return;
      const mapped = items.map(mapCartItem);
      setCart(mapped);
      // Tính lại subtotal từ items (backend không gửi subtotal trong socket payload)
      const sub = items
        .filter((i) => i.available !== false)
        .reduce((s, i) => s + i.price * i.quantity, 0);
      setSubtotalFromApi(sub);
    }

    function handleConnect() {
      // Tham gia room giỏ hàng ngay khi kết nối (hoặc kết nối lại)
      joinCartRoom(sock);
    }

    // Nếu socket đã kết nối thì join ngay, không đợi event connect
    if (sock.connected) {
      joinCartRoom(sock);
    }

    sock.on("connect", handleConnect);
    sock.on("cart:updated", handleCartUpdated);

    return () => {
      sock.off("connect", handleConnect);
      sock.off("cart:updated", handleCartUpdated);
    };
  }, []);

  const toast = useCallback((title: string, description?: string, kind: ToastKind = "success") => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((current) => [...current, { id, title, description, kind }]);
    window.setTimeout(() => setToasts((current) => current.filter((item) => item.id !== id)), 3400);
  }, []);

  /**
   * Thêm sản phẩm vào giỏ qua Cart API thật.
   * productId không dùng để gọi API (backend nhận variant_id), nhưng giữ trong signature
   * để không làm vỡ hợp đồng useApp() và các component đã gọi hàm này.
   */
  const addItem = useCallback(async (_productId: string, variantId: string, quantity = 1) => {
    try {
      const data = await apiAddItem(variantId, quantity);
      applyCartResponse(data, setCart, setSubtotalFromApi);
      toast("Đã thêm vào giỏ hàng", undefined, "success");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Không thêm được sản phẩm vào giỏ.";
      toast("Thêm thất bại", msg, "error");
      throw err;
    }
  }, [toast]);

  /** Ghi đè số lượng; nếu quantity ≤ 0 thì xóa sản phẩm */
  const updateQuantity = useCallback(async (_productId: string, variantId: string, quantity: number) => {
    if (pendingOps.current.has(variantId)) return;
    pendingOps.current.add(variantId);

    // Optimistic update để UI phản hồi ngay
    setCart((prev) =>
      quantity <= 0
        ? prev.filter((i) => i.variantId !== variantId)
        : prev.map((i) => i.variantId === variantId ? { ...i, quantity } : i)
    );

    try {
      if (quantity <= 0) {
        const data = await apiRemoveItem(variantId);
        applyCartResponse(data, setCart, setSubtotalFromApi);
      } else {
        const data = await apiUpdateItem(variantId, quantity);
        applyCartResponse(data, setCart, setSubtotalFromApi);
      }
    } catch (err: unknown) {
      // Rollback optimistic update bằng cách tải lại giỏ từ server
      await loadCart();
      const msg = err instanceof Error ? err.message : "Không cập nhật được số lượng.";
      toast("Cập nhật thất bại", msg, "error");
    } finally {
      pendingOps.current.delete(variantId);
    }
  }, [loadCart, toast]);

  /** Xóa một sản phẩm khỏi giỏ */
  const removeItem = useCallback(async (_productId: string, variantId: string) => {
    // Optimistic: xóa ngay khỏi UI
    setCart((prev) => prev.filter((i) => i.variantId !== variantId));

    try {
      const data = await apiRemoveItem(variantId);
      applyCartResponse(data, setCart, setSubtotalFromApi);
      toast("Đã xóa sản phẩm khỏi giỏ", undefined, "info");
    } catch (err: unknown) {
      await loadCart();
      const msg = err instanceof Error ? err.message : "Không xóa được sản phẩm.";
      toast("Xóa thất bại", msg, "error");
    }
  }, [loadCart, toast]);

  /** Xóa toàn bộ giỏ hàng */
  const clearCart = useCallback(async () => {
    setCart([]);
    setSubtotalFromApi(0);
    try {
      const data = await apiClearCart();
      applyCartResponse(data, setCart, setSubtotalFromApi);
    } catch {
      // Nếu lỗi, reload để đồng bộ
      await loadCart();
    }
  }, [loadCart]);

  /**
   * signIn — luồng đăng nhập đầy đủ:
   *   1. Lưu token (access + refresh) vào tokenStore
   *   2. Lấy thông tin user từ GET /users/me
   *   3. Merge giỏ khách vào giỏ user qua POST /cart/merge
   *      - session_id truyền qua body (backend đọc userId từ Bearer token, session_id từ body)
   *      - X-Session-Id vẫn được api-client gắn tự động, nhưng backend merge chỉ dùng body
   *      - Không xóa session ID trước khi merge vì getSessionId() giữ nguyên UUID suốt phiên
   *   4. Áp response merge vào state (tránh gọi thêm GET /cart)
   *      - Nếu merge thất bại thì fallback sang loadCart() để lấy giỏ user
   */
  const signIn = useCallback(async (accessToken: string, refreshToken?: string): Promise<void> => {
    // Bước 1: lưu token — phải làm trước để request tiếp theo mang Bearer token mới
    tokenStore.set(accessToken, refreshToken);

    // Bước 2: lấy thông tin user
    const me = await fetchMe();
    setUser(me);

    // Bước 3 + 4: merge giỏ hàng
    const sessionId = getSessionId(); // giữ nguyên session ID của khách
    try {
      const res = await apiClient.post<ApiCartResponse>("/cart/merge", { session_id: sessionId });
      // Dùng response của merge làm state mới (không cần gọi thêm GET /cart)
      applyCartResponse(res.data, setCart, setSubtotalFromApi);
    } catch (err: unknown) {
      // Merge thất bại không được phá trạng thái đăng nhập đã thành công
      const msg = err instanceof Error ? err.message : "Không gộp được giỏ hàng khách.";
      toast("Giỏ hàng chưa được gộp", msg, "error");
      // Fallback: tải giỏ hàng của tài khoản để UI không trống
      await loadCart();
    }

    // Bước 5: kết nối lại Socket với token mới → tham gia room user thay vì room session
    resetSocket();
    const sock = getSocket();
    if (sock.connected) {
      joinCartRoom(sock);
    } else {
      sock.once("connect", () => joinCartRoom(sock));
    }
  }, [loadCart, toast]);

  /** Gọi POST /auth/logout → xóa token → reset user + giỏ → kết nối lại Socket as guest */
  const logout = useCallback(async (): Promise<void> => {
    try {
      await apiClient.post("/auth/logout");
    } catch {
      // Dù API lỗi vẫn tiếp tục xóa trạng thái local
    } finally {
      tokenStore.clear();
      setUser(null);
      setCart([]);
      setSubtotalFromApi(0);
      // Reset socket: tạo lại kết nối không có token → join room session guest
      resetSocket();
      const sock = getSocket();
      if (sock.connected) {
        joinCartRoom(sock);
      } else {
        sock.once("connect", () => joinCartRoom(sock));
      }
    }
  }, []);

  /** Gọi lại GET /users/me và cập nhật user (dùng sau sửa profile / dùng điểm). */
  const refreshUser = useCallback(async (): Promise<void> => {
    const me = await fetchMe();
    setUser(me);
  }, []);

  // subtotal tính từ API response; fallback tính từ local nếu chưa có
  const subtotal = subtotalFromApi || cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const value = useMemo<AppContextValue>(
    () => ({
      cart,
      cartCount: cart.reduce((sum, item) => sum + item.quantity, 0),
      subtotal,
      addItem, updateQuantity, removeItem, clearCart,
      user, hydrated, cartLoading,
      signIn, logout, refreshUser,
      toast,
    }),
    [cart, subtotal, addItem, updateQuantity, removeItem, clearCart, user, hydrated, cartLoading, signIn, logout, refreshUser, toast]
  );

  return (
    <QueryClientProvider client={queryClient}>
      <AppContext.Provider value={value}>
        {children}
        <div className="fixed right-4 top-24 z-[100] flex w-[min(360px,calc(100vw-2rem))] flex-col gap-2" aria-live="polite">
          {toasts.map((item) => (
            <div key={item.id} role="status" className={`animate-fade-up rounded-xl border border-border border-l-4 bg-white p-4 shadow-lift ${item.kind === "error" ? "border-l-danger" : item.kind === "info" ? "border-l-info" : "border-l-success"}`}>
              <p className="text-sm font-semibold text-secondary">{item.title}</p>
              {item.description && <p className="mt-1 text-xs leading-5 text-text-secondary">{item.description}</p>}
            </div>
          ))}
        </div>
      </AppContext.Provider>
    </QueryClientProvider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error("useApp must be used inside AppProviders");
  return context;
}
