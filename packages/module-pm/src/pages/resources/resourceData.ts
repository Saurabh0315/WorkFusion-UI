/** Static data for the Resources pages (replace with API calls when the endpoints exist). */

export type Availability = "Available" | "Partially booked" | "Fully booked" | "Over-allocated";

export interface ProjectOption {
  code: string;
  name: string;
  /** Dates as shown in the assignments table. */
  startsOn: string;
  endsOn: string;
}

export interface Assignment {
  projectCode: string;
  role: string;
  alloc: number;
}

export interface Person {
  id: string;
  name: string;
  department: string;
  role: string;
  assignments: Assignment[];
  openTasks: number;
  points: number;
  freeFrom: string;
}

export interface ResourceRow extends Person {
  load: number;
  availability: Availability;
}

export const projects: ProjectOption[] = [
  { code: "ATL", name: "Atlas Platform", startsOn: "05 Oct 2026", endsOn: "30 Apr 2027" },
  { code: "NOV", name: "Nova Mobile App", startsOn: "02 Nov 2026", endsOn: "26 Mar 2027" },
  { code: "ORI", name: "Orion Analytics", startsOn: "07 Sep 2026", endsOn: "29 Jan 2027" },
  { code: "HLX", name: "Helix Customer Portal", startsOn: "16 Nov 2026", endsOn: "28 May 2027" },
];

export const projectRoles = ["Developer", "Senior Developer", "Mobile Developer", "QA Engineer", "Designer", "DevOps Engineer", "Business Analyst", "Scrum Master", "Architect"];
export const allocationOptions = [25, 50, 75, 100].map((v) => ({ value: String(v), label: `${v}%` }));

export const people: Person[] = [
  { id: "p1", name: "Neha Kapoor", department: "Engineering", role: "Project Manager", assignments: [{ projectCode: "ATL", role: "Project Manager", alloc: 50 }, { projectCode: "HLX", role: "Project Manager", alloc: 50 }], openTasks: 4, points: 12, freeFrom: "After 6 months" },
  { id: "p2", name: "Ravi Kumar", department: "Engineering", role: "Project Manager", assignments: [{ projectCode: "NOV", role: "Project Manager", alloc: 75 }], openTasks: 3, points: 9, freeFrom: "Now" },
  { id: "p3", name: "Vikram Mehta", department: "Engineering", role: "Delivery Manager", assignments: [{ projectCode: "ATL", role: "Delivery Manager", alloc: 50 }, { projectCode: "NOV", role: "Delivery Manager", alloc: 25 }], openTasks: 2, points: 5, freeFrom: "Now" },
  { id: "p4", name: "Arjun Nair", department: "Data & AI", role: "Project Manager", assignments: [{ projectCode: "ORI", role: "Project Manager", alloc: 100 }], openTasks: 5, points: 16, freeFrom: "12 Jan" },
  { id: "p5", name: "Priya Sharma", department: "Design", role: "Design Lead", assignments: [{ projectCode: "ATL", role: "Designer", alloc: 50 }, { projectCode: "HLX", role: "Designer", alloc: 75 }], openTasks: 6, points: 18, freeFrom: "After 6 months" },
  { id: "p6", name: "Karan Malhotra", department: "Engineering", role: "Lead Developer", assignments: [{ projectCode: "ATL", role: "Senior Developer", alloc: 100 }], openTasks: 7, points: 21, freeFrom: "02 Feb" },
  { id: "p7", name: "Sneha Reddy", department: "Engineering", role: "Senior Developer", assignments: [{ projectCode: "HLX", role: "Senior Developer", alloc: 50 }], openTasks: 3, points: 8, freeFrom: "Now" },
  { id: "p8", name: "Ananya Rao", department: "Engineering", role: "Lead Developer", assignments: [{ projectCode: "NOV", role: "Senior Developer", alloc: 100 }, { projectCode: "ORI", role: "Developer", alloc: 25 }], openTasks: 8, points: 24, freeFrom: "After 6 months" },
  { id: "p9", name: "Kiran Rao", department: "Infrastructure", role: "DevOps Engineer", assignments: [], openTasks: 0, points: 0, freeFrom: "Now" },
  { id: "p10", name: "Rahul Pillai", department: "Quality Assurance", role: "QA Lead", assignments: [{ projectCode: "ATL", role: "QA Engineer", alloc: 50 }], openTasks: 4, points: 10, freeFrom: "Now" },
  { id: "p11", name: "Meghana Reddy", department: "Quality Assurance", role: "QA Lead", assignments: [{ projectCode: "NOV", role: "QA Engineer", alloc: 50 }, { projectCode: "HLX", role: "QA Engineer", alloc: 50 }], openTasks: 5, points: 11, freeFrom: "03 Mar" },
  { id: "p12", name: "Divya Iyer", department: "Engineering", role: "Mobile Developer", assignments: [], openTasks: 0, points: 0, freeFrom: "Now" },
  { id: "p13", name: "Suresh Babu", department: "Engineering", role: "Architect", assignments: [{ projectCode: "ATL", role: "Architect", alloc: 50 }, { projectCode: "ORI", role: "Architect", alloc: 50 }, { projectCode: "HLX", role: "Architect", alloc: 25 }], openTasks: 3, points: 7, freeFrom: "After 6 months" },
  { id: "p14", name: "Kavya Patel", department: "Data & AI", role: "BI Developer", assignments: [{ projectCode: "ORI", role: "Developer", alloc: 75 }], openTasks: 2, points: 6, freeFrom: "Now" },
];

export const availabilityOf = (load: number): Availability => (load > 100 ? "Over-allocated" : load >= 100 ? "Fully booked" : load > 0 ? "Partially booked" : "Available");
export const loadOf = (p: Person) => p.assignments.reduce((sum, a) => sum + a.alloc, 0);

export const availabilityTone: Record<Availability, "ok" | "warn" | "bad" | "info" | "mute"> = {
  Available: "ok",
  "Partially booked": "warn",
  "Fully booked": "info",
  "Over-allocated": "bad",
};

export const availabilityOptions = (Object.keys(availabilityTone) as Availability[]).map((v) => ({ value: v, label: v }));
export const departmentOptions = [...new Set(people.map((p) => p.department))].map((v) => ({ value: v, label: v }));
export const personOptions = people.map((p) => ({ value: p.id, label: p.name }));
export const projectOptions = projects.map((p) => ({ value: p.code, label: p.name }));

/** The next eight weeks (Mondays), as shown in the person pop-up. */
export const upcomingWeeks = ["21 Dec", "28 Dec", "04 Jan", "11 Jan", "18 Jan", "25 Jan", "01 Feb", "08 Feb"];

/** Allocation per week: today's load until the person is free, then 0 (static). */
export function weeklyLoad(p: Person): number[] {
  const freeAt: Record<string, number> = { "12 Jan": 4, "02 Feb": 7, "03 Mar": 8 };
  const idx = freeAt[p.freeFrom] ?? 8;
  const load = loadOf(p);
  return upcomingWeeks.map((_, i) => (i < idx ? load : 0));
}

export interface OpenTask {
  id: string;
  title: string;
  project: string;
  due: string;
  status: "To do" | "In progress" | "In review";
}

const taskTitles = ["Build role switcher dropdown", "Fix chart tooltip overflow", "Accessibility audit of forms", "Unit tests for timesheet API", "Review pull requests", "Update API documentation"];
const taskStatuses: OpenTask["status"][] = ["In progress", "To do", "In review"];

/** A person's open tasks (up to six), spread over their projects. */
export function openTaskList(p: Person): OpenTask[] {
  return Array.from({ length: Math.min(p.openTasks, 6) }, (_, i) => {
    const code = p.assignments.length ? p.assignments[i % p.assignments.length].projectCode : "ATL";
    return { id: `${code}-${210 + i * 3}`, title: taskTitles[i % taskTitles.length], project: projects.find((x) => x.code === code)?.name ?? code, due: `${22 + i} Dec 2026`, status: taskStatuses[i % 3] };
  });
}

export const resourceRows: ResourceRow[] = people.map((p) => {
  const load = loadOf(p);
  return { ...p, load, availability: availabilityOf(load) };
});
