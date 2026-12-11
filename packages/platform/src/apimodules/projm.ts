import { apiGet } from "../apiconfig";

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
