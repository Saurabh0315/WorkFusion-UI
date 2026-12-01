/**
 * The API client every module uses. Errors are thrown as ApiError with the RFC 9457 problem
 * fields copied to the top level (title, detail, errors, correlationId), which is what
 * @techraq/ui-react's AppErrorState, AppForm and table/chart `error` props read.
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

export type TokenProvider = () => Promise<string | null>;

let tokenProvider: TokenProvider = async () => null;

/** Set once by the shell's auth setup (MSAL in Entra mode, no token in Development mode). */
export function setTokenProvider(provider: TokenProvider) {
  tokenProvider = provider;
}

export type QueryValue = string | number | boolean | null | undefined;

export function toQueryString(params: Record<string, QueryValue>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : "";
}

/**
 * Where the API is. Empty (the default) means the same origin: in development Vite proxies /api to
 * the API (see apps/shell/vite.config.ts); in production set VITE_API_BASE_URL at build time,
 * for example https://api.platform.techraq.com.
 */
const apiBaseUrl: string = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/$/, "");

export async function apiFetch<T>(path: string, init: RequestInit & { signal?: AbortSignal } = {}): Promise<T> {
  const token = await tokenProvider();
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  if (init.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const response = await fetch(`${apiBaseUrl}/api${path}`, { ...init, headers });
  if (!response.ok) {
    let problem: Record<string, unknown> | null = null;
    try {
      problem = (await response.json()) as Record<string, unknown>;
    } catch {
      problem = null;
    }
    throw new ApiError(response.status, problem, `Request failed (${response.status})`);
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export const api = {
  get: <T>(path: string, signal?: AbortSignal) => apiFetch<T>(path, { signal }),
  post: <T>(path: string, body: unknown) => apiFetch<T>(path, { method: "POST", body: JSON.stringify(body) }),
  put: <T>(path: string, body: unknown) => apiFetch<T>(path, { method: "PUT", body: JSON.stringify(body) }),
  delete: <T>(path: string) => apiFetch<T>(path, { method: "DELETE" }),
};

/** The paging shape every module's list endpoint returns (matches PagedResult in .NET). */
export interface PagedResult<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
}
