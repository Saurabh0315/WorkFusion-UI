export type ProjectStatus = "Planned" | "OnTrack" | "AtRisk" | "Delayed" | "Completed";

export const statusMeta: Record<ProjectStatus, { label: string; tone: "ok" | "warn" | "bad" | "info" | "mute" }> = {
  Planned: { label: "Planned", tone: "mute" },
  OnTrack: { label: "On track", tone: "ok" },
  AtRisk: { label: "At risk", tone: "warn" },
  Delayed: { label: "Delayed", tone: "bad" },
  Completed: { label: "Completed", tone: "info" },
};

export interface ProjectListItem {
  id: string;
  code: string;
  name: string;
  client: string;
  owner: string;
  status: ProjectStatus;
  progress: number;
  dueDate: string; // yyyy-MM-dd
  budget: number;
  spent: number;
  memberCount: number;
}

export interface ProjectDetail extends Omit<ProjectListItem, "memberCount"> {
  description: string | null;
  startDate: string;
  members: { employeeId: string; fullName: string; role: string }[];
}

export interface DashboardSummary {
  activeProjects: number;
  openWorkItems: number;
  overdueWorkItems: number;
  budget: number;
  spent: number;
  byStatus: { status: ProjectStatus; count: number }[];
  dueSoon: ProjectListItem[];
}

export const inr = (value: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", notation: "compact", maximumFractionDigits: 1 }).format(value);
      