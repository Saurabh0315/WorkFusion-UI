import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router";
import { apiGet, toQueryString, type PagedResult } from "./apiconfig";

export interface TableQueryState {
  page: number;
  pageSize: number;
  sort?: { id: string; desc: boolean };
  search: string;
}

/**
 * Page, size, sort and search live in the URL (shareable, back button works). Returns the state,
 * an updater, and the query for a server-mode AppTable.
 */
export function usePagedQuery<T>(key: string, path: string, defaults: Partial<TableQueryState> = {}, extra: Record<string, string | undefined> = {}) {
  const [params, setParams] = useSearchParams();
  const state: TableQueryState = {
    page: Number(params.get("page") ?? 1),
    pageSize: Number(params.get("pageSize") ?? defaults.pageSize ?? 25),
    sort: params.get("sort") ? { id: params.get("sort")!, desc: params.get("desc") === "true" } : defaults.sort,
    search: params.get("search") ?? "",
  };

  const update = (patch: Partial<TableQueryState>) => {
    const next = { ...state, ...patch };
    const search = new URLSearchParams(params);
    const set = (name: string, value: string | undefined) => (value ? search.set(name, value) : search.delete(name));
    set("page", next.page > 1 ? String(next.page) : undefined);
    set("pageSize", next.pageSize !== (defaults.pageSize ?? 25) ? String(next.pageSize) : undefined);
    set("sort", next.sort?.id);
    set("desc", next.sort?.desc ? "true" : undefined);
    set("search", next.search || undefined);
    setParams(search, { replace: true });
  };

  const query = useQuery({
    queryKey: [key, state, extra],
    queryFn: ({ signal }) =>
      apiGet<PagedResult<T>>(
        `${path}${toQueryString({
          page: state.page,
          pageSize: state.pageSize,
          sort: state.sort?.id,
          desc: state.sort?.desc,
          search: state.search,
          ...extra,
        })}`,
        signal,
      ),
    placeholderData: keepPreviousData,
  });

  /** Spread into AppTable's `server` prop. */
  const server = {
    totalCount: query.data?.totalCount ?? 0,
    page: state.page,
    pageSize: state.pageSize,
    sort: state.sort,
    stale: query.isPlaceholderData,
    onPageChange: (page: number) => update({ page }),
    onPageSizeChange: (pageSize: number) => update({ pageSize, page: 1 }),
    onSortChange: (sort: { id: string; desc: boolean } | undefined) => update({ sort, page: 1 }),
  };

  return { state, update, query, server };
}
