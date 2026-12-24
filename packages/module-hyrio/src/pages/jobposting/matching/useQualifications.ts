import { appToast, getCommonData } from "@techraq-platform/platform";
import { useEffect, useState } from "react";
import { COMMON } from "../../candidate/options";

export interface QualificationOption {
  value: string;
  label: string;
}

const rowsOf = (res: unknown): Record<string, unknown>[] => {
  if (Array.isArray(res)) return res as Record<string, unknown>[];
  if (res && typeof res === "object") {
    for (const key of ["items", "result", "data"]) {
      const inner = (res as Record<string, unknown>)[key];
      if (inner !== undefined && inner !== null) return rowsOf(inner);
    }
  }
  return [];
};

const toOptions = (res: unknown): QualificationOption[] =>
  rowsOf(res).map((r) => ({ value: String(r.entityId ?? r.id ?? r.value ?? ""), label: String(r.name ?? r.label ?? r.text ?? "") })).filter((o) => o.value && o.label);

let cache: Promise<QualificationOption[]> | null = null;

/** Every qualification (B.Tech, M.Sc ...) with its id: the "Qualification level" list is read for each education level, because the API lists them under their level. */
function loadAll(): Promise<QualificationOption[]> {
  cache ??= (async () => {
    const levels = toOptions(await getCommonData(COMMON.educationLevel));
    const lists = await Promise.all([getCommonData(COMMON.qualification), ...levels.map((l) => getCommonData(COMMON.qualification, Number(l.value)))]);
    const seen = new Map<string, QualificationOption>();
    for (const o of lists.flatMap(toOptions)) seen.set(o.value, o);
    return [...seen.values()];
  })();
  cache.catch(() => (cache = null));
  return cache;
}

/** All qualifications with their ids, loaded once and shared. */
export function useQualifications() {
  const [options, setOptions] = useState<QualificationOption[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let live = true;
    loadAll()
      .then((list) => live && setOptions(list))
      .catch(() => appToast.error("Couldn't load the qualification list", { id: "matching-qualifications" }))
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, []);
  return { options, loading };
}
