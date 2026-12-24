import type { ProjectPriority } from "../model";

export const TASK_TYPES = ["Story", "Task", "Bug"] as const;
export const TASK_STATUSES = ["To do", "In progress", "In review", "Done"] as const;
export const POINTS = [1, 2, 3, 5, 8, 13] as const;
export const MILESTONE_STATUSES = ["Planned", "In progress", "Completed", "Missed"] as const;
export const RISK_KINDS = ["Risk", "Issue", "Blocker"] as const;
export const SEVERITIES = ["Low", "Medium", "High", "Critical"] as const;
export const RISK_STATUSES = ["Open", "Mitigating", "Closed"] as const;
export const MEMBER_ROLES = ["Developer", "Senior Developer", "Mobile Developer", "QA Engineer", "Designer", "DevOps Engineer", "Business Analyst", "Scrum Master", "Architect"] as const;
export const ALLOCATIONS = [25, 50, 75, 80, 100] as const;

export type TaskType = (typeof TASK_TYPES)[number];
export type TaskStatus = (typeof TASK_STATUSES)[number];
export type SprintStatus = "Planned" | "Active" | "Completed";
export type MilestoneStatus = (typeof MILESTONE_STATUSES)[number];
export type RiskKind = (typeof RISK_KINDS)[number];
export type Severity = (typeof SEVERITIES)[number];
export type RiskStatus = (typeof RISK_STATUSES)[number];
export type ActivityArea = "tasks" | "sprints" | "milestones" | "risks" | "team" | "settings";

export interface Task {
  id: string;
  title: string;
  type: TaskType;
  status: TaskStatus;
  priority: ProjectPriority;
  assignee: string;
  /** "" is the backlog. */
  sprintId: string;
  points: number;
  due: string; // yyyy-MM-dd or ""
  description: string;
  rank: number;
}
export interface Sprint {
  id: string;
  name: string;
  goal: string;
  start: string;
  end: string;
  status: SprintStatus;
}
export interface Member {
  name: string;
  role: string;
  allocation: number;
  joined: string;
  leader: boolean;
}
export interface WorkMilestone {
  id: string;
  name: string;
  date: string;
  status: MilestoneStatus;
  description: string;
}
export interface WorkRisk {
  id: string;
  kind: RiskKind;
  title: string;
  description: string;
  severity: Severity;
  owner: string;
  status: RiskStatus;
  raised: string;
  due: string;
  mitigation: string;
}
export interface ActivityItem {
  id: string;
  day: string;
  time: string;
  who: string;
  area: ActivityArea;
  text: string;
}

/** Everything the project's workspace tabs show and change (in memory until the API is ready). */
export interface Workspace {
  tasks: Task[];
  sprints: Sprint[];
  members: Member[];
  milestones: WorkMilestone[];
  risks: WorkRisk[];
  activity: ActivityItem[];
  nextTaskNo: number;
}

export const activityAreas: { value: "" | ActivityArea; label: string }[] = [
  { value: "", label: "All activity" },
  { value: "tasks", label: "Tasks" },
  { value: "sprints", label: "Sprints" },
  { value: "milestones", label: "Milestones" },
  { value: "risks", label: "Risks & issues" },
  { value: "team", label: "Team" },
  { value: "settings", label: "Settings" },
];
