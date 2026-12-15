import { apiGet, apiPost, apiPut, type PagedResult } from "../apiconfig";

export function getAllCommonData<T = unknown>(type: string, parentId: string): Promise<PagedResult<T>> {
  return apiGet<PagedResult<T>>(`/common/dropdowns?type=${type}&parentId=${parentId}`);
}