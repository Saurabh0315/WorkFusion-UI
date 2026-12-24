import type { ModuleManifest } from "@techraq-platform/platform";
import { FolderKanban, LayoutDashboard, UsersRound } from "lucide-react";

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
    { id: "pm-resources", label: "Resources", path: "resources", icon: UsersRound, requires: "pm.resources.read" },
  ],
  routes: [
    { index: true, lazy: async () => ({ Component: (await import("./pages/DashboardPage")).DashboardPage }) },
    { path: "projects", lazy: async () => ({ Component: (await import("./pages/projects/ProjectsPage")).ProjectsPage }) },
    { path: "projects/new", lazy: async () => ({ Component: (await import("./pages/projects/CreateProjectPage")).CreateProjectPage }) },
    { path: "projects/:id", lazy: async () => ({ Component: (await import("./pages/projects/ProjectOverviewPage")).ProjectOverviewPage }) },
    { path: "resources", lazy: async () => ({ Component: (await import("./pages/ResourcesPage")).ResourcesPage }) },
  ],
};
