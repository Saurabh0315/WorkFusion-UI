import { filterProjectRisks, getProjectRisks, searchProjectRisks } from "@techraq-platform/platform";
import { useQuery } from "@tanstack/react-query";
import type { ProjectRisk, RiskFilters } from "../model";

export const riskKey = (projectId: number | null) => ["pm-risks", projectId] as const;
export const emptyRiskFilters: RiskFilters = { type: null, severity: null, status: null, ownerId: null };

export function useRisks(projectId: number | null, search = "", filters = emptyRiskFilters) {
  const searchText = search.trim();
  const filtered = Object.values(filters).some((value) => value !== null);
  return useQuery({
    queryKey: searchText || filtered ? [...riskKey(projectId), { searchText, filters }] : riskKey(projectId),
    queryFn: async ({ signal }) => {
      if (projectId === null) throw new Error("A saved project is required to load risks and issues.");
      const validate = (risks: ProjectRisk[]) => {
        if (risks.some((risk) => risk.projectId !== projectId || !Number.isSafeInteger(risk.riskId) || risk.riskId <= 0)) throw new Error("The risk response contains an invalid item or a different project.");
        return risks;
      };
      if (searchText && filtered) {
        // The backend exposes independent search and filter endpoints, not a combined one.
        const [matches, filteredRisks] = await Promise.all([
          searchProjectRisks<ProjectRisk>(projectId, searchText, signal).then(validate),
          filterProjectRisks<ProjectRisk>(projectId, filters, signal).then(validate),
        ]);
        const ids = new Set(matches.map((risk) => risk.riskId));
        return filteredRisks.filter((risk) => ids.has(risk.riskId));
      }
      if (searchText) return validate(await searchProjectRisks<ProjectRisk>(projectId, searchText, signal));
      if (filtered) return validate(await filterProjectRisks<ProjectRisk>(projectId, filters, signal));
      return validate(await getProjectRisks<ProjectRisk>(projectId, signal));
    },
    enabled: projectId !== null,
    retry: false,
  });
}

export function riskTone<T extends string>(value: string, tones: Record<string, T>): T | "mute" {
  return Object.entries(tones).find(([key]) => key === value)?.[1] ?? "mute";
}

/** SQL DateTime audit values are UTC, even when serialized without a zone suffix. */
export const riskCreatedAt = (value: string) => /(?:Z|[+-]\d{2}:\d{2})$/i.test(value) ? value : `${value}Z`;
