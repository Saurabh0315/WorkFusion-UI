import { ApiError } from "./apiconfig";
import type { PagedResult } from "./api";

/**
 * Static (mock) API for development without a backend. Each module lists its own routes in
 * `src/mocks.ts` and exposes them as `ModuleManifest.mocks`; the shell registers them at start-up.
 * Pages and hooks are unchanged: `api.get/post/...` and `usePagedQuery` are answered from here
 * while mocking is on. Turn it off with VITE_USE_MOCK=false to talk to the real API.
 */
export type MockMethod = "GET" | "POST" | "PUT" | "DELETE";

export interface MockRequest {
  /** Values of `:name` segments in the route path. */
  params: Record<string, string>;
  query: URLSearchParams;
  body: unknown;
}

export interface MockRoute {
  method: MockMethod;
  /** Path after /api, for example "/pm/projects/:id". */
  path: string;
  handler: (request: MockRequest) => unknown;
}

const routes: MockRoute[] = [];

export const mockEnabled: boolean = import.meta.env.VITE_USE_MOCK !== "false";

export function registerMocks(list: readonly MockRoute[]) {
  routes.push(...list);
}

const toRegex = (path: string) => new RegExp(`^${path.replace(/:[A-Za-z]+/g, "([^/]+)")}$`);
const paramNames = (path: string) => [...path.matchAll(/:([A-Za-z]+)/g)].map((m) => m[1]!);

const wait = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(new DOMException("Aborted", "AbortError"));
    });
  });

export async function mockFetch<T>(method: string, fullPath: string, body: unknown, signal?: AbortSignal): Promise<T> {
  await wait(250, signal);
  const [path = "", search = ""] = fullPath.split("?");
  for (const route of routes) {
    if (route.method !== method) continue;
    const match = toRegex(route.path).exec(path);
    if (!match) continue;
    const params = Object.fromEntries(paramNames(route.path).map((name, i) => [name, decodeURIComponent(match[i + 1]!)]));
    const result = route.handler({ params, query: new URLSearchParams(search), body });
    return (result === undefined ? undefined : structuredClone(result)) as T;
  }
  throw new ApiError(404, { title: "Not found", detail: `No mock for ${method} ${path}` }, "Not found");
}

/** Filters (search over text fields), sorts and pages a list like the real list endpoints do. */
export function paginate<T extends object>(items: readonly T[], query: URLSearchParams): PagedResult<T> {
  const page = Math.max(1, Number(query.get("page") ?? 1));
  const pageSize = Math.max(1, Number(query.get("pageSize") ?? 25));
  const search = (query.get("search") ?? "").trim().toLowerCase();
  const sort = query.get("sort");
  const desc = query.get("desc") === "true";

  let rows = [...items];
  if (search) rows = rows.filter((row) => Object.values(row).some((v) => typeof v === "string" && v.toLowerCase().includes(search)));
  if (sort) {
    rows.sort((a, b) => {
      const x = (a as Record<string, unknown>)[sort];
      const y = (b as Record<string, unknown>)[sort];
      const result = typeof x === "number" && typeof y === "number" ? x - y : String(x ?? "").localeCompare(String(y ?? ""));
      return desc ? -result : result;
    });
  }
  return { items: rows.slice((page - 1) * pageSize, page * pageSize), totalCount: rows.length, page, pageSize };
}
