/** One choice in a select. */
export interface Option {
  value: string;
  label: string;
}

/** The master lists of the candidate screens: the `type` sent to GET /common/getalldropdowns (see getCommonData). */
export const COMMON = {
  gender: "Gender",
  location: "Location",
  hiringSource: "Hiring Source",
  educationLevel: "Education level",
  qualification: "Qualification level",
  skill: "Skill",
  proficiency: "Proficiency level",
} as const;

export const labelOf = (options: readonly Option[], value: string | null | undefined) => options.find((o) => o.value === value)?.label ?? "";
