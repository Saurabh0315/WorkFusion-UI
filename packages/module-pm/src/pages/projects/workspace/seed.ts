import { CURRENT_USER, PROJECT_PRIORITIES, type ProjectDetail } from "../model";
import { MEMBER_ROLES, POINTS, TASK_STATUSES, TASK_TYPES, type ActivityItem, type RiskKind, type Sprint, type Task, type TaskType, type WorkRisk, type Workspace } from "./types";

type Seed = [TaskType, string];
const TITLES_BY: Record<string, Seed[]> = {
  ATL: [["Story", "Single sign-on with Azure AD"], ["Story", "Invoice generation API"], ["Task", "Set up notification queue"], ["Bug", "Password reset email not sent"], ["Story", "Usage-based billing rules"], ["Task", "Write API contract for billing"], ["Bug", "Token refresh fails after 1 hour"], ["Story", "Tenant admin console"], ["Task", "Load test identity service"], ["Story", "Email template editor"], ["Bug", "Duplicate invoices on retry"], ["Task", "Security review – OWASP top 10"], ["Story", "SMS notifications via provider"], ["Task", "Dashboards for service health"], ["Story", "Role-based permissions"], ["Bug", "Timezone wrong on invoice date"], ["Task", "Migrate users from legacy DB"], ["Story", "Audit log export"]],
  KIP: [["Story", "Brand health dashboard"], ["Story", "Export charts to PowerPoint"], ["Task", "Index survey data in search"], ["Bug", "Chart export times out on large data"], ["Story", "Saved views per user"], ["Task", "Accessibility audit of dashboards"], ["Bug", "Tooltip clipped on small screens"], ["Story", "Scheduled email reports"], ["Task", "Performance test 1M rows"], ["Story", "Compare two brands side by side"], ["Bug", "Filter reset on page reload"], ["Task", "Hypercare runbook"]],
  HFA: [["Story", "Book an appointment"], ["Story", "View lab reports"], ["Task", "Set up mobile CI pipeline"], ["Story", "Doctor availability calendar"], ["Task", "Design system for mobile"], ["Story", "Push reminders before visits"]],
  WFP: [["Story", "Employee home dashboard"], ["Story", "Raise infra access request"], ["Task", "Role-based login"], ["Bug", "Timesheet total rounds wrongly"], ["Story", "Job openings for employees"], ["Task", "Audit trail for approvals"], ["Bug", "Approval email has broken link"], ["Story", "Delivery manager approvals"], ["Task", "Load test request APIs"], ["Story", "Asset inventory"], ["Bug", "Wrong week shown on Monday"], ["Task", "Security review"]],
  DLM: [["Task", "Inventory legacy tables"], ["Story", "Ingest sales data to bronze"], ["Task", "Set up Azure Data Factory"], ["Bug", "Null dates break pipeline"], ["Story", "Curated customer model"], ["Task", "Data quality checks"], ["Story", "Power BI on the lake"], ["Task", "Cost alerts for storage"], ["Bug", "Duplicate rows after reload"], ["Story", "Decommission old warehouse"], ["Task", "Access policies per team"], ["Task", "Runbook for on-call"]],
  QAF: [["Story", "Playwright base framework"], ["Task", "CI pipeline for tests"], ["Story", "Visual regression checks"], ["Bug", "Flaky login test"], ["Task", "Test data factory"], ["Story", "Parallel runs in CI"], ["Task", "Reporting dashboard"], ["Bug", "Screenshots missing on failure"], ["Story", "API test layer"], ["Task", "Docs and onboarding"], ["Task", "Mobile web coverage"], ["Bug", "Retry hides real failures"]],
  SCR: [["Story", "Lead list redesign"], ["Story", "Deal pipeline board"], ["Task", "User interviews with sales"], ["Task", "Design system tokens"], ["Story", "Activity timeline on deals"], ["Task", "Migration plan from old CRM"]],
};

/** A date `days` after (or before) `iso`, as yyyy-MM-dd (calendar arithmetic in UTC, so no time zone shifts it). */
export function addDays(iso: string, days: number) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** The "dd/MM/yyyy" start of a raised-at text, as the risk list shows it. */
const raisedDay = (text: string) => text.split(",")[0] ?? text;

/** Builds a project's workspace the first time it is opened: sprints, tasks, team, milestones, risks and activity. */
export function seedWorkspace(p: ProjectDetail, today: string): Workspace {
  const people = [...new Set([p.manager, p.leadDeveloper, p.qaLead, ...p.members].filter(Boolean))];
  const members = people.map((name, i) => ({
    name,
    role: name === p.manager ? "Project Manager" : name === p.leadDeveloper ? "Lead Developer" : name === p.qaLead ? "QA Lead" : MEMBER_ROLES[i % MEMBER_ROLES.length]!,
    allocation: name === p.manager ? 50 : [100, 100, 80, 50][i % 4]!,
    joined: p.startDate || today,
    leader: [p.manager, p.leadDeveloper, p.qaLead].includes(name),
  }));

  const started = p.status === "In progress" || p.status === "Completed" || p.status === "On hold";
  const base = p.startDate || today;
  const sprints: Sprint[] = started
    ? [
        { id: "S1", name: "Sprint 1", goal: "Foundations and core services", start: addDays(today, -42), end: addDays(today, -29), status: "Completed" },
        { id: "S2", name: "Sprint 2", goal: "First end-to-end flow", start: addDays(today, -28), end: addDays(today, -15), status: "Completed" },
        { id: "S3", name: "Sprint 3", goal: "Billing MVP and SSO hardening", start: addDays(today, -14), end: addDays(today, 6), status: p.status === "Completed" ? "Completed" : "Active" },
        { id: "S4", name: "Sprint 4", goal: "Beta readiness", start: addDays(today, 7), end: addDays(today, 20), status: "Planned" },
      ]
    : [{ id: "S1", name: "Sprint 1", goal: "Discovery and setup", start: base, end: addDays(base, 13), status: "Planned" }];

  const developers = members.filter((m) => !["Project Manager", "QA Lead"].includes(m.role)).map((m) => m.name);
  const titles = (TITLES_BY[p.id] ?? []).slice(0, p.id === "ATL" ? 18 : p.status === "Planning" ? 6 : 12);
  const tasks: Task[] = titles.map(([type, title], i) => {
    let sprintId = "";
    let status: Task["status"] = "To do";
    if (!started) sprintId = i < 3 ? "S1" : "";
    else {
      const r = i % 6;
      sprintId = r < 2 ? "S2" : r < 5 ? "S3" : "";
      status = sprintId === "S2" ? "Done" : sprintId === "S3" ? TASK_STATUSES[i % 4]! : "To do";
      if (p.status === "Completed") {
        status = "Done";
        sprintId = sprintId || "S3";
      }
    }
    return {
      id: `${p.id}-${101 + i}`,
      title,
      type: TASK_TYPES.includes(type) ? type : "Task",
      status,
      priority: PROJECT_PRIORITIES[(i * 3) % 4]!,
      assignee: developers.length ? developers[i % developers.length]! : "",
      sprintId,
      points: POINTS[i % POINTS.length]!,
      due: addDays(today, (i % 9) * 3 - 4),
      description: "",
      rank: i,
    };
  });

  const milestones = p.milestones.map((m, i) => ({ id: `M${i + 1}`, name: m.name, date: m.date, status: m.status, description: "" }));
  if (started && !milestones.some((m) => m.status === "Completed")) milestones.unshift({ id: "M0", name: "Architecture sign-off", date: addDays(today, -30), status: "Completed", description: "Solution design approved by client architects." });

  const risks: WorkRisk[] = p.risks.map((r, i) => ({ id: `R-${i + 1}`, kind: r.kind as RiskKind, title: r.title, description: "", severity: r.kind === "Blocker" ? ("Critical" as const) : ("High" as const), owner: r.owner, status: "Open" as const, raised: raisedDay(r.raised), due: addDays(today, 10), mitigation: "" }));
  if (p.id === "ATL") {
    risks.push(
      { id: "R-2", kind: "Issue", title: "Staging environment unstable after upgrades", description: "", severity: "Medium", owner: "Kiran Rao", status: "Mitigating", raised: "02/12/2026", due: addDays(today, 3), mitigation: "Rebuild staging from IaC templates." },
      { id: "R-3", kind: "Risk", title: "Payment provider contract not signed", description: "", severity: "Low", owner: "Ravi Kumar", status: "Closed", raised: "15/11/2026", due: "", mitigation: "Contract signed on 30/11." },
    );
  }

  const activeSprint = sprints.find((s) => s.status === "Active") ?? sprints[0]!;
  const lastRisk = risks[risks.length - 1];
  const sample = tasks[2] ?? tasks[0];
  const log: Omit<ActivityItem, "id">[] = [
    ...(sample ? [{ day: "Today", time: "10:42 am", who: p.leadDeveloper || p.manager, area: "tasks" as const, text: `moved ${sample.id} to ${sample.status}` }] : []),
    { day: "Today", time: "9:15 am", who: p.manager, area: "sprints", text: started ? `started ${activeSprint.name}` : "created Sprint 1" },
    ...(lastRisk ? [{ day: "Yesterday", time: "4:20 pm", who: lastRisk.owner, area: "risks" as const, text: `raised ${lastRisk.kind.toLowerCase()}: ${lastRisk.title}` }] : []),
    ...(members.length ? [{ day: "Yesterday", time: "11:05 am", who: p.manager, area: "team" as const, text: `added ${members[members.length - 1]!.name} to the team` }] : []),
    ...(milestones[0] ? [{ day: "12 Dec 2026", time: "3:30 pm", who: p.manager, area: "milestones" as const, text: `updated milestone ${milestones[0].name}` }] : []),
    { day: "10 Dec 2026", time: "10:00 am", who: p.manager, area: "settings", text: `changed priority to ${p.priority}` },
  ];

  return { tasks, sprints, members, milestones, risks, activity: log.map((a, i) => ({ ...a, id: `A${i}` })), nextTaskNo: 101 + tasks.length };
}

/** The person acting in the static data. */
export const ACTOR = CURRENT_USER;
