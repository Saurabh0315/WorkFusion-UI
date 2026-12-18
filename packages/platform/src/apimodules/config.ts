import { apiDelete, apiGet, apiPost, apiPut, type PagedResult } from "../apiconfig";

/** GET /common/getalltypes: get all configuration types for dropdown. */
export function getConfigTypes<T = unknown>(): Promise<T> {
  return apiGet<T>(`/common/getalltypes`);
}

/** GET /common/getalldropdowns?type=Location: get all values of one master list with pagination, sorting, and search. */
export function getAllCommonData<T = unknown>(
  type: string, 
  pageNumber?: number, 
  pageSize?: number, 
  sortBy?: string, 
  sortOrder?: string,
  search?: string
): Promise<PagedResult<T>> {
  let url = `/common/getalldropdowns?type=${encodeURIComponent(type)}`;
  if (pageNumber !== undefined) url += `&pageNumber=${pageNumber}`;
  if (pageSize !== undefined) url += `&pageSize=${pageSize}`;
  if (sortBy !== undefined) url += `&sortBy=${encodeURIComponent(sortBy)}`;
  if (sortOrder !== undefined) url += `&sortOrder=${sortOrder}`;
  if (search !== undefined && search.trim() !== "") url += `&search=${encodeURIComponent(search)}`;
  return apiGet<PagedResult<T>>(url);
}

/** POST /common/createdropdown: adds one value to a master list. */
export function addCommonData<T = unknown>(type: string, body: { name: string; parentId?: number }): Promise<T> {
  return apiPost<T>(`/common/createdropdown`, { type, ...body });
}

/** PUT /common/updatedropdown/:id: updates one value of a master list. */
export function updateCommonData<T = unknown>(id: string, body: { name: string; type: string; parentId?: number }): Promise<T> {
  return apiPut<T>(`/common/updatedropdown/${id}`, { entityId: Number(id), ...body });
}

/** DELETE /common/deletedropdown/:id: removes one value from a master list. */
export function deleteCommonData(id: string): Promise<void> {
  return apiDelete(`/common/deletedropdown/${id}`);
}

/** GET /common/getparentdropdowns?childType=...: get parent dropdown options for a child type. */
export function getParentDropdowns<T = unknown>(
  childType: string,
  pageNumber?: number,
  pageSize?: number
): Promise<T> {
  let url = `/common/getparentdropdowns?childType=${encodeURIComponent(childType)}`;
  if (pageNumber !== undefined) url += `&pageNumber=${pageNumber}`;
  if (pageSize !== undefined) url += `&pageSize=${pageSize}`;
  return apiGet<T>(url);
}
