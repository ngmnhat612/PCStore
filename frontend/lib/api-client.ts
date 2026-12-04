import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";

/**
 * Axios client dùng chung cho backend NestJS (prefix /api).
 * - Tự gắn Bearer token và X-Session-Id (giỏ khách).
 * - Gặp 401 thì refresh token một lần rồi gọi lại request.
 * - Mọi lỗi được chuẩn hóa thành ApiError (status + messages).
 */
export const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api";

const ACCESS_KEY = "pcstore-access-token";
const REFRESH_KEY = "pcstore-refresh-token";
const SESSION_KEY = "pcstore-session-id";
export const AUTH_EXPIRED_EVENT = "pcstore:auth-expired";

const isBrowser = () => typeof window !== "undefined";

function read(key: string): string | null {
  if (!isBrowser()) return null;
  try { return window.localStorage.getItem(key); } catch { return null; }
}
function write(key: string, value: string | null) {
  if (!isBrowser()) return;
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch { /* storage bị chặn */ }
}

export const tokenStore = {
  getAccess: () => read(ACCESS_KEY),
  getRefresh: () => read(REFRESH_KEY),
  set(access: string, refresh?: string) { write(ACCESS_KEY, access); if (refresh) write(REFRESH_KEY, refresh); },
  clear() { write(ACCESS_KEY, null); write(REFRESH_KEY, null); }
};

/** UUID cho giỏ hàng của khách (header X-Session-Id). Tạo một lần, lưu localStorage. */
export function getSessionId(): string {
  let id = read(SESSION_KEY);
  if (!id) {
    id = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now().toString(16)}-${Math.random().toString(16).slice(2, 12)}`;
    write(SESSION_KEY, id);
  }
  return id;
}

export class ApiError extends Error {
  status: number;
  messages: string[];
  constructor(status: number, messages: string[]) {
    super(messages.join(", "));
    this.name = "ApiError";
    this.status = status;
    this.messages = messages;
  }
}

function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  const err = error as AxiosError<{ message?: string | string[] }>;
  const raw = err?.response?.data?.message;
  const messages = Array.isArray(raw) ? raw.map(String) : raw ? [String(raw)] : [err?.response ? "Yêu cầu không thành công." : err?.message || "Không kết nối được máy chủ."];
  return new ApiError(err?.response?.status ?? 0, messages);
}

export const apiClient = axios.create({
  baseURL: API_URL,
  timeout: 15000,
  headers: { "Content-Type": "application/json" }
});

apiClient.interceptors.request.use((config) => {
  const token = tokenStore.getAccess();
  if (token) config.headers.set("Authorization", `Bearer ${token}`);
  if (isBrowser()) config.headers.set("X-Session-Id", getSessionId());
  return config;
});

let refreshing: Promise<string | null> | null = null;

/** Gọi POST /auth/refresh bằng axios thuần (không qua interceptor) để tránh lặp vô hạn. */
function refreshAccessToken(): Promise<string | null> {
  const refreshToken = tokenStore.getRefresh();
  if (!refreshToken) return Promise.resolve(null);
  if (!refreshing) {
    refreshing = axios
      .post<{ access_token: string; refresh_token?: string }>(`${API_URL}/auth/refresh`, { refresh_token: refreshToken }, { timeout: 15000 })
      .then((res) => { tokenStore.set(res.data.access_token, res.data.refresh_token); return res.data.access_token; })
      .catch(() => null)
      .finally(() => { refreshing = null; });
  }
  return refreshing;
}

type RetriableConfig = InternalAxiosRequestConfig & { _retried?: boolean };

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const config = error.config as RetriableConfig | undefined;
    const url = config?.url || "";
    const isAuthCall = /\/auth\/(login|register|refresh|forgot-password|reset-password)/.test(url);
    if (error.response?.status === 401 && config && !config._retried && !isAuthCall && tokenStore.getRefresh()) {
      config._retried = true;
      const token = await refreshAccessToken();
      if (token) {
        config.headers.set("Authorization", `Bearer ${token}`);
        return apiClient(config);
      }
      tokenStore.clear();
      if (isBrowser()) window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
    }
    return Promise.reject(toApiError(error));
  }
);
