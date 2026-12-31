import {
  apiDelete,
  apiGet,
  apiPost,
  apiPut,
  toQueryString,
  type PagedResult,
} from "../apiconfig";

export interface ServerInventoryRow {
  serverId: number;
  serverMasterId: number;
  serverMasterName: string;
  hostname: string;
  providerId: number;
  provider: string;
  location: string;
  environment: string;
  ipAddress: string;
  osVersion: string;
  osVersionName: string;
  specifications: string | null;
  rolePurpose: string | null;
  adminTypeName: string;
  ownerUserId: number;
  owner: string;
  status: string;
}

export interface ServerInventoryDetail {
  serverId: number;
  serverMasterId: number;
  serverMasterName: string;
  hostname: string;
  providerId: number;
  providerName: string;
  location: string;
  environment: string;
  ipAddress: string;
  osVersion: string;
  osVersionName: string;
  specifications: string | null;
  rolePurpose: string | null;
  adminType: string;
  ownerUserId: number;
  ownerName: string;
  description: string | null;
  status: string;
  users: { serverInventoryUserId: number; userId: number; userName: string; accessDate: string; privilege: string }[];
  terminations: { userId: number }[];
}

export interface ServerInventoryList {
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  data: ServerInventoryRow[];
  stats: { total: number; running: number; stopped: number; deleted: number; terminated: number };
}

export interface ServerInventoryFilters {
  serverMasterId?: number;
  providerId?: number;
  environment?: string;
  status?: string;
  search?: string;
  pageNumber: number;
  pageSize: number;
}

export interface UpdateServerInventory {
  serverMasterId: number;
  hostname: string;
  providerId: number;
  location: string;
  environment: string;
  ipAddress: string;
  osVersion: string;
  specifications: string;
  rolePurpose: string;
  adminType: string;
  ownerUserId: number;
  description: string | null;
}

export interface CreateServerInventory extends UpdateServerInventory {
  isDecommissioned: false;
  users: { userId: number; accessDate: string; privilege: string }[];
}

export interface ServerInventoryRevocation {
  userId: number;
  revokeAccess: boolean;
  revokeDate: string | null;
  terminationReasonId: number | null;
  terminationDate: string | null;
  comments: string | null;
}

function requireServerInventoryResult<T>(response: AssetCommandResult<T>, context: string): T {
  if (!response.isSuccess || response.result == null) {
    throw new Error(response.message || `Unable to ${context}.`);
  }
  return response.result;
}

export async function getServerInventory(filters: ServerInventoryFilters, signal?: AbortSignal): Promise<ServerInventoryList> {
  const response = await apiGet<AssetCommandResult<ServerInventoryList>>(
    `/infra/serverinventory${toQueryString({ ...filters })}`, signal,
  );
  const isEmpty = !response.isSuccess && response.statusCode === 200 && response.message === "No servers found."
    && response.result?.totalCount === 0 && Array.isArray(response.result.data);
  const result = isEmpty ? response.result : requireServerInventoryResult(response, "load server inventory");
  if (!Array.isArray(result.data) || !result.stats) {
    throw new Error("The server inventory response is invalid.");
  }
  return result;
}

export async function getServerInventoryDetail(serverId: number, signal?: AbortSignal): Promise<ServerInventoryDetail> {
  const response = await apiGet<AssetCommandResult<ServerInventoryDetail>>(`/infra/serverinventory/${serverId}`, signal);
  const result = requireServerInventoryResult(response, "load server details");
  if (!Array.isArray(result.users) || !Array.isArray(result.terminations)) {
    throw new Error("The server details response is invalid.");
  }
  return result;
}

export async function createServerInventory(request: CreateServerInventory): Promise<void> {
  const response = await apiPost<AssetCommandResult<ServerInventoryDetail>>("/infra/serverinventory", request);
  requireServerInventoryResult(response, "create server");
}

export async function updateServerInventory(serverId: number, request: UpdateServerInventory): Promise<void> {
  const response = await apiPut<AssetCommandResult<ServerInventoryDetail>>(`/infra/serverinventory/${serverId}`, request);
  requireServerInventoryResult(response, "update server");
}

export async function decommissionServerInventory(serverId: number): Promise<string> {
  const response = await apiDelete<AssetCommandResult<ServerInventoryDetail>>(`/infra/serverinventory/${serverId}`);
  requireServerInventoryResult(response, "decommission server");
  return response.message;
}

export async function revokeServerInventoryAccess(serverId: number, requests: ServerInventoryRevocation[]): Promise<void> {
  const response = await apiPost<AssetCommandResult<{ serverId: number; entriesAdded: number }>>(
    `/infra/serverinventory/${serverId}/revoke`, requests,
  );
  requireServerInventoryResult(response, "save revocation");
}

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

  // New search filters
  categoryId?: number | null;
  subCategoryId?: number | null;
  employeeId?: string | null;
  serviceTag?: string | null;
  fromDate?: string | null;
  toDate?: string | null;

  isExport: boolean;
}

export interface AssetPaginationResultDto<T> {
  assets: T[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
}

// --------------------------------------------------
// Asset Master Dropdowns
// --------------------------------------------------

export interface AssetMasterDropdownItem {
  id: number;
  name: string;
}

interface AssetMasterDropdownPage {
  data: AssetMasterDropdownItem[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

/** GET: retrieve all pages of asset master dropdown values. */
export async function getAssetMasterDropdowns(
  type: string,
  parentId = 0,
  signal?: AbortSignal
): Promise<AssetMasterDropdownItem[]> {
  const items: AssetMasterDropdownItem[] = [];
  const pageSize = 100;

  for (let pageNumber = 1; ; pageNumber++) {
    const params = new URLSearchParams({
      type,
      pageNumber: String(pageNumber),
      pageSize: String(pageSize),
    });

    if (parentId > 0) {
      params.set("parentId", String(parentId));
    }

    const response = await apiGet<
      AssetCommandResult<AssetMasterDropdownPage>
    >(
      `/common/getalldropdowns?${params.toString()}`,
      signal
    );

    // Handle empty dropdown results
    if (
      !response.isSuccess &&
      response.statusCode === 200 &&
      response.message === "No data found." &&
      response.result?.data?.length === 0
    ) {
      break;
    }

    // Handle actual API errors
    if (!response.isSuccess || !response.result) {
      throw new Error(
        response.message || "Failed to load dropdown values."
      );
    }

    const page = response.result;

    if (!Array.isArray(page.data)) {
      throw new Error("Invalid dropdown response.");
    }

    items.push(...page.data);

    if (!page.hasNextPage || pageNumber >= page.totalPages) {
      break;
    }
  }

  return items;
}
/** POST: search and list assets with pagination. */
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
// --------------------------------------------------
// Export Assets
// --------------------------------------------------

/** POST: export filtered assets to Excel. */
export function exportAssets(
  searchDto: AssetListSearchDTO
): Promise<Blob> {

  return apiPost<Blob>(
    "/infra/assets/ExportAssets",
    {
      ...searchDto,
      isExport: true,
    },
    {
      responseType: "blob",
    }
  );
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

  return apiPost<void>(
    `/infra/assets/${id}/return`,
    {}
  );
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
export async function deleteAsset(
  id: string
): Promise<void> {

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

// --------------------------------------------------
// Employee Lookup for Asset Management
// --------------------------------------------------

export interface EmployeeLookupItem {
  id: string;
  employeeId: string;
  name: string;
  isActive: boolean;
}

export async function getEmployeesForAssetFilter():
  Promise<EmployeeLookupItem[]> {

  const response = await apiGet<{
    isSuccess: boolean;
    message: string;
    result: {
      employees: EmployeeLookupItem[];
      totalCount: number;
    };
  }>("/hyrio/Employees/GetAllEmployees");

  if (!response.isSuccess) {
    throw new Error(
      response.message || "Unable to retrieve employees."
    );
  }

  return response.result?.employees ?? [];
}
// --------------------------------------------------
// Asset Repair History
// --------------------------------------------------

export interface RepairHistorySearchDTO {
  pageNumber: number;
  pageSize: number;
  categoryId?: number | null;
  subCategoryId?: number | null;
  assetId?: string | null;
  statusIds?: number[];
}

export interface RepairHistoryListingDto {
  repairHistoryId: string;
  assetId: string;
  assetNumber: string;
  category: string;
  subCategory: string;
  issueType: string;
  requestDate: string;
  resolvedDate: string | null;
  assignedTo: string | null;
  status: string;
}

export interface RepairHistoryPaginationResultDto {
  repairHistories: RepairHistoryListingDto[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
}

/** POST: retrieve repair history with pagination. */
export async function getAllRepairHistories(
  searchDto: RepairHistorySearchDTO,
  _signal?: AbortSignal
): Promise<PagedResult<RepairHistoryListingDto>> {

  const response =
    await apiPost<RepairHistoryPaginationResultDto>(
      "/infra/assetrepairhistory/GetAllRepairHistories",
      searchDto
    );

  return {
    items: response.repairHistories ?? [],
    totalCount: response.totalCount ?? 0,
    page: response.pageNumber ?? 1,
    pageSize: response.pageSize ?? 10,
  };
}

/** Download all repairs matching the applied listing filters. */
export function exportRepairHistories(
  searchDto: RepairHistorySearchDTO
): Promise<Blob> {
  return apiPost<Blob>(
    "/infra/assetrepairhistory/ExportRepairHistories",
    { ...searchDto, isExport: true },
    { responseType: "blob" }
  );
}

// Repair history details and row actions
export interface RepairUpdateBody {
  issueTypeId: number;
  requestDate: string;
  requestRemarks: string | null;
  vendorId: number | null;
  assignDate: string | null;
  estimateDate: string | null;
  priorityId: number | null;
  assignmentRemarks: string | null;
  assignedUserId: string | null;
  isWarrantyCovered: boolean | null;
  statusId: number;
  resolvedDate: string | null;
}

export interface RepairDetails extends RepairUpdateBody {
  repairHistoryId: string;
  assetId: string;
  imageName: string | null;
}

function repairUrl(id: string) {
  return "/infra/assetrepairhistory/" + encodeURIComponent(id);
}

function readRepair(response: AssetCommandResult<RepairDetails>, id: string) {
  if (!response.isSuccess ||
      response.result?.repairHistoryId?.toLowerCase() !== id.toLowerCase()) {
    throw new Error(response.message || "Unexpected repair response.");
  }
  return response.result;
}

export async function getRepairById(id: string, signal?: AbortSignal) {
  return readRepair(await apiGet<AssetCommandResult<RepairDetails>>(
    repairUrl(id), signal
  ), id);
}

export async function updateRepair(id: string, body: RepairUpdateBody) {
  return readRepair(await apiPut<AssetCommandResult<RepairDetails>>(
    repairUrl(id), body
  ), id);
}

export async function deleteRepair(id: string) {
  const response = await apiDelete<AssetCommandResult<unknown>>(repairUrl(id));
  if (!response.isSuccess) {
    throw new Error(response.message || "Unable to delete repair.");
  }
}
