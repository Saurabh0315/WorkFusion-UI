import { appToast, getJobPostingLookup, type JobPostingLookup } from "@techraq-platform/platform";
import { useEffect, useState } from "react";
import type { Option } from "../candidate/options";
import { staticLookups, USE_STATIC_JOB_DATA } from "./staticData";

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

const cache = new Map<JobPostingLookup, Promise<Option[]>>();

function load(lookup: JobPostingLookup): Promise<Option[]> {
  let hit = cache.get(lookup);
  if (!hit) {
    hit = (USE_STATIC_JOB_DATA ? Promise.resolve(staticLookups[lookup]) : getJobPostingLookup(lookup).then((res) =>
      rowsOf(res).map((row) => {
        const r = row as Record<string, unknown>;
        return { value: String(r.value ?? r.entityId ?? r.id ?? ""), label: String(r.label ?? r.name ?? r.text ?? "") };
      }),
    ));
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
