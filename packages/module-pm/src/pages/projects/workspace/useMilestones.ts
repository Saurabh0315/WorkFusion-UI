import { getProjectMilestones } from "@techraq-platform/platform";
import { useQuery } from "@tanstack/react-query";
import type { ProjectMilestone } from "../model";
import { MILESTONE_STATUSES, type MilestoneStatus } from "./types";
import { milestoneTone } from "./parts";

export const milestoneKey = (projectId: number | null) => ["pm-milestones", projectId] as const;

export function useMilestones(projectId: number | null) {
  return useQuery({
    queryKey: milestoneKey(projectId),
    queryFn: async ({ signal }) => {
      if (projectId === null) throw new Error("A saved project is required to load milestones.");
      const milestones = await getProjectMilestones<ProjectMilestone>(projectId, signal);
      if (milestones.some((milestone) => milestone.projectId !== projectId)) throw new Error("The milestone response contains a different project.");
      return milestones;
    },
    enabled: projectId !== null,
    retry: false,
  });
}

export const milestoneDate = (targetDate: string) => targetDate.slice(0, 10);

export function milestoneStatusTone(status: string | null) {
  const known: MilestoneStatus | undefined = MILESTONE_STATUSES.find((value) => value === status);
  return known ? milestoneTone[known] : "mute";
}
