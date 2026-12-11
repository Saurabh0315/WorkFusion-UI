/** Static choices for the candidate screens (they will come from the API's master data later). */
export interface Option {
  value: string;
  label: string;
}

export const genders: Option[] = [
  { value: "1", label: "Male" },
  { value: "2", label: "Female" },
  { value: "3", label: "Other" },
];

export const locations: Option[] = ["Hyderabad", "Bengaluru", "Chennai", "Pune", "Mumbai", "Delhi NCR", "Kolkata", "Remote"].map((label, i) => ({ value: String(i + 1), label }));

export const hiringSources: Option[] = ["Naukri", "LinkedIn", "Employee referral", "Job fair", "Direct application", "Agency"].map((label, i) => ({ value: String(i + 1), label }));

export const educationLevels: Option[] = [
  { value: "1", label: "Diploma" },
  { value: "2", label: "Graduation" },
  { value: "3", label: "Post graduation" },
  { value: "4", label: "Doctorate" },
];

/** Degrees belong to an education level (`levelId`), as the API's master data does. */
export const degrees: (Option & { levelId: string })[] = [
  { value: "1", label: "Diploma in Engineering", levelId: "1" },
  { value: "2", label: "B.Tech", levelId: "2" },
  { value: "3", label: "B.Sc", levelId: "2" },
  { value: "4", label: "B.Com", levelId: "2" },
  { value: "5", label: "BCA", levelId: "2" },
  { value: "6", label: "M.Tech", levelId: "3" },
  { value: "7", label: "MBA", levelId: "3" },
  { value: "8", label: "MCA", levelId: "3" },
  { value: "9", label: "M.Sc", levelId: "3" },
  { value: "10", label: "PhD", levelId: "4" },
];

export const proficiencyLevels: Option[] = ["Beginner", "Intermediate", "Advanced", "Expert"].map((label, i) => ({ value: String(i + 1), label }));

export const skills: Option[] = ["React", "TypeScript", "Node.js", ".NET", "Java", "Python", "SQL", "Azure", "AWS", "Docker", "Kubernetes", "Selenium", "Power BI", "Figma"].map((label, i) => ({ value: String(i + 1), label }));

export const labelOf = (options: readonly Option[], value: string | null | undefined) => options.find((o) => o.value === value)?.label ?? "";
