// lib/admin-auth.ts
// Helpers xử lý JWT admin — lưu token vào localStorage

export const ADMIN_TOKEN_KEY = "pcstore_admin_token";
export const ADMIN_USER_KEY  = "pcstore_admin_user";

export interface AdminPayload {
  sub:   string;
  email: string;
  role:  "ADMIN";
}

export function saveAdminToken(token: string, payload: AdminPayload) {
  if (typeof window === "undefined") return;
  localStorage.setItem(ADMIN_TOKEN_KEY, token);
  localStorage.setItem(ADMIN_USER_KEY, JSON.stringify(payload));
}

export function getAdminToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(ADMIN_TOKEN_KEY);
}

export function getAdminUser(): AdminPayload | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(ADMIN_USER_KEY);
  return raw ? (JSON.parse(raw) as AdminPayload) : null;
}

export function clearAdminAuth() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(ADMIN_TOKEN_KEY);
  localStorage.removeItem(ADMIN_USER_KEY);
}

export function isAdminLoggedIn(): boolean {
  return !!getAdminToken();
}

/** Fetch wrapper tự động đính token vào header */
export async function adminFetch(
  url: string,
  options: RequestInit = {},
): Promise<Response> {
  const token = getAdminToken();
  return fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers ?? {}),
    },
  });
}
