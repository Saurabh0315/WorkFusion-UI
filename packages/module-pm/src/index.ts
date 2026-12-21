import type { ModuleManifest } from "@techraq-platform/platform";
import { ClipboardCheck, FolderKanban, LayoutDashboard, UsersRound } from "lucide-react";

/** Project Management, including Resource Management (schema "pm"). */
export const pmModule: ModuleManifest = {
  id: "pm",
  label: "Projm",
  basePath: "/pm",
  requires: "pm.access",
  icon: FolderKanban,
  description: "Projects, tasks and resource allocation",
  nav: [
    { id: "pm-dashboard", label: "Dashboard", path: "", icon: LayoutDashboard, requires: "pm.projects.read", pinned: true },
    { id: "pm-projects", label: "All projects", path: "projects", icon: FolderKanban, requires: "pm.projects.read" },
    { id: "pm-weekly-status", label: "Weekly status", path: "weekly-status", icon: ClipboardCheck, requires: "pm.projects.read" },
    { id: "pm-resources", label: "Resources", path: "resources", icon: UsersRound, requires: "pm.resources.read" },
  ],
  routes: [
    { index: true, lazy: async () => ({ Component: (await import("./pages/DashboardPage")).DashboardPage }) },
    { path: "projects", lazy: async () => ({ Component: (await import("./pages/ProjectsPage")).ProjectsPage }) },
    { path: "projects/:id", lazy: async () => ({ Component: (await import("./pages/ProjectDetailPage")).ProjectDetailPage }) },
    { path: "resources", lazy: async () => ({ Component: (await import("./pages/resources/ResourcesPage")).ResourcesPage }) },
    { path: "weekly-status", lazy: async () => ({ Component: (await import("./pages/weeklystatus/WeeklyStatusPage")).WeeklyStatusPage }) },
    { path: "weekly-status/new", lazy: async () => ({ Component: (await import("./pages/weeklystatus/CreateWeeklyStatusPage")).CreateWeeklyStatusPage }) },
    { path: "weekly-status/:id", lazy: async () => ({ Component: (await import("./pages/weeklystatus/WeeklyStatusDetailPage")).WeeklyStatusDetailPage }) },
  ],
};
