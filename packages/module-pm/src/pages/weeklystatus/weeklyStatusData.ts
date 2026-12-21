/** Static data for the Weekly status pages (replace with API calls when the endpoints exist). */

export type Rag = "On track" | "At risk" | "Off track";
export type ReportState = "Draft" | "Waiting for review" | "Reviewed" | "Missing";
export type PlanOutcome = "Done" | "Carried over" | "Dropped";

export const ME = "Vikram Mehta";

export const ragOptions: Rag[] = ["On track", "At risk", "Off track"];
export const ragTone: Record<Rag, "ok" | "warn" | "bad"> = { "On track": "ok", "At risk": "warn", "Off track": "bad" };
export const stateTone: Record<ReportState, "ok" | "warn" | "bad" | "info"> = { Draft: "warn", "Waiting for review": "info", Reviewed: "ok", Missing: "bad" };
export const areas = ["Schedule", "Scope", "Budget", "Team"] as const;
export const planOutcomes: PlanOutcome[] = ["Done", "Carried over", "Dropped"];

export interface WeekOption {
  /** Monday, yyyy-MM-dd. */
  value: string;
  label: string;
  due: string;
}

export const weeks: WeekOption[] = [
  { value: "2026-11-30", label: "30 Nov – 4 Dec 2026", due: "4 Dec 2026, 6:00 pm" },
  { value: "2026-12-07", label: "7 – 11 Dec 2026", due: "11 Dec 2026, 6:00 pm" },
  { value: "2026-12-14", label: "14 – 18 Dec 2026", due: "18 Dec 2026, 6:00 pm" },
  { value: "2026-12-21", label: "21 – 25 Dec 2026", due: "25 Dec 2026, 6:00 pm" },
];
export const currentWeek = weeks[weeks.length - 1].value;
export const weekOptions = weeks.slice(-2).map((w) => ({ value: w.value, label: w.label }));

export interface ProjectInfo {
  code: string;
  name: string;
  pm: string;
  lead: string;
  members: string[];
  doneTasks: { id: string; title: string; pts: number; sprint: string }[];
  risks: { id: string; title: string; kind: string; owner: string; severity: "High" | "Medium" | "Low" }[];
  numbers: { tasksDone: number; sprint: string; openRisks: number; milestone: string };
  nextPlan: string[];
}

export const projectInfo: ProjectInfo[] = [
  {
    code: "ATL",
    name: "Atlas Platform",
    pm: "Ravi Kumar",
    lead: "Karan Malhotra",
    members: ["Ravi Kumar", "Karan Malhotra", "Sneha Reddy", "Rahul Pillai"],
    doneTasks: [
      { id: "ATL-31", title: "Invoice API endpoints", pts: 8, sprint: "Sprint 3" },
      { id: "ATL-34", title: "SSO token refresh fix", pts: 3, sprint: "Sprint 3" },
    ],
    risks: [{ id: "ATL-R2", title: "Third-party billing sandbox is unstable", kind: "Risk", owner: "Karan Malhotra", severity: "Medium" }],
    numbers: { tasksDone: 42, sprint: "Sprint 3 · 18/24 pts", openRisks: 1, milestone: "Billing MVP · 18 Jan" },
    nextPlan: ["Finish SSO hardening", "Start load testing", "Plan Sprint 4"],
  },
  {
    code: "KIP",
    name: "Kantar Insights Portal",
    pm: "Neha Kapoor",
    lead: "Ananya Rao",
    members: ["Neha Kapoor", "Ananya Rao", "Divya Iyer", "Meghana Reddy"],
    doneTasks: [
      { id: "KIP-88", title: "Export timeout fix", pts: 5, sprint: "Sprint 6" },
      { id: "KIP-91", title: "Saved views for pilot users", pts: 8, sprint: "Sprint 6" },
    ],
    risks: [],
    numbers: { tasksDone: 117, sprint: "Sprint 6 · 22/26 pts", openRisks: 0, milestone: "Release 2.4 · 08 Jan" },
    nextPlan: ["Hypercare for release 2.4", "Brand health dashboard polish"],
  },
  {
    code: "WFP",
    name: "WorkFusion Platform",
    pm: "Vikram Mehta",
    lead: "Suresh Babu",
    members: ["Vikram Mehta", "Suresh Babu", "Kiran Rao", "Priya Sharma"],
    doneTasks: [
      { id: "WFP-210", title: "Approvals flow API", pts: 5, sprint: "Sprint 4" },
      { id: "WFP-214", title: "Infra portal request types", pts: 5, sprint: "Sprint 4" },
      { id: "WFP-219", title: "Timesheet submission screen", pts: 3, sprint: "Sprint 4" },
    ],
    risks: [
      { id: "WFP-R4", title: "Scope grew by two modules without a timeline change", kind: "Risk", owner: "Vikram Mehta", severity: "High" },
      { id: "WFP-I7", title: "Staging database refresh failing nightly", kind: "Issue", owner: "Kiran Rao", severity: "Medium" },
    ],
    numbers: { tasksDone: 64, sprint: "Sprint 4 · 13/21 pts", openRisks: 2, milestone: "Employee module · 15 Jan" },
    nextPlan: ["Finish employee module", "Review approvals flow with DM", "Close staging DB issue"],
  },
  {
    code: "DLM",
    name: "Data Lake Migration",
    pm: "Arjun Nair",
    lead: "Kavya Patel",
    members: ["Arjun Nair", "Kavya Patel", "Divya Iyer"],
    doneTasks: [{ id: "DLM-12", title: "Legacy inventory complete", pts: 3, sprint: "Sprint 2" }],
    risks: [{ id: "DLM-R1", title: "Client data access not yet approved", kind: "Risk", owner: "Arjun Nair", severity: "High" }],
    numbers: { tasksDone: 19, sprint: "Sprint 2 · 6/15 pts", openRisks: 1, milestone: "Bronze layer · 29 Jan" },
    nextPlan: ["Chase client security team for access", "Resume Bronze ingestion"],
  },
];

export const projectOptions = projectInfo.map((p) => ({ value: p.code, label: p.name }));
export const helpFromOptions = ["Client", "Account lead", "Finance", "Delivery head", ...new Set(projectInfo.flatMap((p) => p.members))].map((v) => ({ value: v, label: v }));
export const findProject = (code: string) => projectInfo.find((p) => p.code === code) ?? projectInfo[0];
export const weekLabel = (value: string) => weeks.find((w) => w.value === value)?.label ?? value;
/** The whole week of a Monday ("2026-12-14" gives "14 Dec – 20 Dec 2026"), read as calendar dates. */
export function weekRange(monday: string): string {
  const [y, m, d] = monday.split("-").map(Number);
  const start = new Date(Date.UTC(y, m - 1, d));
  const end = new Date(Date.UTC(y, m - 1, d + 6));
  const fmt = (x: Date, withYear: boolean) => `${x.getUTCDate()} ${x.toLocaleString("en-GB", { month: "short", timeZone: "UTC" })}${withYear ? ` ${x.getUTCFullYear()}` : ""}`;
  return `${fmt(start, false)} – ${fmt(end, true)}`;
}
export const dueOf =(value: string) => weeks.find((w) => w.value === value)?.due ?? "";

/** The user can write reports for the projects they manage or lead. */
export const canWrite = (p: ProjectInfo) => p.pm === ME || p.lead === ME;

export interface ReportRow {
  id: string;
  projectCode: string;
  projectName: string;
  manager: string;
  lead: string;
  by: string | null;
  role: string | null;
  rag: Rag | null;
  state: ReportState;
  submittedOn: string | null;
  own: boolean;
  /** Whether the user may create a report for this project (missing rows). */
  writable: boolean;
}

const notes: Record<string, Rag[]> = { ATL: ["On track", "On track", "On track", "On track"], KIP: ["On track", "On track", "On track", "On track"], WFP: ["On track", "On track", "At risk", "At risk"], DLM: ["At risk", "At risk", "Off track", "Off track"] };

/** Every report of the four weeks (the current week has a missing, a draft and a lead-only project, as in the design). */
export const reports: { id: string; week: string; projectCode: string; by: string; role: string; rag: Rag; state: ReportState; submittedOn: string | null }[] = (() => {
  const out: (typeof reports)[number][] = [];
  projectInfo.forEach((p) =>
    weeks.forEach((w, wi) => {
      if (wi === 3 && p.code === "WFP") return;
      const lead = wi === 3 && p.code === "KIP" ? true : wi % 2 === 1;
      const by = lead ? p.lead : p.pm;
      const draft = wi === 3 && p.code === "DLM";
      const friday = new Date(`${w.value}T00:00:00`);
      friday.setDate(friday.getDate() + 4);
      const submittedOn = `${friday.getDate()} ${friday.toLocaleString("en-GB", { month: "short" })} ${friday.getFullYear()},${wi === 3 ? "5:10" : "6:00"} pm`;
      out.push({
        id: `WR-${p.code}-${wi}`,
        week: w.value,
        projectCode: p.code,
        by,
        role: lead ? "Team Lead" : "Project Manager",
        rag: notes[p.code][wi],
        state: draft ? "Draft" : wi < 3 ? "Reviewed" : "Waiting for review",
        submittedOn: draft ? null : submittedOn,
      });
    }),
  );
  return out;
})();

export function rowsForWeek(week: string, projectCode: string | null, who: string | null): ReportRow[] {
  const rows: ReportRow[] = [];
  projectInfo
    .filter((p) => !projectCode || p.code === projectCode)
    .forEach((p) => {
      const list = reports.filter((r) => r.projectCode === p.code && r.week === week && (!who || (who === "me" ? r.by === ME : r.by !== ME)));
      list.forEach((r) =>
        rows.push({ id: r.id, projectCode: p.code, projectName: p.name, manager: p.pm, lead: p.lead, by: r.by, role: r.role, rag: r.rag, state: r.state, submittedOn: r.submittedOn, own: r.by === ME, writable: canWrite(p) }),
      );
      if (!list.length && !who) {
        rows.push({ id: `missing-${p.code}`, projectCode: p.code, projectName: p.name, manager: p.pm, lead: p.lead, by: null, role: null, rag: null, state: "Missing", submittedOn: null, own: false, writable: canWrite(p) });
      }
    });
  return rows;
}
