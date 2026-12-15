import { apiDelete, apiGet, apiPost, apiPut, type PagedResult } from "../apiconfig";

/** GET /common/dropdowns: every value of one master list (`type` is "Manufacturer", "Asset Category" ...). */
export function getAllCommonData<T = unknown>(type: string, parentId: string): Promise<PagedResult<T>> {
  return apiGet<PagedResult<T>>(`/common/dropdowns?type=${encodeURIComponent(type)}&parentId=${parentId}`);
}

/** POST /common/dropdowns: adds one value to a master list. */
export function addCommonData<T = unknown>(type: string, body: { name: string }): Promise<T> {
  return apiPost<T>("/common/dropdowns", { entityId: 0, type, ...body });
}

/** PUT /common/dropdowns/:id: renames one value of a master list. */
export function updateCommonData<T = unknown>(type: string, id: string, body: { name: string }): Promise<T> {
  return apiPut<T>(`/common/dropdowns/${id}`, { entityId: Number(id), type, ...body });
}

/** DELETE /common/dropdowns/:id: removes one value from a master list. */
export function deleteCommonData(type: string, id: string): Promise<void> {
  return apiDelete(`/common/dropdowns/${id}?type=${encodeURIComponent(type)}`);
}
