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

/** GET /pm/projects/getAll: a page of projects from the project service. */
export async function getProjects<T>(pageNumber: number, pageSize: number, searchText: string, status: string | null, signal?: AbortSignal) {
  const response = await apiGet<{ items: T[]; totalCount: number; pageNumber: number; pageSize: number }>(
    `/pm/projects/getAll${toQueryString({ pageNumber, pageSize, searchText, status })}`,
    signal,
  );
  if (!Array.isArray(response.items)) throw new Error("The project list response is invalid.");
  return { items: response.items, totalCount: response.totalCount, page: response.pageNumber, pageSize: response.pageSize };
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
