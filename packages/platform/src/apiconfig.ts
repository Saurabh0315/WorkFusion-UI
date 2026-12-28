import axios, { AxiosError, type AxiosRequestConfig } from "axios";

/**
 * The one HTTP client of the application: an axios instance with the base URL, the bearer token and
 * error handling in one place, and four methods (apiGet, apiPost, apiPut, apiDelete). Pages do not call
 * them directly: each endpoint is a named method in apimodules/<module>.ts (for example getAllAssets)
 * and pages call that. Nothing else imports axios or calls fetch.
 */

// ---------------------------------------------------------------------------------------------
// Errors
// ---------------------------------------------------------------------------------------------

/**
 * Every failed request is thrown as ApiError with the RFC 9457 problem fields copied to the top
 * level (title, detail, errors, correlationId), which is what @techraq/ui-react's AppErrorState,
 * AppForm and table/chart `error` props read.
 */
export class ApiError extends Error {
  readonly status: number;
  readonly title?: string;
  readonly detail?: string;
  readonly errors?: Record<string, string[]>;
  readonly code?: string;
  readonly correlationId?: string;

  constructor(status: number, problem: Record<string, unknown> | null, fallback: string) {
    super(typeof problem?.title === "string" ? problem.title : typeof problem?.message === "string" && problem.message ? problem.message : fallback);
    this.name = "ApiError";
    this.status = status;
    if (problem) {
      if (typeof problem.title === "string") this.title = problem.title;
      if (typeof problem.detail === "string") this.detail = problem.detail;
      if (typeof problem.code === "string") this.code = problem.code;
      if (problem.errors && typeof problem.errors === "object") this.errors = problem.errors as Record<string, string[]>;
      const trace = problem.traceId ?? problem.correlationId;
      if (typeof trace === "string") this.correlationId = trace;
    }
  }
}

// ---------------------------------------------------------------------------------------------
// Authentication
// ---------------------------------------------------------------------------------------------

export type TokenProvider = () => Promise<string | null>;

let tokenProvider: TokenProvider = async () => null;

/** Set once by the shell's auth setup (MSAL in Entra mode, no token in Development mode). */
export function setTokenProvider(provider: TokenProvider) {
  tokenProvider = provider;
}

// ---------------------------------------------------------------------------------------------
// The axios instance
// ---------------------------------------------------------------------------------------------

/**
 * Where the API is. Empty (the default) means the same origin: in development Vite proxies /api to
 * the API (see apps/shell/vite.config.ts); in production set VITE_API_BASE_URL at build time,
 * for example https://api.platform.techraq.com.
 */
const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL ?? "https://localhost:5001/api/").replace(/\/$/, "");

const client = axios.create({
  baseURL: apiBaseUrl || "/api",
  headers: { Accept: "application/json", "Content-Type": "application/json" },
  timeout: 30_000,
});

// Request: attach the bearer token.
client.interceptors.request.use(async (config) => {
  const token = await tokenProvider();
  if (token) config.headers.set("Authorization", `Bearer ${token}`);
  return config;
});

// Response: return the body only; turn every failure into an ApiError.
client.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (error instanceof ApiError || axios.isCancel(error)) throw error;
    if (error instanceof AxiosError) {
      if (error.response) {
        const problem = error.response.data && typeof error.response.data === "object" ? (error.response.data as Record<string, unknown>) : null;
        throw new ApiError(error.response.status, problem, `Request failed (${error.response.status})`);
      }
      throw new ApiError(0, null, error.code === "ECONNABORTED" ? "The request timed out" : "Can't reach the server");
    }
    throw error;
  },
);

// ---------------------------------------------------------------------------------------------
// The four methods
// ---------------------------------------------------------------------------------------------

/** Optional axios settings for one call: query `params`, extra `headers`, `timeout` ... */
export type RequestOptions = Omit<AxiosRequestConfig, "url" | "method" | "data" | "baseURL" | "signal">;

/** GET: read a resource or a list. Pass the AbortSignal from react-query's `queryFn`. */
export async function apiGet<T>(url: string, signal?: AbortSignal, options?: RequestOptions): Promise<T> {
  return (await client.get<T>(url, { ...options, signal })).data;
}

/** POST: create a resource or run an action. */
export async function apiPost<T>(url: string, body?: unknown, options?: RequestOptions): Promise<T> {
  return (await client.post<T>(url, body, options)).data;
}

/** PATCH: partially update a resource or run an action. */
export async function apiPatch<T>(url: string, body?: unknown, options?: RequestOptions): Promise<T> {
  return (await client.patch<T>(url, body, options)).data;
}

/** PUT: replace or update a resource. */
export async function apiPut<T>(url: string, body?: unknown, options?: RequestOptions): Promise<T> {
  return (await client.put<T>(url, body, options)).data;
}

/** DELETE: remove a resource. */
export async function apiDelete<T = void>(url: string, options?: RequestOptions): Promise<T> {
  return (await client.delete<T>(url, options)).data;
}

// ---------------------------------------------------------------------------------------------
// Helpers for list endpoints
// ---------------------------------------------------------------------------------------------

export type QueryValue = string | number | boolean | null | undefined;

/** Builds "?a=1&b=2" from the values that are set (empty, null and undefined are left out). */
export function toQueryString(params: Record<string, QueryValue>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : "";
}

/** The paging shape every module's list endpoint returns (matches PagedResult in .NET). */
export interface PagedResult<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
}
