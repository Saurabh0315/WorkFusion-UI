import { PEOPLE, PROJECT_PRIORITIES, inScope, type Project, type ProjectDetail, type ProjectExtra, type ProjectHealth, type ProjectPriority, type ProjectScope, type ProjectStatus } from "./model";

/** Static projects for the list, until the API is ready. Changes made on screen live in memory only and are lost on reload. */
let projects: Project[] = [
  { id: "ATL", name: "Atlas Platform", entityName: "Internal", manager: "Ravi Kumar", department: "Engineering", status: "In progress", priority: "High", health: "Not measured", startDate: "2026-09-26", endDate: "2027-03-25", tags: ["platform", "core"], leadDeveloper: "Karan Malhotra", qaLead: "Rahul Pillai", members: ["Neha Kapoor", "Sneha Reddy", "Kiran Rao", "Divya Iyer"] },
  { id: "KIP", name: "Kantar Insights Portal", entityName: "Client", manager: "Neha Kapoor", department: "Engineering", status: "In progress", priority: "Critical", health: "On track", startDate: "2026-06-02", endDate: "2026-12-31", tags: ["client", "analytics"], leadDeveloper: "Ananya Rao", qaLead: "Meghana Reddy", members: ["Sneha Reddy", "Divya Iyer"] },
  { id: "HFA", name: "HealthFirst Patient App", entityName: "Client", manager: "Neha Kapoor", department: "Engineering", status: "Planning", priority: "Medium", health: "Not measured", startDate: "2027-01-05", endDate: "2027-07-30", tags: ["mobile", "healthcare"], leadDeveloper: "Divya Iyer", qaLead: "Rahul Pillai", members: [] },
  { id: "WFP", name: "WorkFusion Platform", entityName: "Internal", manager: "Vikram Mehta", department: "Engineering", status: "In progress", priority: "Medium", health: "At risk", startDate: "2026-08-01", endDate: "2027-03-31", tags: ["internal"], leadDeveloper: "Suresh Babu", qaLead: "Meghana Reddy", members: ["Neha Kapoor"] },
  { id: "DLM", name: "Data Lake Migration", entityName: "Internal", manager: "Arjun Nair", department: "Data & AI", status: "On hold", priority: "Low", health: "Off track", startDate: "2026-04-10", endDate: "2026-11-30", tags: ["data", "azure"], leadDeveloper: "Kavya Patel", qaLead: "Rahul Pillai", members: [] },
  { id: "QAF", name: "QA Automation Framework", entityName: "Internal", manager: "Rahul Pillai", department: "Quality Assurance", status: "Completed", priority: "Medium", health: "On track", startDate: "2026-03-01", endDate: "2026-10-15", tags: ["quality"], leadDeveloper: "Ananya Rao", qaLead: "Meghana Reddy", members: ["Neha Kapoor"] },
  { id: "SCR", name: "Sales CRM Revamp", entityName: "Client", manager: "Priya Sharma", department: "Design", status: "Planning", priority: "High", health: "Not measured", startDate: "2027-02-01", endDate: "2027-06-30", tags: ["design", "crm"], leadDeveloper: "Sneha Reddy", qaLead: "Meghana Reddy", members: [] },
];

export interface ProjectQuery {
  scope: ProjectScope;
  search: string;
  status: ProjectStatus | null;
  priority: ProjectPriority | null;
  health: ProjectHealth | null;
  sort: { id: "name" | "priority" | "startDate" | "endDate"; desc: boolean };
}

export const staticProjectCount = (scope: ProjectScope) => projects.filter((p) => !p.archived && inScope(p, scope)).length;

/** The projects of a tab, matching the search and filters, in the chosen order. */
export function staticProjects(q: ProjectQuery): Project[] {
  const text = q.search.trim().toLowerCase();
  const list = projects.filter(
    (p) =>
      !p.archived &&
      inScope(p, q.scope) &&
      (!text || `${p.name}${p.id}`.toLowerCase().includes(text)) &&
      (!q.status || p.status === q.status) &&
      (!q.priority || p.priority === q.priority) &&
      (!q.health || p.health === q.health),
  );
  const direction = q.sort.desc ? -1 : 1;
  return [...list].sort((a, b) => (q.sort.id === "priority" ? PROJECT_PRIORITIES.indexOf(a.priority) - PROJECT_PRIORITIES.indexOf(b.priority) : String(a[q.sort.id]).localeCompare(String(b[q.sort.id]))) * direction);
}

export const staticProjectIdTaken = (id: string) => projects.some((p) => p.id === id.toUpperCase());

/** Adds a project (the form's values) to the static list; the department is the manager's. */
export function addStaticProject(p: Omit<Project, "department">, extra: Partial<ProjectExtra> = {}) {
  projects = [{ ...p, department: PEOPLE[p.manager]?.department ?? "" }, ...projects];
  extras[p.id] = extra;
}

const DEFAULT_CHECK = "10/12/2026, 1:30:10 pm";

/** The details page's extra facts, by project id. A project without an entry (one created on screen) gets empty ones. */
const extras: Record<string, Partial<ProjectExtra>> = {
  ATL: { description: "Shared platform services: identity, billing and notifications.", budget: "₹25,00,000", teamCount: 15, milestones: [{ name: "Beta release", date: "2027-01-24", status: "Planned" }, { name: "Go-live", date: "2027-03-25", status: "Planned" }], risks: [{ kind: "Risk", title: "Key developer availability during release month", owner: "Ravi Kumar", raised: "25/11/2026, 12:40:04 pm" }], healthCheckedAt: "10/12/2026, 1:30:10 pm" },
  KIP: { description: "Self-serve analytics portal for Kantar brand teams.", budget: "₹18,50,000", teamCount: 9, milestones: [{ name: "Release 2.4", date: "2026-12-18", status: "In progress" }, { name: "Hypercare ends", date: "2026-12-31", status: "Planned" }], risks: [{ kind: "Issue", title: "Chart export times out for large datasets", owner: "Ananya Rao", raised: "09/12/2026, 4:10:22 pm" }], healthCheckedAt: "15/12/2026, 9:00:00 am" },
  HFA: { description: "Patient appointments and reports mobile app.", teamCount: 6, milestones: [{ name: "Discovery sign-off", date: "2027-01-29", status: "Planned" }] },
  WFP: { description: "Internal one-platform for infra, hiring, projects and access.", budget: "₹32,00,000", teamCount: 12, milestones: [{ name: "Employee module live", date: "2027-01-15", status: "Planned" }], risks: [{ kind: "Risk", title: "Scope growth from new modules", owner: "Vikram Mehta", raised: "02/12/2026, 11:15:00 am" }], healthCheckedAt: "14/12/2026, 6:00:00 pm" },
  DLM: { description: "Move legacy warehouse to Azure Data Lake.", budget: "₹12,00,000", teamCount: 5, risks: [{ kind: "Blocker", title: "Client data access approval pending", owner: "Arjun Nair", raised: "20/11/2026, 3:02:41 pm" }] },
  QAF: { description: "Shared Playwright framework and CI pipelines.", budget: "₹6,00,000", teamCount: 4 },
  SCR: { description: "Redesign of the internal sales CRM.", teamCount: 3 },
};

/** One project with its details, or null when the id is unknown. */
export function staticProjectById(id: string): ProjectDetail | null {
  const p = projects.find((x) => x.id === id.toUpperCase());
  if (!p) return null;
  const e = extras[p.id] ?? {};
  return {
    ...p,
    description: e.description ?? "",
    objectives: e.objectives ?? "",
    budget: e.budget ?? "",
    healthCheckedAt: e.healthCheckedAt ?? DEFAULT_CHECK,
    teamCount: e.teamCount ?? p.members.length + 1 + [p.leadDeveloper, p.qaLead].filter(Boolean).length,
    milestones: e.milestones ?? [],
    risks: e.risks ?? [],
  };
}

/** Saves the Settings tab: the list row's fields, the department following the manager, and the description and objectives. */
export function updateStaticProject(id: string, patch: Partial<Omit<Project, "id" | "department">>, extra: Partial<ProjectExtra> = {}) {
  projects = projects.map((p) => {
    if (p.id !== id) return p;
    const next = { ...p, ...patch };
    return { ...next, department: PEOPLE[next.manager]?.department ?? next.department };
  });
  extras[id] = { ...extras[id], ...extra };
}

export function setStaticProjectArchived(id: string, archived: boolean) {
  projects = projects.map((p) => (p.id === id ? { ...p, archived } : p));
}

export function deleteStaticProject(id: string) {
  projects = projects.filter((p) => p.id !== id);
  delete extras[id];
}
