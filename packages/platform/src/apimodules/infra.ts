import {
  apiDelete,
  apiGet,
  apiPost,
  apiPut,
  type PagedResult,
} from "../apiconfig";

// --------------------------------------------------
// Common Response
// --------------------------------------------------

export interface AssetCommandResult<T> {
  isSuccess: boolean;
  statusCode: number;
  message: string;
  objectId?: string | null;
  result: T;
  errors?: {
    propName: string;
    errorMessage: string;
  }[];
}

export interface AssetNamePreviewResult {
  name: string;
}

// --------------------------------------------------
// Asset List Search DTO
// --------------------------------------------------

export interface AssetListSearchDTO {
  pageNumber: number;
  pageSize: number;
  searchText: string;
  entity: string;
  assetCategory: string;
  subCategory: string;
  manufacturer: string;
  status: string;
  isExport: boolean;
}

export interface AssetPaginationResultDto<T> {
  assets: T[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
}
export interface AssetListSearchDTO {
  pageNumber: number;
  pageSize: number;
  searchText: string;
  entity: string;
  assetCategory: string;
  subCategory: string;
  manufacturer: string;
  status: string;
  isExport: boolean;
}

export interface AssetPaginationResultDto<T> {
  assets: T[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
}
// --------------------------------------------------
// Asset Management
// --------------------------------------------------

/** GET: all assets. */
export async function getAllAssets<T = unknown>():
  Promise<PagedResult<T>> {

  const response = await apiGet<AssetCommandResult<T[]>>(
    "/infra/assets"
  );

  if (!response.isSuccess) {
    throw new Error(
      response.message || "Failed to retrieve assets."
    );
  }

  const items = response.result ?? [];

  return {
    items,
    totalCount: items.length,
    page: 1,
    pageSize: items.length || 25,
  };
}

/** POST: search and list assets with pagination, filters and search. */
export async function getAllAssetsSearched<T = unknown>(
  searchDto: AssetListSearchDTO,
  _signal: AbortSignal
): Promise<PagedResult<T>> {
  const response = await apiPost<AssetPaginationResultDto<T>>(
    "/infra/assets/GetAllAssets",
    searchDto
  );

  return {
    items: response.assets ?? [],
    totalCount: response.totalCount ?? 0,
    page: response.pageNumber ?? 1,
    pageSize: response.pageSize ?? 10,
  };
}

/** POST: create a new asset. */
export function createAsset<T = unknown>(
  body: unknown
): Promise<T> {
  return apiPost<T>("/infra/assets", body);
}

/** GET: asset details by ID. */
export async function getAssetById<T = unknown>(
  id: string,
  signal?: AbortSignal
): Promise<T> {

  const response = await apiGet<AssetCommandResult<T>>(
    `/infra/assets/${id}`,
    signal
  );

  if (!response.isSuccess) {
    throw new Error(
      response.message || "Failed to retrieve asset details."
    );
  }

  return response.result;
}

/** GET: preview automatically generated asset name. */
export async function getAssetNamePreview(
  entityName: string,
  categoryId: number,
  subCategoryId: number,
  signal?: AbortSignal
): Promise<AssetNamePreviewResult> {

  const params = new URLSearchParams({
    entityName,
    categoryId: String(categoryId),
    subCategoryId: String(subCategoryId),
  });

  const response = await apiGet<
    AssetCommandResult<AssetNamePreviewResult>
  >(
    `/infra/assets/name-preview?${params.toString()}`,
    signal
  );

  if (!response.isSuccess) {
    throw new Error(
      response.message || "Failed to generate asset name."
    );
  }

  return response.result;
}

/** PUT: update an existing asset. */
export function updateAsset<T = unknown>(
  id: string,
  body: unknown
): Promise<T> {
  return apiPut<T>(`/infra/assets/${id}`, body);
}

/** GET: asset summary. */
export function getAssetSummary<T = unknown>(
  signal?: AbortSignal
): Promise<T> {
  return apiGet<T>("/infra/assets/summary", signal);
}

/** POST: return an assigned asset to stock. */
export function returnAssetToStock(
  id: string
): Promise<void> {
  return apiPost<void>(`/infra/assets/${id}/return`, {});
}

// --------------------------------------------------
// Asset Image Management
// --------------------------------------------------

/** POST: upload or replace an asset image. */
export function uploadAssetImage<T = unknown>(
  id: string,
  file: File
): Promise<T> {

  const formData = new FormData();

  formData.append("file", file);

  return apiPost<T>(
    `/infra/assets/${id}/image`,
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    }
  );
}

/** GET: retrieve an asset image for preview. */
export function getAssetImage(
  id: string,
  signal?: AbortSignal
): Promise<Blob> {

  return apiGet<Blob>(
    `/infra/assets/${id}/image`,
    signal,
    {
      responseType: "blob",
    }
  );
}

/** DELETE: remove an asset image. */
export function deleteAssetImage<T = unknown>(
  id: string
): Promise<T> {
  return apiDelete<T>(`/infra/assets/${id}/image`);
}

/** DELETE: remove an asset. */
export async function deleteAsset(id: string): Promise<void> {
  await apiDelete<void>(`/infra/assets/${id}`);
}

// --------------------------------------------------
// Access Management
// --------------------------------------------------

/** GET: all roles. */
export function getRoles<T = unknown>(
  signal?: AbortSignal
): Promise<T> {
  return apiGet<T>("/infra/roles", signal);
}
