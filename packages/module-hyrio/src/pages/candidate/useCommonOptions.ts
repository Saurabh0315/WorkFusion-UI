import { appToast, getCommonData } from "@techraq-platform/platform";
import { useEffect, useState } from "react";
import type { Option } from "./options";

/** A choice from the master data: `id` is the server's id, `value` is what the form stores (the id as text, or the name). */
export interface CommonOption extends Option {
  id: number;
}

/** The rows of a response, whether it is a plain array or wrapped in `items`, `result` or `data`. */
function rowsOf(res: unknown): unknown[] {
  if (Array.isArray(res)) return res;
  if (res && typeof res === "object") {
    for (const key of ["items", "result", "data"]) {
      const inner = (res as Record<string, unknown>)[key];
      if (inner !== undefined && inner !== null) return rowsOf(inner);
    }
  }
  return [];
}

const cache = new Map<string, Promise<CommonOption[]>>();

function load(type: string, parentId: number, byName: boolean): Promise<CommonOption[]> {
  const key = `${type}|${parentId}|${byName}`;
  let hit = cache.get(key);
  if (!hit) {
    hit = getCommonData(type, parentId).then((res) =>
      rowsOf(res).map((row) => {
        const r = row as Record<string, unknown>;
        const id = Number(r.entityId ?? r.id ?? r.value ?? 0);
        const label = String(r.name ?? r.label ?? r.text ?? "");
        return { id, label, value: byName ? label : String(id) };
      }),
    );
    cache.set(key, hit);
    // A failed load is forgotten so the next screen tries again.
    hit.catch(() => cache.delete(key));
  }
  return hit;
}

/**
 * The choices of one master list from GET /common/getalldropdowns, loaded once and shared by every select that asks for the same
 * list. `parentId` narrows it to the children of one parent; `byName` makes the stored value the name instead of the id.
 */
export function useCommonOptions(type: string, parentId = 0, byName = false) {
  const [options, setOptions] = useState<CommonOption[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let current = true;
    setLoading(true);
    load(type, parentId, byName)
      .then((list) => current && setOptions(list))
      .catch(() => {
        if (!current) return;
        setOptions([]);
        appToast.error(`Couldn't load the ${type.toLowerCase()} list`, { id: `common-${type}` });
      })
      .finally(() => current && setLoading(false));
    return () => {
      current = false;
    };
  }, [type, parentId, byName]);

  return { options, loading };
}
