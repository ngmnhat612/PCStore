import axios from "axios";

/**
 * Shared API client for the NestJS backend.
 * Configure NEXT_PUBLIC_API_URL in .env.local before integrating endpoints.
 */
export const apiClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api",
  timeout: 15000,
  headers: { "Content-Type": "application/json" }
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const message = error?.response?.data?.message || error?.message || "Đã xảy ra lỗi kết nối API.";
    return Promise.reject(new Error(Array.isArray(message) ? message.join(", ") : String(message)));
  }
);
