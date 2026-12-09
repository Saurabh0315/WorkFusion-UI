import { paginate, type MockRoute } from "@techraq-platform/platform";
import type { DashboardSummary, ProjectDetail, ProjectListItem, ProjectStatus } from "./model";

const p = (id: string, code: string, name: string, client: string, owner: string, status: ProjectStatus, progress: number, dueDate: string, budget: number, spent: number, memberCount: number): ProjectListItem =>
  ({ id, code, name, client, owner, status, progress, dueDate, budget, spent, memberCount });

const projects: ProjectListItem[] = [
  p("p1", "PRJ-001", "Customer Portal Revamp", "Acme Corp", "Asha Rao", "OnTrack", 62, "2027-02-15", 4_500_000, 2_700_000, 8),
  p("p2", "PRJ-002", "Data Warehouse Migration", "Globex", "Vikram Shah", "AtRisk", 41, "2027-01-20", 7_200_000, 4_100_000, 12),
  p("p3", "PRJ-003", "Mobile Banking App", "Initech", "Neha Iyer", "Delayed", 55, "2026-12-30", 9_800_000, 8_900_000, 15),
  p("p4", "PRJ-004", "HR Analytics Dashboard", "Umbrella", "Rahul Verma", "Planned", 5, "2027-04-10", 1_800_000, 90_000, 4),
  p("p5", "PRJ-005", "ERP Integration", "Soylent", "Meera Nair", "OnTrack", 78, "2027-01-31", 6_000_000, 4_400_000, 10),
  p("p6", "PRJ-006", "Cloud Cost Optimisation", "Hooli", "Arjun Menon", "Completed", 100, "2026-11-15", 2_200_000, 2_050_000, 5),
  p("p7", "PRJ-007", "Identity and SSO Rollout", "Stark Industries", "Priya Das", "AtRisk", 36, "2027-02-28", 3_300_000, 1_700_000, 6),
  p("p8", "PRJ-008", "Support Chatbot", "Wayne Enterprises", "Karan Malhotra", "OnTrack", 67, "2027-03-05", 2_600_000, 1_500_000, 7),
];

const members = [
  { employeeId: "e1", fullName: "Asha Rao", role: "Project Manager" },
  { employeeId: "e2", fullName: "Vikram Shah", role: "Tech Lead" },
  { employeeId: "e3", fullName: "Neha Iyer", role: "Developer" },
  { employeeId: "e4", fullName: "Rahul Verma", role: "QA Engineer" },
];

const allocations = [
  { id: "a1", employeeId: "e1", employee: "Asha Rao", department: "Delivery", projectCode: "PRJ-001", project: "Customer Portal Revamp", role: "Project Manager", startDate: "2026-09-01", endDate: "2027-02-15", percent: 60 },
  { id: "a2", employeeId: "e1", employee: "Asha Rao", department: "Delivery", projectCode: "PRJ-005", project: "ERP Integration", role: "Advisor", startDate: "2026-10-01", endDate: "2027-01-31", percent: 30 },
  { id: "a3", employeeId: "e2", employee: "Vikram Shah", department: "Engineering", projectCode: "PRJ-002", project: "Data Warehouse Migration", role: "Tech Lead", startDate: "2026-07-01", endDate: "2027-01-20", percent: 80 },
  { id: "a4", employeeId: "e3", employee: "Neha Iyer", department: "Engineering", projectCode: "PRJ-003", project: "Mobile Banking App", role: "Developer", startDate: "2026-06-01", endDate: "2026-12-30", percent: 100 },
  { id: "a5", employeeId: "e4", employee: "Rahul Verma", department: "QA", projectCode: "PRJ-004", project: "HR Analytics Dashboard", role: "QA Engineer", startDate: "2027-01-05", endDate: "2027-04-10", percent: 40 },
  { id: "a6", employeeId: "e4", employee: "Rahul Verma", department: "QA", projectCode: "PRJ-008", project: "Support Chatbot", role: "QA Engineer", startDate: "2026-10-15", endDate: "2027-03-05", percent: 50 },
];

/** Static API for the pm module (used while VITE_USE_MOCK is not "false"). */
export const pmMocks: readonly MockRoute[] = [
  {
    method: "GET",
    path: "/pm/dashboard",
    handler: (): DashboardSummary => {
      const active = projects.filter((x) => x.status !== "Completed");
      const statuses: ProjectStatus[] = ["Planned", "OnTrack", "AtRisk", "Delayed", "Completed"];
      return {
        activeProjects: active.length,
        openWorkItems: 148,
        overdueWorkItems: 17,
        budget: projects.reduce((s, x) => s + x.budget, 0),
        spent: projects.reduce((s, x) => s + x.spent, 0),
        byStatus: statuses.map((status) => ({ status, count: projects.filter((x) => x.status === status).length })),
        dueSoon: [...active].sort((a, b) => a.dueDate.localeCompare(b.dueDate)).slice(0, 4),
      };
    },
  },
  {
    method: "GET",
    path: "/pm/projects",
    handler: ({ query }) => {
      const status = query.get("status");
      return paginate(status ? projects.filter((x) => x.status === status) : projects, query);
    },
  },
  {
    method: "GET",
    path: "/pm/projects/:id",
    handler: ({ params }): ProjectDetail => {
      const { memberCount: _count, ...project } = projects.find((x) => x.id === params.id) ?? projects[0]!;
      return { ...project, description: "Static sample project shown while the backend is not connected.", startDate: "2026-06-01", members };
    },
  },
  { method: "GET", path: "/pm/resources/allocations", handler: ({ query }) => paginate(allocations, query) },
  {
    method: "GET",
    path: "/pm/resources/utilization",
    handler: () => [
      { employeeId: "e1", employee: "Asha Rao", department: "Delivery", allocatedPercent: 90, projectCount: 2 },
      { employeeId: "e2", employee: "Vikram Shah", department: "Engineering", allocatedPercent: 80, projectCount: 1 },
      { employeeId: "e3", employee: "Neha Iyer", department: "Engineering", allocatedPercent: 100, projectCount: 1 },
      { employeeId: "e4", employee: "Rahul Verma", department: "QA", allocatedPercent: 90, projectCount: 2 },
    ],
  },
];
