import { apiGet, apiPatch, apiPost, getProjects, type ProjectDto } from "@techraq-platform/platform";

interface CommandResult<T> {
  isSuccess: boolean;
  message: string;
  result: T | null;
}

interface PagedResponse<T> {
  data?: T[] | null;
  items?: T[] | null;
  totalCount?: number;
  pageNumber?: number;
  totalPages?: number;
}

export interface RequestListItem {
  requestId: number;
  requestNumber: string;
  requestTypeId: number;
  requestType: string;
  resourceEnvironment: string;
  requestCategoryId?: number;
  accessLevel?: string;
  neededBy?: string;
  accessUntil?: string | null;
  projectId?: number;
  priority?: string;
  businessJustification?: string;
  requesterId?: number;
  createdBy?: number;
  createdDate?: string;
  modifiedBy?: number | null;
  modifiedDate?: string | null;
  raisedDate: string;
  status: string;
}

export interface RequestCategory {
  id: number;
  name: string;
}

export interface RequestType {
  id: number;
  name: string;
}

export interface CreateRequestPayload {
  requestCategoryId: number;
  requestTypeId: number;
  resourceEnvironment: string;
  accessLevel: string;
  neededBy: string;
  accessUntil: string | null;
  projectId: number;
  priority: string;
  businessJustification: string;
}

export const MY_REQUESTS_QUERY_KEY = ["infra-my-requests"] as const;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

function isRequestListItem(value: unknown): value is RequestListItem {
  return isRecord(value) &&
    typeof value.requestId === "number" &&
    typeof value.requestNumber === "string" &&
    typeof value.requestTypeId === "number" &&
    typeof value.requestType === "string" &&
    typeof value.resourceEnvironment === "string" &&
    (value.requestCategoryId === undefined || typeof value.requestCategoryId === "number") &&
    (value.accessLevel === undefined || typeof value.accessLevel === "string") &&
    (value.neededBy === undefined || typeof value.neededBy === "string") &&
    (value.accessUntil === undefined || typeof value.accessUntil === "string" || value.accessUntil === null) &&
    (value.projectId === undefined || typeof value.projectId === "number") &&
    (value.priority === undefined || typeof value.priority === "string") &&
    (value.businessJustification === undefined || typeof value.businessJustification === "string") &&
    (value.requesterId === undefined || typeof value.requesterId === "number") &&
    (value.createdBy === undefined || typeof value.createdBy === "number") &&
    (value.createdDate === undefined || typeof value.createdDate === "string") &&
    (value.modifiedBy === undefined || typeof value.modifiedBy === "number" || value.modifiedBy === null) &&
    (value.modifiedDate === undefined || typeof value.modifiedDate === "string" || value.modifiedDate === null) &&
    typeof value.raisedDate === "string" &&
    typeof value.status === "string";
}

function isDropdownItem<T extends RequestCategory | RequestType>(value: unknown): value is T {
  return isRecord(value) && typeof value.id === "number" && typeof value.name === "string";
}

export async function getMyRequests(signal?: AbortSignal): Promise<RequestListItem[]> {
  const response = await apiGet<CommandResult<PagedResponse<RequestListItem>>>(
    "/infra/requestslist",
    signal,
  );
  if (!response.isSuccess && response.message !== "No requests found.") {
    throw new Error(response.message || "Could not load your requests.");
  }
  if (!response.result || !Array.isArray(response.result.data)) {
    if (!response.isSuccess && response.message === "No requests found.") return [];
    throw new Error(response.message || "Could not load your requests.");
  }
  if (!response.result.data.every(isRequestListItem)) {
    throw new Error("The requests response is invalid.");
  }
  return response.result.data;
}

export async function getRequestCategories(signal?: AbortSignal): Promise<RequestCategory[]> {
  return getDropdownItems("RequestCategory", undefined, signal);
}

export async function getRequestTypes(categoryId: number, signal?: AbortSignal): Promise<RequestType[]> {
  return getDropdownItems("RequestType", categoryId, signal);
}

export async function getRequestProjects(signal?: AbortSignal): Promise<ProjectDto[]> {
  const projects: ProjectDto[] = [];
  const ids = new Set<number>();
  for (let pageNumber = 1; ; pageNumber++) {
    const page = await getProjects(100, pageNumber, "", null, signal);
    for (const project of page.items) {
      if (!isRecord(project) || !Number.isSafeInteger(project.projectId) || project.projectId <= 0 ||
          project.projectId > 2147483647 || typeof project.name !== "string" || !project.name.trim() ||
          ids.has(project.projectId)) {
        throw new Error("The project list response is invalid.");
      }
      ids.add(project.projectId);
    }
    projects.push(...page.items);
    if (projects.length >= page.totalCount) return projects;
    if (page.items.length === 0) throw new Error("The project list response is incomplete.");
  }
}

async function getDropdownItems(type: string, parentId?: number, signal?: AbortSignal): Promise<RequestCategory[]> {
  const items: RequestCategory[] = [];
  for (let pageNumber = 1; ; pageNumber++) {
    const params = new URLSearchParams({ type, pageNumber: String(pageNumber), pageSize: "100" });
    if (parentId !== undefined) params.set("parentId", String(parentId));
    const response = await apiGet<CommandResult<PagedResponse<RequestCategory>>>(
      `/common/getalldropdowns?${params.toString()}`,
      signal,
    );
    if (!response.isSuccess) {
      if (pageNumber === 1 && response.message === "No data found.") return [];
      throw new Error(response.message || `Could not load ${type} options.`);
    }
    const page = response.result;
    if (!page || !Array.isArray(page.data) || !page.data.every(isDropdownItem<RequestCategory>) ||
        page.pageNumber !== pageNumber || !Number.isSafeInteger(page.totalPages) ||
        typeof page.totalPages !== "number" || page.totalPages < pageNumber) {
      throw new Error(`The ${type} options response is invalid.`);
    }
    items.push(...page.data);
    if (pageNumber >= page.totalPages) return items;
  }
}

export async function createRequest(payload: CreateRequestPayload): Promise<{ requestNumber: string }> {
  const response = await apiPost<CommandResult<{ requestNumber: string }>>("/infra/raiserequest", payload);
  if (!response.isSuccess || !response.result) {
    throw new Error(response.message || "Could not create the request.");
  }
  return response.result;
}

export async function cancelRequest(requestId: number) {
  const response = await apiPatch<CommandResult<RequestListItem>>(
    `/infra/requests/${requestId}/cancelrequest`,
  );
  if (!response.isSuccess || !response.result) {
    throw new Error(response.message || "Could not withdraw the request.");
  }
  return response.result;
}
