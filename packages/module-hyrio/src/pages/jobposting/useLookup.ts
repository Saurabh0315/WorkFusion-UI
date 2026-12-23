import { appToast, getActiveUsers, getCommonData, type JobPostingLookup } from "@techraq-platform/platform";
import { useEffect, useState } from "react";
import type { Option } from "../candidate/options";

/** The rows of a lookup response, whether it is a plain array or wrapped in `result`, `items` or `data`. */
function rowsOf(res: unknown): unknown[] {
  if (Array.isArray(res)) return res;
  if (res && typeof res === "object") {
    for (const key of ["result", "items", "data"]) {
      const inner = (res as Record<string, unknown>)[key];
      if (inner !== undefined && inner !== null) return rowsOf(inner);
    }
  }
  return [];
}

/** The master list (GET /common/getalldropdowns `type`) behind each lookup; the people lists come from the active employees instead. */
const commonType: Record<Exclude<JobPostingLookup, "recruiter" | "hiringManager">, string> = {
  department: "Department",
  jobType: "Job Type",
  location: "Location",
  workMode: "Work Mode",
  primarySkill: "Skill",
  secondarySkill: "Skill",
  priority: "Hiring Priority",
  status: "JobWorkflowStatus",
};

const first = (r: Record<string, unknown>, keys: string[]) => {
  for (const k of keys) if (r[k] !== undefined && r[k] !== null && r[k] !== "") return String(r[k]);
  return "";
};

const cache = new Map<JobPostingLookup, Promise<Option[]>>();

function load(lookup: JobPostingLookup): Promise<Option[]> {
  let hit = cache.get(lookup);
  if (!hit) {
    const people = lookup === "recruiter" || lookup === "hiringManager";
    hit = (people ? getActiveUsers<unknown>() : getCommonData<unknown>(commonType[lookup])).then((res) => {
      // The employees answer is { result: [{ employees: [{ entityId, name, ... }], totalCount }] }: the people are inside the first item.
      const rows = rowsOf(res).flatMap((row) => {
        const inner = (row as { employees?: unknown }).employees;
        return Array.isArray(inner) ? inner : [row];
      });
      return rows.map((row) => {
        const r = row as Record<string, unknown>;
        return { value: first(r, ["entityId", "id", "value"]), label: first(r, ["name", "label", "text"]) };
      });
    });
    cache.set(lookup, hit);
    // A failed load is forgotten so the next screen tries again.
    hit.catch(() => cache.delete(lookup));
  }
  return hit;
}

/** The choices of one job posting lookup (department, location, skills ...), loaded once and shared. */
export function useLookup(lookup: JobPostingLookup) {
  const [options, setOptions] = useState<Option[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let live = true;
    load(lookup)
      .then((list) => live && setOptions(list))
      .catch(() => appToast.error(`Could not load the ${lookup} list`, { id: `lookup-${lookup}` }))
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, [lookup]);
  return { options, loading };
}
