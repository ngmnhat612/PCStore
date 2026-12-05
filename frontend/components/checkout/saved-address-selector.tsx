"use client";

import { useEffect, useState } from "react";
import { apiClient, ApiError } from "@/lib/api-client";
import { Button } from "@/components/ui/button";

// ---------------------------------------------------------------------------
// Types — mirrors backend Address subdocument exactly
// ---------------------------------------------------------------------------

export type SavedAddress = {
  _id: string;
  recipient_name: string;
  phone: string;
  address_line: string;
  city: string;
  is_default: boolean;
};

type LoadState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "done"; items: SavedAddress[] };

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

/**
 * Renders a list of the logged-in user's saved shipping addresses.
 * Calls GET /users/me/addresses once on mount (requires JWT, handled by api-client).
 *
 * Props:
 *   selectedId   – _id of the currently selected address (or null)
 *   onSelect     – called when user picks an address
 *   onManual     – called when user wants to type an address manually
 */
export function SavedAddressSelector({
  selectedId,
  onSelect,
  onManual,
}: {
  selectedId: string | null;
  onSelect: (address: SavedAddress) => void;
  onManual: () => void;
}) {
  const [state, setState] = useState<LoadState>({ status: "loading" });

  useEffect(() => {
    // Cờ `cancelled` đã đủ để tránh setState sau khi unmount.
    // Không dùng ref chặn gọi lần 2: React Strict Mode (next dev) chạy effect 2 lần
    // (mount → cleanup → mount); nếu chặn lần 2 thì kết quả lần 1 bị bỏ do cancelled=true
    // và danh sách địa chỉ sẽ treo mãi ở trạng thái "loading".
    let cancelled = false;

    apiClient
      .get<{ items: SavedAddress[] }>("/users/me/addresses")
      .then((res) => {
        if (cancelled) return;
        const items = res.data.items ?? [];
        setState({ status: "done", items });
        // Tự chọn địa chỉ mặc định để điền sẵn form
        const def = items.find((a) => a.is_default);
        if (def && !selectedId) onSelect(def);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        let message = "Không thể tải danh sách địa chỉ. Vui lòng thử lại.";
        if (err instanceof ApiError) {
          // 401 / token expired — silent, just show manual form
          if (err.status === 401) {
            setState({ status: "done", items: [] });
            return;
          }
          message = err.messages.join(" ") || message;
        } else if (err instanceof Error) {
          message = err.message;
        }
        setState({ status: "error", message });
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Loading ──
  if (state.status === "loading") {
    return (
      <div className="mb-5 space-y-2 animate-pulse">
        <div className="h-4 w-40 rounded bg-surface-muted" />
        {[1, 2].map((i) => (
          <div key={i} className="h-16 rounded-xl bg-surface-muted" />
        ))}
      </div>
    );
  }

  // ── Error ──
  if (state.status === "error") {
    return (
      <div className="mb-5 rounded-lg border border-warning/30 bg-warning/5 px-4 py-3 text-sm">
        <p className="text-warning-dark">{state.message}</p>
        <button
          type="button"
          className="mt-1 text-xs text-primary underline underline-offset-2"
          onClick={onManual}
        >
          Tiếp tục nhập thủ công
        </button>
      </div>
    );
  }

  const { items } = state;

  // ── Empty: no saved addresses ──
  if (items.length === 0) {
    return (
      <div className="mb-5 rounded-xl border border-border bg-surface-muted px-4 py-4 text-sm text-text-secondary">
        Bạn chưa có địa chỉ giao hàng đã lưu.{" "}
        <span className="text-text-muted">
          Nhập địa chỉ bên dưới để tiếp tục.
        </span>
      </div>
    );
  }

  // ── List ──
  return (
    <div className="mb-5">
      <p className="mb-2 text-sm font-semibold text-secondary">
        Địa chỉ giao hàng đã lưu
      </p>
      <div className="space-y-2">
        {items.map((addr) => {
          const isSelected = addr._id === selectedId;
          return (
            <button
              key={addr._id}
              type="button"
              onClick={() => onSelect(addr)}
              className={[
                "w-full rounded-xl border px-4 py-3 text-left text-sm transition-colors",
                isSelected
                  ? "border-primary bg-primary-soft"
                  : "border-border bg-background hover:border-primary/40 hover:bg-surface-muted",
              ].join(" ")}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-secondary">
                    {addr.recipient_name}
                    {addr.is_default && (
                      <span className="ml-2 inline-flex rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
                        Mặc định
                      </span>
                    )}
                  </p>
                  <p className="mt-0.5 text-xs text-text-muted">{addr.phone}</p>
                  <p className="mt-0.5 text-xs text-text-secondary line-clamp-2">
                    {addr.address_line}
                    {addr.city ? `, ${addr.city}` : ""}
                  </p>
                </div>
                <span
                  className={[
                    "mt-0.5 h-4 w-4 shrink-0 rounded-full border-2 transition-colors",
                    isSelected
                      ? "border-primary bg-primary"
                      : "border-border bg-background",
                  ].join(" ")}
                  aria-hidden
                />
              </div>
            </button>
          );
        })}
      </div>

      {/* Option to type a different address */}
      <div className="mt-3 text-center">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="text-xs text-text-muted hover:text-primary"
          onClick={onManual}
        >
          + Nhập địa chỉ khác
        </Button>
      </div>
    </div>
  );
}
