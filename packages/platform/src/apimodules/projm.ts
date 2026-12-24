import { apiDelete, apiGet, apiPost, apiPut, toQueryString } from "../apiconfig";

interface CommandResult<T> {
  isSuccess: boolean;
  message: string | null;
  result: T | null;
}

function requireMilestoneSuccess<T>(response: CommandResult<T>) {
  if (!response.isSuccess) throw new Error(response.message || "The milestone request failed.");
}

/** GET /pm/milestones?projectId=:id: all milestones for one project. */
export async function getProjectMilestones<T>(projectId: number, signal?: AbortSignal): Promise<T[]> {
  const response = await apiGet<CommandResult<T[]>>(`/pm/milestones${toQueryString({ projectId })}`, signal);
  requireMilestoneSuccess(response);
  if (!Array.isArray(response.result)) throw new Error("The milestone list response is invalid.");
  return response.result;
}

/** GET /pm/milestones/:id: the latest values for a milestone. */
export async function getMilestone<T>(id: number, signal?: AbortSignal): Promise<T> {
  const response = await apiGet<CommandResult<T>>(`/pm/milestones/${id}`, signal);
  requireMilestoneSuccess(response);
  if (response.result == null) throw new Error("The milestone response is invalid.");
  return response.result;
}

export async function createMilestone(body: unknown): Promise<void> {
  requireMilestoneSuccess(await apiPost<CommandResult<never>>("/pm/milestones", body));
}

export async function updateMilestone(id: number, body: unknown): Promise<void> {
  requireMilestoneSuccess(await apiPut<CommandResult<never>>(`/pm/milestones/${id}`, body));
}

export async function deleteMilestone(id: number): Promise<void> {
  requireMilestoneSuccess(await apiDelete<CommandResult<never>>(`/pm/milestones/${id}`));
}

export interface RoleDto {
  roleId: number;
  name: string;
  description: string | null;
  isSystem: boolean;
}

export interface RolePermissionDto {
  id: number;
  roleId: number;
  module: string;
  permission: string;
  permissionLevel: number;
  access: number;
  dataScope: string | null;
}

export interface PermissionListModuleDto {
  id: number;
  module: string;
  page: string;
  action: string;
}

export interface RoleDetailsDto {
  role: RoleDto;
  permissions: RolePermissionDto[];
}

export interface SaveRoleRequest {
  name: string;
  description: string;
}

export interface UpdateRolePermissionRequest {
  roleId: number;
  module: string;
  permission: string;
  permissionLevel: number;
  access: number;
  dataScope: string | null;
}

/** GET /pm/dashboard: the numbers and lists on the PM dashboard. */
export function getDashboard<T = unknown>(signal?: AbortSignal): Promise<T> {
  return apiGet<T>("/pm/dashboard", signal);
}

/** GET /pm/projects/{id}: one project with its members. */
export function getProject<T = unknown>(id: string, signal?: AbortSignal): Promise<T> {
  return apiGet<T>(`/pm/projects/${id}`, signal);
}

/** GET /pm/resources/utilization: how much of each person is allocated. */
export function getUtilization<T = unknown>(signal?: AbortSignal): Promise<T> {
  return apiGet<T>("/pm/resources/utilization", signal);
}

/** GET /pm/Roles/getAllRoles: every role available to the platform. */
export function getAllRoles(signal?: AbortSignal): Promise<RoleDto[]> {
  return apiGet<RoleDto[]>("/pm/Roles/getAllRoles", signal);
}

/** GET /pm/Roles/getAllModules: rows from PermissionList, including each page name. */
export function getAllModules(signal?: AbortSignal): Promise<PermissionListModuleDto[]> {
  return apiGet<PermissionListModuleDto[]>("/pm/Roles/getAllModules", signal);
}

/** GET /pm/Roles/getById/{roleId}: one role and its assigned permissions. */
export function getRoleDetails(roleId: number, signal?: AbortSignal): Promise<RoleDetailsDto> {
  return apiGet<RoleDetailsDto>(`/pm/Roles/getById/${roleId}`, signal);
}

/** POST /pm/Roles/CreateRole: creates a custom role. */
export function createRole(request: SaveRoleRequest): Promise<RoleDto> {
  return apiPost<RoleDto>("/pm/Roles/CreateRole", request);
}

/** PUT /pm/Roles/Update/{roleId}: updates a role's name and description. */
export function updateRole(roleId: number, request: SaveRoleRequest): Promise<RoleDto> {
  return apiPut<RoleDto>(`/pm/Roles/Update/${roleId}`, request);
}

/** GET /pm/Roles/getPermissions: every existing role-permission entry. */
export function getAllRolePermissions(signal?: AbortSignal): Promise<RolePermissionDto[]> {
  return apiGet<RolePermissionDto[]>("/pm/Roles/getPermissions", signal);
}

/** GET /pm/Roles/getRolePermission/{id}: one existing role-permission entry. */
export function getRolePermission(id: number, signal?: AbortSignal): Promise<RolePermissionDto> {
  return apiGet<RolePermissionDto>(`/pm/Roles/getRolePermission/${id}`, signal);
}

/** PUT /pm/Roles/UpdatePermissions/{id}: updates an existing role-permission entry. */
export function updateRolePermission(id: number, request: UpdateRolePermissionRequest): Promise<RolePermissionDto> {
  return apiPut<RolePermissionDto>(`/pm/Roles/UpdatePermissions/${id}`, request);
}

/** PUT /pm/Roles/UpdatePermissions: updates or creates a role/module/action assignment. */
export function upsertRolePermission(request: UpdateRolePermissionRequest): Promise<RolePermissionDto> {
  return apiPut<RolePermissionDto>("/pm/Roles/UpdatePermissions", request);
}

// --------------------------------------------------
// Projects API
// --------------------------------------------------

export interface CreateProjectRequest {
  name: string;
  code: string;
  description: string;
  entityId: number;
  objectives: string;
  tags: string;
  priority: string;
  clientId: number;
  status: string;
  startDate: string; // yyyy-MM-dd
  dueDate: string;
  teamMembers: { userId: number; designation: number; startDate: string; endDate: string; allocation: number }[];
}

export interface ProjectDto {
  projectId: number;
  code: string;
  name: string;
  entityId: number;
  entityName?: string | null;
  clientId: number;
  clientName?: string | null;
  status: string;
  priority: string;
  startDate: string;
  dueDate: string;
  teams: unknown[];
}

/** POST /pm/projects/create: create a new project. */
export function createProject(request: CreateProjectRequest): Promise<ProjectDto> {
  return apiPost<ProjectDto>("/pm/projects/create", request);
}


/** GET /pm/projects/getAll: one page of projects. */
export async function getProjects(pageSize = 10, pageNumber = 1, searchText = "", status: string | null = null, signal?: AbortSignal) {
  const query = new URLSearchParams({ PageSize: String(pageSize), PageNumber: String(pageNumber) });
  if (searchText) query.set("SearchText", searchText);
  if (status) query.set("Status", status);
  const res = await apiGet<{ items?: ProjectDto[]; data?: ProjectDto[]; totalCount: number }>(`/pm/projects/getAll?${query}`, signal);
  return { items: res.items ?? res.data ?? [], totalCount: res.totalCount };
}


/** GET /pm/clients/getAll?entityId=: the clients of one entity. */
export function getClients(entityId: number, signal?: AbortSignal) {
  return apiGet<{ id: number; name: string }[]>(`/pm/clients/getAll?entityId=${entityId}`, signal);
}
export function getActiveEmployees<T = unknown>(): Promise<T[]> {
  return apiGet<T[]>("/hyrio/Employees/GetActiveEmployees");
}