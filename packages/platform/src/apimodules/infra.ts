import { apiGet, apiPost, type PagedResult } from "../apiconfig";

/** GET /infra/assets: all assets (one page). Say the row type: getAllAssets<AssetListItem>(). */
export function getAllAssets<T = unknown>(): Promise<PagedResult<T>> {
  return apiGet<PagedResult<T>>("/infra/assets");
}

/** POST /infra/assets: registers a new asset. */
export function createAsset<T = unknown>(body: unknown): Promise<T> {
  return apiPost<T>("/infra/assets", body);
}

/** GET /infra/assets/summary: the totals shown above the asset list. */
export function getAssetSummary<T = unknown>(signal?: AbortSignal): Promise<T> {
  return apiGet<T>("/infra/assets/summary", signal);
}

/** POST /infra/assets/{id}/return: marks an assigned asset as back in stock. */
export function returnAssetToStock(id: string): Promise<void> {
  return apiPost<void>(`/infra/assets/${id}/return`, {});
}

/** GET /infra/roles: all roles. */
export function getRoles<T = unknown>(signal?: AbortSignal): Promise<T> {
  return apiGet<T>("/infra/roles", signal);
}

