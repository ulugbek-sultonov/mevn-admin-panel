import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";
import type { AuthResponse } from "@/models/basic";
import type { FieldError } from "@/models/catalog";

export const TOKEN_KEY = "accessToken";

/** Every request goes through this instance; components never call axios directly. */
export const api = axios.create({
  // Empty VITE_API_URL (production): the API is on the same origin under /api.
  baseURL: `${import.meta.env.VITE_API_URL ?? ""}/api`,
  // the refresh token lives in an httpOnly cookie
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.setAuthorization(`Bearer ${token}`);
  return config;
});

// Parallel 401s share one refresh request instead of racing to rotate the cookie.
let refreshing: Promise<AuthResponse> | null = null;
/** Rotates the tokens with the refresh cookie; the response also carries the user. */
export function refreshToken(): Promise<AuthResponse> {
  refreshing ??= axios
    .post<AuthResponse>(`${api.defaults.baseURL}/auth/refresh`, undefined, { withCredentials: true })
    .then(({ data }) => {
      localStorage.setItem(TOKEN_KEY, data.accessToken);
      return data;
    })
    .finally(() => (refreshing = null));
  return refreshing;
}

type RetryConfig = InternalAxiosRequestConfig & { _retried?: boolean };

api.interceptors.response.use(undefined, async (error: AxiosError) => {
  const config = error.config as RetryConfig | undefined;
  if (error.response?.status !== 401 || !config || config._retried || config.url?.startsWith("/auth/")) throw error;

  config._retried = true;
  try {
    await refreshToken();
  } catch {
    localStorage.removeItem(TOKEN_KEY);
    // full reload drops every store; the router guard sends the user to the login page
    window.location.assign(`/auth?redirect=${encodeURIComponent(location.pathname + location.search)}`);
    throw error;
  }
  return api(config);
});

/** Text to show for a failed request: the backend's `message`, else a generic one. */
export function errorMessage(e: unknown, fallback = "Error"): string {
  if (e instanceof AxiosError) return (e.response?.data as { message?: string } | undefined)?.message ?? e.message;
  return e instanceof Error ? e.message : fallback;
}

/** `{ field: message }` from a 400 validation response, for `AppFormField :error-text`. */
export function fieldErrors(e: unknown): Record<string, string> {
  if (!(e instanceof AxiosError)) return {};
  const errors = (e.response?.data as { details?: { errors?: FieldError[] } } | undefined)?.details?.errors ?? [];
  return Object.fromEntries(errors.map((err) => [err.path, err.msg]));
}
