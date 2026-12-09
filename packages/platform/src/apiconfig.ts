import axios, { AxiosError, type AxiosAdapter, type AxiosRequestConfig, type InternalAxiosRequestConfig } from "axios";
import { mockEnabled, mockFetch } from "./mock";

/**
 * The one HTTP client of the application: an axios instance with the base URL, the bearer token and
 * error handling in one place, and four methods (GET, POST, PUT, DELETE) that every module uses
 * through `api`. Modules never import axios or call fetch themselves.
 *
 *   import { api } from "@techraq-platform/platform";
 *   api.get<Project[]>("/pm/projects", signal);
 *   api.post<Project>("/pm/projects", body);
 *   api.put<Project>(`/pm/projects/${id}`, body);
 *   api.delete<void>(`/pm/projects/${id}`);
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
    super(typeof problem?.title === "string" ? problem.title : fallback);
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
const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/$/, "");

/** Answers from the modules' static data (see mock.ts) instead of the network while mocking is on. */
const mockAdapter: AxiosAdapter = async (config) => {
  const body = typeof config.data === "string" && config.data ? (JSON.parse(config.data) as unknown) : config.data;
  const data = await mockFetch<unknown>((config.method ?? "get").toUpperCase(), config.url ?? "", body, config.signal as AbortSignal | undefined);
  return { data, status: data === undefined ? 204 : 200, statusText: "OK", headers: {}, config: config as InternalAxiosRequestConfig };
};

const client = axios.create({
  baseURL: `${apiBaseUrl}/api`,
  headers: { Accept: "application/json", "Content-Type": "application/json" },
  timeout: 30_000,
  ...(mockEnabled ? { adapter: mockAdapter } : {}),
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

/** PUT: replace or update a resource. */
export async function apiPut<T>(url: string, body?: unknown, options?: RequestOptions): Promise<T> {
  return (await client.put<T>(url, body, options)).data;
}

/** DELETE: remove a resource. */
export async function apiDelete<T = void>(url: string, options?: RequestOptions): Promise<T> {
  return (await client.delete<T>(url, options)).data;
}

export const api = {
  get: apiGet,
  post: apiPost,
  put: apiPut,
  delete: apiDelete,
};
