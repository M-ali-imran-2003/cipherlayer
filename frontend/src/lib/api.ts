import type { CiphersResponse, DbHealthResponse, HealthResponse } from "./types";

/** Backend address. Set VITE_API_URL in frontend/.env.local (dev) or in Vercel's settings (production). */
export const API_URL: string = (import.meta.env.VITE_API_URL ?? "http://localhost:8000").replace(/\/+$/, "");

/** Every backend error has the shape {detail, code}; this class carries both plus the HTTP status. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

export interface RequestOptions {
  method?: "GET" | "POST";
  body?: BodyInit | null;
  headers?: Record<string, string>;
  /** Abort after this many milliseconds (default 20 s). */
  timeoutMs?: number;
}

async function toApiError(res: Response): Promise<ApiError> {
  try {
    const data = await res.json();
    if (data && typeof data.detail === "string") {
      return new ApiError(res.status, typeof data.code === "string" ? data.code : "error", data.detail);
    }
  } catch {
    /* body was not JSON */
  }
  return new ApiError(res.status, "http_error", `The server answered with an error (${res.status}).`);
}

/** Low-level request. Returns the Response for 2xx, throws ApiError otherwise. */
export async function rawRequest(path: string, options: RequestOptions = {}): Promise<Response> {
  const { method = "GET", body = null, headers, timeoutMs = 20_000 } = options;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, { method, body, headers, signal: controller.signal });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new ApiError(0, "timeout", "The server took too long to respond. Please try again.");
    }
    throw new ApiError(0, "network_error", "Cannot reach the server. Check your connection and try again.");
  } finally {
    clearTimeout(timer);
  }
  if (!res.ok) throw await toApiError(res);
  return res;
}

export async function requestJson<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const res = await rawRequest(path, options);
  return (await res.json()) as T;
}

/** JSON POST helper used by the Visualizer and the Lab. */
export function postJson<T>(path: string, payload: unknown, options: RequestOptions = {}): Promise<T> {
  return requestJson<T>(path, {
    ...options,
    method: "POST",
    body: JSON.stringify(payload),
    headers: { "Content-Type": "application/json", ...options.headers },
  });
}

export const api = {
  /** Wakes the (free-tier) server. The first call after idle can take about a minute. */
  health: (options: RequestOptions = {}) => requestJson<HealthResponse>("/api/health", { timeoutMs: 75_000, ...options }),
  healthDb: () => requestJson<DbHealthResponse>("/api/health/db"),
  ciphers: () => requestJson<CiphersResponse>("/api/ciphers"),
};

export function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : "Something went wrong.";
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
