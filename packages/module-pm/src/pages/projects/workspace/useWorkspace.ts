import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { ProjectDetail } from "../model";
import { seedWorkspace } from "./seed";
import { ACTOR } from "./seed";
import type { ActivityArea, Workspace } from "./types";

/** The open projects' workspaces, kept in memory (seeded the first time a project is opened). */
const store = new Map<string, Workspace>();

export const workspaceOf = (p: ProjectDetail, today: string) => {
  let ws = store.get(p.id);
  if (!ws) {
    ws = seedWorkspace(p, today);
    store.set(p.id, ws);
  }
  return ws;
};

export const dropWorkspace = (id: string) => store.delete(id);

/** Adds a line to the activity tab. */
export function logActivity(ws: Workspace, area: ActivityArea, text: string) {
  ws.activity.unshift({ id: `A${Date.now()}${ws.activity.length}`, day: "Today", time: "Just now", who: ACTOR, area, text });
}

/**
 * A project's workspace for the tabs. `act(change)` applies a change to the stored workspace and reloads the tabs
 * (the data is static for now, so there is no request).
 */
export function useWorkspace(project: ProjectDetail, today: string) {
  const queryClient = useQueryClient();
  const key = ["pm-workspace", project.id];
  const query = useQuery({ queryKey: key, queryFn: () => structuredClone(workspaceOf(project, today)) });
  const act = (change: (ws: Workspace) => void) => {
    change(workspaceOf(project, today));
    void queryClient.invalidateQueries({ queryKey: key });
  };
  return { ws: query.data, act };
}
