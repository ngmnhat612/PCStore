"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { CartItem, Customer } from "@/lib/types";
import { products } from "@/lib/products";

type ToastKind = "success" | "error" | "info";
type ToastMessage = { id: number; title: string; description?: string; kind: ToastKind };
type AppContextValue = {
  cart: CartItem[];
  cartCount: number;
  subtotal: number;
  addItem: (productId: string, variantId: string, quantity?: number) => void;
  updateQuantity: (productId: string, variantId: string, quantity: number) => void;
  removeItem: (productId: string, variantId: string) => void;
  clearCart: () => void;
  user: Customer | null;
  hydrated: boolean;
  login: (email: string, name?: string, address?: string, phone?: string) => void;
  logout: () => void;
  adjustPoints: (delta: number) => void;
  toast: (title: string, description?: string, kind?: ToastKind) => void;
};

const AppContext = createContext<AppContextValue | null>(null);

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [user, setUser] = useState<Customer | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [queryClient] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, refetchOnWindowFocus: false, retry: 1 } } }));

  useEffect(() => {
    try {
      const savedCart = localStorage.getItem("pcstore-cart");
      const savedUser = localStorage.getItem("pcstore-demo-user");
      if (savedCart) setCart(JSON.parse(savedCart) as CartItem[]);
      if (savedUser) setUser(JSON.parse(savedUser) as Customer);
    } catch {
      localStorage.removeItem("pcstore-cart");
      localStorage.removeItem("pcstore-demo-user");
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (hydrated) localStorage.setItem("pcstore-cart", JSON.stringify(cart));
  }, [cart, hydrated]);

  const toast = useCallback((title: string, description?: string, kind: ToastKind = "success") => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((current) => [...current, { id, title, description, kind }]);
    window.setTimeout(() => setToasts((current) => current.filter((item) => item.id !== id)), 3400);
  }, []);

  const addItem = useCallback((productId: string, variantId: string, quantity = 1) => {
    const product = products.find((item) => item.id === productId);
    const variant = product?.variants.find((item) => item.id === variantId);
    if (!product || !variant) return;
    if (variant.stock <= 0) {
      toast("Sản phẩm tạm hết hàng", "Vui lòng chọn biến thể khác.", "error");
      return;
    }
    setCart((current) => {
      const existing = current.find((item) => item.productId === productId && item.variantId === variantId);
      if (existing) {
        return current.map((item) => item === existing
          ? { ...item, quantity: Math.min(item.quantity + quantity, variant.stock) }
          : item);
      }
      return [...current, {
        productId, slug: product.slug, name: product.name, brand: product.brand,
        image: product.image, variantId, variantLabel: variant.label,
        price: variant.price, quantity: Math.min(quantity, variant.stock), stock: variant.stock
      }];
    });
    toast("Đã thêm vào giỏ hàng", product.name);
  }, [toast]);

  const updateQuantity = useCallback((productId: string, variantId: string, quantity: number) => {
    if (quantity <= 0) {
      setCart((current) => current.filter((item) => !(item.productId === productId && item.variantId === variantId)));
      return;
    }
    setCart((current) => current.map((item) => item.productId === productId && item.variantId === variantId
      ? { ...item, quantity: Math.min(quantity, item.stock) }
      : item));
  }, []);

  const removeItem = useCallback((productId: string, variantId: string) => {
    setCart((current) => current.filter((item) => !(item.productId === productId && item.variantId === variantId)));
    toast("Đã xóa sản phẩm khỏi giỏ", undefined, "info");
  }, [toast]);

  const clearCart = useCallback(() => setCart([]), []);
  const login = useCallback((email: string, name?: string, address?: string, phone?: string) => {
    const customer = { email, name: name || email.split("@")[0] || "Khách hàng", points: user?.points ?? 0, address, phone: phone ?? user?.phone };
    setUser(customer);
    localStorage.setItem("pcstore-demo-user", JSON.stringify(customer));
  }, [user?.points, user?.phone]);
  const logout = useCallback(() => {
    setUser(null);
    localStorage.removeItem("pcstore-demo-user");
  }, []);
  const adjustPoints = useCallback((delta: number) => {
    setUser((current) => {
      if (!current) return current;
      const next = { ...current, points: Math.max(0, current.points + delta) };
      localStorage.setItem("pcstore-demo-user", JSON.stringify(next));
      return next;
    });
  }, []);

  const value = useMemo(() => ({
    cart,
    cartCount: cart.reduce((sum, item) => sum + item.quantity, 0),
    subtotal: cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    addItem, updateQuantity, removeItem, clearCart, user, hydrated, login, logout, adjustPoints, toast
  }), [cart, addItem, updateQuantity, removeItem, clearCart, user, hydrated, login, logout, adjustPoints, toast]);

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
