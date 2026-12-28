import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useUiTime } from "@techraq/ui-react";
import { CURRENT_USER } from "../projects/model";
import { staticProjectById, staticProjects } from "../projects/staticData";
import { addDays } from "../projects/workspace/seed";
import type { RiskKind, RiskStatus, Severity } from "../projects/workspace/types";
import { logActivity, workspaceOf } from "../projects/workspace/useWorkspace";
import { AREAS, dueDate, mondayOf, type AuthorRole, type Rag, type ReportContent, type ReportProject, type WeeklyReport } from "./model";

/** Static weekly reports, until the API is ready. Changes made on screen live in memory only and are lost on reload. */
let reports: WeeklyReport[] | null = null;

const SUMMARIES: Record<string, string[]> = {
  ATL: ["Billing MVP API complete; SSO hardening in review.", "Invoice API reached staging. SSO token refresh bug fixed.", "Notification queue set up; load test planned.", "Sprint 2 closed with 21 points; demo accepted by client."],
  KIP: ["Release 2.4 in final QA; hypercare plan agreed.", "Export timeout fix deployed to UAT.", "Saved views shipped to pilot users.", "Brand health dashboard demoed to Kantar."],
  WFP: ["Employee module 80% done; scope growth flagged.", "Approvals flow in review with DM.", "Timesheets API complete.", "Infra portal request types finalised."],
  DLM: ["Blocked on client data access; escalated to account lead.", "Bronze ingestion paused.", "ADF pipelines ready in dev.", "Legacy inventory complete."],
};
const NEXT_PLAN = ["Finish remaining sprint stories", "Prepare release notes", "Plan next sprint"];

function seedReports(thisWeek: string, today: string): WeeklyReport[] {
  const list: WeeklyReport[] = [];
  for (const [projectId, summaries] of Object.entries(SUMMARIES)) {
    const project = staticProjectById(projectId);
    if (!project) continue;
    // index 0 is three weeks ago, 3 is this week.
    for (let index = 0; index < 4; index++) {
      const current = index === 3;
      if (current && projectId === "WFP") continue; // Missing this week.
      const byLead = index % 2 === 1;
      const week = addDays(thisWeek, (index - 3) * 7);
      const growing = projectId === "WFP" && index > 1;
      const rag: Rag = projectId === "DLM" ? (index < 2 ? "At risk" : "Off track") : growing ? "At risk" : "On track";
      const draft = current && projectId === "DLM";
      const submittedOn = dueDate(week) < today ? dueDate(week) : today;
      list.push({
        id: `WR-${projectId}-${index}`,
        projectId,
        week,
        author: byLead ? project.leadDeveloper : project.manager,
        role: byLead ? "Team Lead" : "Project Manager",
        status: draft ? "Draft" : "Submitted",
        submittedAt: draft ? null : `${submittedOn}T03:30:00Z`,
        reviewed: !current,
        rag,
        why: rag === "On track" ? "" : projectId === "DLM" ? "Client data access still not approved; ingestion paused." : "Two new modules added without timeline change.",
        summary: summaries[3 - index] ?? "",
        areas: AREAS.map((area) => ({
          area,
          rag: area === "Schedule" ? rag : area === "Scope" && growing ? "At risk" : "On track",
          note: area === "Schedule" && rag !== "On track" ? "Dates at risk if not resolved this week." : area === "Scope" && growing ? "New modules added to the plan." : "",
        })),
        lastPlan: index ? NEXT_PLAN.map((item, i) => ({ item, status: i === 1 && byLead ? "Carried over" : "Done" })) : [],
        taskIds: [],
        highlights: [`Closed ${4 + index} tasks this week`, "Client demo / review held", `Fixed ${index + 1} defects from QA`],
        nextPlan: [...NEXT_PLAN],
        riskIds: [],
        help: projectId === "DLM" ? [{ request: "Chase client security team for data access", from: "Account lead", by: addDays(week, 8) }] : [],
        onLeave: [],
        teamNote: "",
        comments: index < 2 ? [{ author: "Neha Kapoor", text: "Thanks — looks good." }] : [],
      });
    }
  }
  return list;
}

const stored = (today: string) => (reports ??= seedReports(mondayOf(today), today));

// ---------------------------------------------------------------------------------------------
// Rules
// ---------------------------------------------------------------------------------------------

/** Projects that owe a weekly report: under way, so not planned, completed or cancelled. */
export const needsReport = ({ project: p }: ReportProject) => !p.archived && !["Planning", "Completed", "Cancelled"].includes(p.status);
/** Only the project manager and team leads write reports. */
export const canReport = (rp: ReportProject) => needsReport(rp) && (rp.project.manager === CURRENT_USER || rp.ws.members.some((m) => m.name === CURRENT_USER && m.leader));
export const roleIn = (rp: ReportProject): AuthorRole => (rp.project.manager === CURRENT_USER ? "Project Manager" : "Team Lead");
export const isMine = (r: WeeklyReport) => r.author === CURRENT_USER;
export const myReport = (all: WeeklyReport[], projectId: string, week: string) => all.find((r) => r.projectId === projectId && r.week === week && isMine(r));

/** Last week's plan to follow up: from the user's own report, else from any submitted one. */
export function previousPlan(all: WeeklyReport[], projectId: string, week: string) {
  const last = all.filter((r) => r.projectId === projectId && r.week === addDays(week, -7));
  const report = last.find(isMine) ?? last.find((r) => r.status === "Submitted");
  return report ? { author: report.author, items: report.nextPlan } : null;
}

/** A new report, filled in from the project: finished tasks, open risks and what is left in the sprint. */
export function newReport(rp: ReportProject, all: WeeklyReport[], week: string): ReportContent {
  const { project, ws } = rp;
  const active = ws.sprints.find((s) => s.status === "Active");
  const lastDone = ws.sprints.filter((s) => s.status === "Completed").at(-1);
  return {
    projectId: project.id,
    week,
    rag: project.health === "At risk" || project.health === "Off track" ? project.health : "On track",
    why: "",
    summary: "",
    areas: AREAS.map((area) => ({ area, rag: "On track", note: "" })),
    lastPlan: (previousPlan(all, project.id, week)?.items ?? []).map((item) => ({ item, status: "Done" })),
    taskIds: ws.tasks.filter((t) => t.status === "Done" && (!active || t.sprintId === active.id || t.sprintId === lastDone?.id)).slice(0, 6).map((t) => t.id),
    highlights: [],
    nextPlan: active ? ws.tasks.filter((t) => t.sprintId === active.id && t.status !== "Done").slice(0, 3).map((t) => t.title) : [],
    riskIds: ws.risks.filter((r) => r.status !== "Closed").map((r) => r.id),
    help: [],
    onLeave: [],
    teamNote: "",
  };
}

// ---------------------------------------------------------------------------------------------
// Reading and changing
// ---------------------------------------------------------------------------------------------

const KEY = ["pm-weekly-reports"];

/** Every report with the projects they are about, and the actions on them. Replace the bodies with API calls. */
export function useWeeklyReports() {
  const time = useUiTime();
  const today = time.today();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: [...KEY, today],
    queryFn: () => {
      const projects: ReportProject[] = staticProjects({ scope: "all", search: "", status: null, priority: null, health: null, sort: { id: "name", desc: false } }).flatMap((p) => {
        const project = staticProjectById(p.id);
        return project ? [{ project, ws: structuredClone(workspaceOf(project, today)) }] : [];
      });
      return { projects, reports: structuredClone(stored(today)) };
    },
    // Projects and risks change on other pages.
    staleTime: 0,
  });

  const reload = () => {
    void queryClient.invalidateQueries({ queryKey: KEY });
    void queryClient.invalidateQueries({ queryKey: ["pm-workspace"] });
  };
  const workspace = (projectId: string) => {
    const project = staticProjectById(projectId);
    if (!project) throw new Error("The project no longer exists.");
    return workspaceOf(project, today);
  };
  const find = (id: string) => {
    const report = stored(today).find((r) => r.id === id);
    if (!report) throw new Error("The report no longer exists.");
    return report;
  };

  return {
    query,
    today,
    thisWeek: mondayOf(today),
    /** Creates or updates the signed-in user's report for the content's project and week; returns its id. */
    save(content: ReportContent, role: AuthorRole, status: WeeklyReport["status"]) {
      const all = stored(today);
      const existing = myReport(all, content.projectId, content.week);
      const next: WeeklyReport = {
        ...structuredClone(content),
        id: existing?.id ?? `WR-${content.projectId}-${Date.now().toString(36)}`,
        author: CURRENT_USER,
        role,
        status,
        submittedAt: status === "Submitted" ? new Date().toISOString() : null,
        reviewed: false,
        comments: existing?.comments ?? [],
      };
      reports = existing ? all.map((r) => (r === existing ? next : r)) : [...all, next];
      logActivity(workspace(content.projectId), "settings", status === "Submitted" ? "submitted their weekly report" : "saved a draft weekly report");
      reload();
      return next.id;
    },
    markReviewed(id: string) {
      const report = find(id);
      report.reviewed = true;
      report.comments.push({ author: CURRENT_USER, text: "Reviewed." });
      logActivity(workspace(report.projectId), "settings", `reviewed ${report.author}'s weekly report`);
      reload();
    },
    comment(id: string, text: string) {
      find(id).comments.push({ author: CURRENT_USER, text });
      reload();
    },
    setRiskStatus(projectId: string, riskId: string, status: RiskStatus) {
      const ws = workspace(projectId);
      const risk = ws.risks.find((r) => r.id === riskId);
      if (!risk) return;
      risk.status = status;
      logActivity(ws, "risks", `set ${riskId} to ${status} (weekly report)`);
      reload();
    },
    /** Adds a risk or issue to the project; returns its id. */
    raiseRisk(projectId: string, risk: { kind: RiskKind; title: string; severity: Severity }) {
      const ws = workspace(projectId);
      const id = `R-${Math.max(0, ...ws.risks.map((r) => Number(r.id.split("-")[1]) || 0)) + 1}`;
      ws.risks.unshift({ ...risk, id, description: "", owner: CURRENT_USER, status: "Open", raised: today.split("-").reverse().join("/"), due: "", mitigation: "" });
      logActivity(ws, "risks", `raised ${id}: ${risk.title} (weekly report)`);
      reload();
      return id;
    },
  };
}
