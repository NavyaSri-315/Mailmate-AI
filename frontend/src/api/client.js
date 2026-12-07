import axios from "axios";

const DEFAULT_API_BASE_URL = "http://127.0.0.1:8000";
const TOKEN_STORAGE_KEY = "mailmate_access_token";

const rawBaseUrl = (
  import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE_URL
).replace(/\/+$/, "");

export function getStoredToken() {
  try {
    return window.sessionStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token) {
  try {
    window.sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
  } catch {
    // Ignore storage quota errors
  }
}

export function clearStoredToken() {
  try {
    window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

/**
 * Normalized API error thrown by the Axios response interceptor.
 */
export class ApiError extends Error {
  constructor(message, { status = 0, code = "UNKNOWN_ERROR", details = null } = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

const apiClient = axios.create({
  baseURL: `${rawBaseUrl}/api/v1`,
  timeout: 30000,
  headers: {
    "Content-Type": "application/json",
  },
});

apiClient.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.code === "ECONNABORTED") {
      return Promise.reject(
        new ApiError("Request timed out. Please try again.", {
          status: 408,
          code: "TIMEOUT_ERROR",
        })
      );
    }

    if (!error.response) {
      return Promise.reject(
        new ApiError(
          "Unable to connect to the backend server. Please ensure it is running.",
          { status: 0, code: "NETWORK_ERROR" }
        )
      );
    }

    const { status, data, config } = error.response;
    const reqUrl = config?.url || "";
    const isAuthCredentialEndpoint =
      reqUrl.includes("/auth/login") || reqUrl.includes("/auth/register");

    if (status === 401 && !isAuthCredentialEndpoint) {
      clearStoredToken();
      window.dispatchEvent(new Event("mailmate:unauthorized"));
    }

    const message =
      data?.message ||
      (status >= 500
        ? "A server error occurred. Please try again later."
        : "The request could not be completed.");

    return Promise.reject(
      new ApiError(message, {
        status,
        code: data?.error_code || "HTTP_ERROR",
        details: data?.details || null,
      })
    );
  }
);

export default apiClient;
