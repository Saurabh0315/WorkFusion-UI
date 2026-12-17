/** One master list the Masters page can show. `type` is what GET /common/dropdowns takes; `singular` names one value in the page. */
export interface MasterType {
  type: string;
  singular: string;
  parentType?: string; // The parent type name if this is a dependent type
}

/** Mapping of child types to their parent types. Add a mapping when creating a parent-child relationship. */
export const parentChildMapping: Record<string, string> = {
  "Qualification level": "Education level",
  "SubCategory": "Category",
};

/** The lists in the "Select Type" box, in order. Add a line here to manage another list. */
export const masterTypes: readonly MasterType[] = [
  // { type: "Asset Category", singular: "Asset category" },
  { type: "Manufacturer", singular: "Manufacturer" },
  { type: "Location", singular: "Location" },
  { type: "Gender", singular: "Gender" },
  { type: "Hiring Source", singular: "Hiring source" },
  { type: "Education level", singular: "Education level" },
  { type: "Qualification level", singular: "Qualification level", parentType: "Education level" },
  { type: "Skill", singular: "Skill" },
  { type: "Proficiency level", singular: "Proficiency level" },
  { type: "Category", singular: "Category" },
  { type: "Department", singular: "Department" },
  { type: "SubCategory", singular: "SubCategory", parentType: "Category" },
];

/** One value of a master list. */
export interface MasterRow {
  id: string;
  name: string;
  parentId?: string | number;
}

/** The rows of a response, whether it is a plain array or wrapped in `items`, `result` or `data`. */
export function toMasterRows(res: unknown): MasterRow[] {
  const rows = (value: unknown): unknown[] => {
    if (Array.isArray(value)) return value;
    if (value && typeof value === "object") {
      for (const key of ["items", "result", "data"]) {
        const inner = (value as Record<string, unknown>)[key];
        if (inner !== undefined && inner !== null) return rows(inner);
      }
    }
    return [];
  };
  return rows(res).map((row, i) => {
    const r = row as Record<string, unknown>;
    const parentId = r.parentId ?? r.parent_id;
    return { 
      id: String(r.entityId ?? r.id ?? r.value ?? i), 
      name: String(r.name ?? r.label ?? r.text ?? ""),
      ...(parentId !== undefined && parentId !== null && { parentId: String(parentId) })
    };
  });
}
