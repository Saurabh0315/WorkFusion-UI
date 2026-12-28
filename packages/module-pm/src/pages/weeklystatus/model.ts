import { addDays } from "../projects/workspace/seed";
import type { ProjectDetail } from "../projects/model";
import type { Workspace } from "../projects/workspace/types";

export const RAG_STATUSES = ["On track", "At risk", "Off track"] as const;
export const AREAS = ["Schedule", "Scope", "Budget", "Team"] as const;
export const PLAN_STATUSES = ["Done", "Carried over", "Dropped"] as const;

export type Rag = (typeof RAG_STATUSES)[number];
export type Area = (typeof AREAS)[number];
export type PlanStatus = (typeof PLAN_STATUSES)[number];
export type AuthorRole = "Project Manager" | "Team Lead";

export const ragTone = { "On track": "ok", "At risk": "warn", "Off track": "bad" } as const satisfies Record<Rag, string>;
export const planTone = { Done: "ok", "Carried over": "warn", Dropped: "mute" } as const satisfies Record<PlanStatus, string>;

export interface HelpRequest {
  request: string;
  from: string;
  /** yyyy-MM-dd or "". */
  by: string;
}

/** What the author writes. */
export interface ReportContent {
  projectId: string;
  /** The Monday of the week, yyyy-MM-dd. */
  week: string;
  rag: Rag;
  why: string;
  summary: string;
  areas: { area: Area; rag: Rag; note: string }[];
  lastPlan: { item: string; status: PlanStatus }[];
  taskIds: string[];
  highlights: string[];
  nextPlan: string[];
  riskIds: string[];
  help: HelpRequest[];
  onLeave: string[];
  teamNote: string;
}

/** One report per author, per project, per week. */
export interface WeeklyReport extends ReportContent {
  id: string;
  author: string;
  role: AuthorRole;
  status: "Draft" | "Submitted";
  /** UTC instant, null while it is a draft. */
  submittedAt: string | null;
  reviewed: boolean;
  comments: { author: string; text: string }[];
}

export interface ReportProject {
  project: ProjectDetail;
  ws: Workspace;
}

export const LIST_PATH = "/pm/weeklystatus";
export const reportPath = (id: string) => `${LIST_PATH}/${id}`;
/** The editor always opens the signed-in user's own report for a project and week. */
export const editorPath = (projectId: string, week: string) => `${LIST_PATH}/new?${new URLSearchParams({ project: projectId, week }).toString()}`;

/** The Monday of the week `iso` is in. */
export const mondayOf = (iso: string) => addDays(iso, -((new Date(`${iso}T00:00:00Z`).getUTCDay() + 6) % 7));
/** Reports are due on the Friday of their week. */
export const dueDate = (week: string) => addDays(week, 4);
