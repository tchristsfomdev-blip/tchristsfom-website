/**
 * Browser admin API client.
 *
 * Tokens live in localStorage/sessionStorage (XSS-accessible). Prefer httpOnly
 * cookies via a Next BFF if threat model requires it. Never put VERIFICATION_API_KEY
 * or other shared secrets here.
 */

import type { AuthResponse } from "./types";

const ACCESS_KEY = "tchrists-admin-access";
const REFRESH_KEY = "tchrists-admin-refresh";
const USER_KEY = "tchrists-admin-session";
const REMEMBER_KEY = "tchrists-admin-remember";

export class ApiError extends Error {
  status: number;
  details?: unknown;

  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

function apiBase() {
  const base =
    process.env.NEXT_PUBLIC_API_BASE_URL?.trim() ||
    process.env.API_BASE_URL?.trim() ||
    "";
  return base.replace(/\/$/, "");
}

function storage(remember?: boolean): Storage {
  if (typeof window === "undefined") {
    throw new Error("Auth storage is only available in the browser.");
  }
  if (remember === undefined) {
    const flag = window.localStorage.getItem(REMEMBER_KEY);
    return flag === "0" ? window.sessionStorage : window.localStorage;
  }
  return remember ? window.localStorage : window.sessionStorage;
}

export function getStoredTokens() {
  if (typeof window === "undefined") {
    return { accessToken: null as string | null, refreshToken: null as string | null };
  }
  const store = storage();
  return {
    accessToken: store.getItem(ACCESS_KEY),
    refreshToken: store.getItem(REFRESH_KEY),
  };
}

export function getStoredUser<T>(): T | null {
  if (typeof window === "undefined") return null;
  const raw = storage().getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function setAuthSession(auth: AuthResponse, remember: boolean) {
  const primary = storage(remember);
  const other = remember ? window.sessionStorage : window.localStorage;
  other.removeItem(ACCESS_KEY);
  other.removeItem(REFRESH_KEY);
  other.removeItem(USER_KEY);
  primary.setItem(ACCESS_KEY, auth.accessToken);
  primary.setItem(REFRESH_KEY, auth.refreshToken);
  primary.setItem(USER_KEY, JSON.stringify(auth.user));
  window.localStorage.setItem(REMEMBER_KEY, remember ? "1" : "0");
}

export function clearAuthSession() {
  if (typeof window === "undefined") return;
  for (const store of [window.localStorage, window.sessionStorage]) {
    store.removeItem(ACCESS_KEY);
    store.removeItem(REFRESH_KEY);
    store.removeItem(USER_KEY);
  }
}

let refreshPromise: Promise<boolean> | null = null;

async function refreshAccessToken(): Promise<boolean> {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    const { refreshToken } = getStoredTokens();
    if (!refreshToken) return false;
    const base = apiBase();
    if (!base) return false;

    try {
      const response = await fetch(`${base}/v1/auth/refresh`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ refreshToken }),
        cache: "no-store",
      });
      if (!response.ok) {
        clearAuthSession();
        return false;
      }
      const data = (await response.json()) as AuthResponse;
      const remember = window.localStorage.getItem(REMEMBER_KEY) !== "0";
      setAuthSession(data, remember);
      return true;
    } catch {
      clearAuthSession();
      return false;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

type RequestOptions = {
  method?: string;
  body?: unknown;
  auth?: boolean;
  formData?: FormData;
  headers?: Record<string, string>;
  retry?: boolean;
};

async function parseBody(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const base = apiBase();
  if (!base) {
    throw new ApiError(500, "API base URL is not configured.");
  }

  const headers: Record<string, string> = {
    Accept: "application/json",
    ...options.headers,
  };

  if (options.auth !== false) {
    const { accessToken } = getStoredTokens();
    if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  }

  let body: BodyInit | undefined;
  if (options.formData) {
    body = options.formData;
  } else if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(options.body);
  }

  const response = await fetch(`${base}${path}`, {
    method: options.method ?? (options.body || options.formData ? "POST" : "GET"),
    headers,
    body,
    cache: "no-store",
  });

  if (response.status === 401 && options.auth !== false && options.retry !== false) {
    const refreshed = await refreshAccessToken();
    if (refreshed) {
      return apiRequest<T>(path, { ...options, retry: false });
    }
    clearAuthSession();
    throw new ApiError(401, "Session expired");
  }

  const payload = await parseBody(response);

  if (!response.ok) {
    const error =
      payload && typeof payload === "object" && "error" in payload
        ? String((payload as { error: unknown }).error)
        : `Request failed (${response.status})`;
    const details =
      payload && typeof payload === "object" && "details" in payload
        ? (payload as { details?: unknown }).details
        : undefined;
    throw new ApiError(response.status, error, details);
  }

  return payload as T;
}

/**
 * Saves a blob as a file in every browser: the link must be in the document
 * (Firefox) and the object URL must outlive the click (Safari), and iOS Safari
 * without download support falls back to opening the file in a new tab.
 */
export function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  if (typeof anchor.download === "undefined") {
    window.open(url, "_blank", "noopener");
  } else {
    anchor.href = url;
    anchor.download = filename;
    anchor.rel = "noopener";
    anchor.style.display = "none";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  }
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export async function apiDownload(path: string, filename: string) {
  const base = apiBase();
  if (!base) throw new ApiError(500, "API base URL is not configured.");
  const { accessToken } = getStoredTokens();
  const response = await fetch(`${base}${path}`, {
    headers: {
      Authorization: accessToken ? `Bearer ${accessToken}` : "",
    },
    cache: "no-store",
  });
  if (response.status === 401) {
    const refreshed = await refreshAccessToken();
    if (refreshed) return apiDownload(path, filename);
    clearAuthSession();
    throw new ApiError(401, "Session expired");
  }
  if (!response.ok) {
    throw new ApiError(response.status, "Download failed");
  }
  const blob = await response.blob();
  saveBlob(blob, filename);
}
