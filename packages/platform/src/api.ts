/**
 * Public entry for the API client. The axios setup, ApiError, the token provider and the four
 * methods (GET, POST, PUT, DELETE) live in ./apiconfig.ts.
 */
export { api, apiGet, apiPost, apiPut, apiDelete, ApiError, setTokenProvider, type RequestOptions, type TokenProvider } from "./apiconfig";

export type QueryValue = string | number | boolean | null | undefined;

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
