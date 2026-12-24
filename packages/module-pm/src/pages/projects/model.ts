export const PROJECT_STATUSES = ["Planning", "In progress", "On hold", "Completed", "Cancelled"] as const;
export const PROJECT_PRIORITIES = ["Low", "Medium", "High", "Critical"] as const;
export const PROJECT_HEALTH = ["Not measured", "On track", "At risk", "Off track"] as const;

export type ProjectStatus = (typeof PROJECT_STATUSES)[number];
export type ProjectPriority = (typeof PROJECT_PRIORITIES)[number];
export type ProjectHealth = (typeof PROJECT_HEALTH)[number];

type Tone = "ok" | "warn" | "bad" | "info" | "mute" | "accent";

/** Fields returned by the project list endpoint. */
export interface ProjectListItem {
  projectId: number;
  code: string;
  name: string;
  tags: string | null;
  status: string;
  priority: string;
  startDate: string;
  dueDate: string;
}

/** Fields returned by the milestone endpoints. */
export interface ProjectMilestone {
  milestoneId: number;
  projectId: number;
  milestoneName: string;
  targetDate: string;
  status: string | null;
  description: string | null;
}

export interface MilestoneWrite {
  milestoneName: string;
  targetDate: string;
  status: string;
  description: string | null;
}

export interface ProjectRisk {
  riskId: number;
  projectId: number;
  type: string;
  severity: string;
  title: string;
  description: string | null;
  ownerId: number | null;
  ownerName: string | null;
  dueDate: string | null; // yyyy-MM-dd
  mitigationPlan: string | null;
  status: string;
  createdAt: string;
  createdBy: number;
  modifiedAt: string | null;
  modifiedBy: number | null;
}

export interface RiskWrite {
  type: string;
  severity: string;
  title: string;
  description: string | null;
  ownerId: number | null;
  dueDate: string | null;
  mitigationPlan: string | null;
  status: string;
}

export interface RiskFilters {
  type: string | null;
  severity: string | null;
  status: string | null;
  ownerId: number | null;
}

export interface RiskOwner {
  entityId: number;
  name: string;
}

/** The badge tone of each status and health value. */
export const statusTone: Record<ProjectStatus, Tone> = { Planning: "info", "In progress": "accent", "On hold": "warn", Completed: "ok", Cancelled: "bad" };
export const healthTone: Record<ProjectHealth, Tone> = { "Not measured": "mute", "On track": "ok", "At risk": "warn", "Off track": "bad" };

/** One project row of the list (static data until the API is ready). */
export interface Project {
  id: string;
  name: string;
  entityName: string;
  manager: string;
  department: string;
  status: ProjectStatus;
  priority: ProjectPriority;
  health: ProjectHealth;
  startDate: string; // yyyy-MM-dd
  endDate: string; // yyyy-MM-dd
  tags: string[];
  leadDeveloper: string;
  qaLead: string;
  members: string[];
  /** An archived project is read-only and hidden from the list. */
  archived?: boolean;
}

/** The tabs above the list: which projects the signed-in user can see. */
export type ProjectScope = "all" | "mine" | "member";

/** The signed-in user in the static data. */
export const CURRENT_USER = "Neha Kapoor";

/** Name, department and role of everyone who can be picked as a manager, lead or member. */
export const PEOPLE: Record<string, { department: string; role: string }> = {
  "Neha Kapoor": { department: "Engineering", role: "Project Manager" },
  "Ravi Kumar": { department: "Engineering", role: "Project Manager" },
  "Vikram Mehta": { department: "Engineering", role: "Delivery Manager" },
  "Arjun Nair": { department: "Data & AI", role: "Project Manager" },
  "Priya Sharma": { department: "Design", role: "Design Lead" },
  "Karan Malhotra": { department: "Engineering", role: "Lead Developer" },
  "Sneha Reddy": { department: "Engineering", role: "Senior Developer" },
  "Ananya Rao": { department: "Engineering", role: "Lead Developer" },
  "Kiran Rao": { department: "Infrastructure", role: "DevOps Engineer" },
  "Rahul Pillai": { department: "Quality Assurance", role: "QA Lead" },
  "Meghana Reddy": { department: "Quality Assurance", role: "QA Lead" },
  "Divya Iyer": { department: "Engineering", role: "Mobile Developer" },
  "Suresh Babu": { department: "Engineering", role: "Architect" },
  "Kavya Patel": { department: "Data & AI", role: "BI Developer" },
};
export const PEOPLE_NAMES = Object.keys(PEOPLE);

/** Whether a project belongs to a tab for the signed-in user. */
export const inScope = (p: Project, scope: ProjectScope) =>
  scope === "all" ||
  (scope === "mine" ? p.manager === CURRENT_USER : p.manager !== CURRENT_USER && (p.members.includes(CURRENT_USER) || p.leadDeveloper === CURRENT_USER || p.qaLead === CURRENT_USER));

/** A project ID from its name when the user leaves it empty: initials of up to three words, or the first three letters. */
export const autoProjectId = (name: string) => {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "";
  return (words.length > 1 ? words.map((w) => w[0]).join("").slice(0, 3) : words[0]!.slice(0, 3)).toUpperCase();
};

/** What the project details page shows beyond the list row. */
export interface Milestone {
  name: string;
  date: string; // yyyy-MM-dd
  status: "Planned" | "In progress" | "Completed";
}
export interface Risk {
  kind: "Risk" | "Issue" | "Blocker";
  title: string;
  owner: string;
  raised: string;
}
export interface ProjectExtra {
  description: string;
  objectives: string;
  budget: string;
  healthCheckedAt: string;
  teamCount: number;
  milestones: Milestone[];
  risks: Risk[];
}
export type ProjectDetail = Project & ProjectExtra;
