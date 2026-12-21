import { areas, findProject, reports, weeks, type PlanOutcome, type ProjectInfo, type Rag, type ReportState } from "./weeklyStatusData";

/** One submitted report with everything a reviewer reads (static data for now). */
export interface ReportDetail {
  id: string;
  project: ProjectInfo;
  week: string;
  by: string;
  role: string;
  rag: Rag;
  state: ReportState;
  submittedOn: string | null;
  summary: string;
  why: string;
  areas: { area: string; rag: Rag; note: string }[];
  last: { item: string; status: PlanOutcome }[];
  delivered: { title: string; meta: string }[];
  highlights: string[];
  next: string[];
  risks: ProjectInfo["risks"];
  help: { what: string; from: string; by: string }[];
  leave: string[];
  teamNote: string;
  comments: { who: string; text: string }[];
}

const summaries: Record<string, string[]> = {
  ATL: ["Billing MVP API complete; SSO hardening in review.", "Invoice API reached staging. SSO token refresh bug fixed.", "Notification queue set up; load test planned.", "Sprint 2 closed with 21 points; demo accepted by client."],
  KIP: ["Release 2.4 in final QA; hypercare plan agreed.", "Export timeout fix deployed to UAT.", "Saved views shipped to pilot users.", "Brand health dashboard demoed to Kantar."],
  WFP: ["Employee module 80% done; scope growth flagged.", "Approvals flow in review with DM.", "Timesheets API complete.", "Infra portal request types finalised."],
  DLM: ["Blocked on client data access; escalated to account lead.", "Bronze ingestion paused.", "ADF pipelines ready in dev.", "Legacy inventory complete."],
};

export function reportDetail(id: string | undefined): ReportDetail | undefined {
  const r = reports.find((x) => x.id === id);
  if (!r) return undefined;
  const project = findProject(r.projectCode);
  const wi = weeks.findIndex((w) => w.value === r.week);
  const off = r.rag !== "On track";
  return {
    id: r.id,
    project,
    week: r.week,
    by: r.by,
    role: r.role,
    rag: r.rag,
    state: r.state,
    submittedOn: r.submittedOn,
    summary: summaries[r.projectCode][3 - wi],
    why: !off ? "" : r.projectCode === "DLM" ? "Client data access still not approved; ingestion paused." : "Two new modules added without timeline change.",
    areas: areas.map((area) => ({
      area,
      rag: area === "Schedule" ? r.rag : area === "Scope" && r.projectCode === "WFP" && wi > 1 ? "At risk" : "On track",
      note: area === "Schedule" && off ? "Dates at risk if not resolved this week." : "",
    })),
    last: wi ? [{ item: "Finish remaining sprint stories", status: "Done" }, { item: "Prepare release notes", status: wi % 2 ? "Carried over" : "Done" }, { item: "Plan next sprint", status: "Done" }] : [],
    delivered: project.doneTasks.map((t) => ({ title: t.title, meta: `${t.id} · ${t.pts} pts` })),
    highlights: [`Closed ${4 + wi} tasks this week`, "Client demo / review held", `Fixed ${wi + 1} defects from QA`],
    next: project.nextPlan,
    risks: project.risks,
    help: r.projectCode === "DLM" ? [{ what: "Chase client security team for data access", from: "Account lead", by: "22 Dec 2026" }] : [],
    leave: [],
    teamNote: "",
    comments: wi < 2 ? [{ who: "Neha Kapoor", text: "Thanks, looks good." }] : [],
  };
}

/** Other reports of the same project, newest week first. */
export function otherReports(projectCode: string, exceptId: string) {
  return reports
    .filter((x) => x.projectCode === projectCode && x.id !== exceptId)
    .sort((a, b) => b.week.localeCompare(a.week) || a.by.localeCompare(b.by));
}
