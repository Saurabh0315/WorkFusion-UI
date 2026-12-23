import { createElement } from "react";
import type { ModuleManifest } from "@techraq-platform/platform";
import { Settings, SlidersHorizontal } from "lucide-react";
/** Config: platform set-up (masters, access, templates, audit). Each settings card opens its own page. */
export const configModule: ModuleManifest = {
  id: "config",
  label: "Config",
  basePath: "/config",
  requires: "config.access",
  icon: SlidersHorizontal,
  description: "Platform settings: masters, roles, users, audit logs, templates and categories",
  nav: [{ id: "config-settings", label: "Settings", path: "settings", icon: Settings, requires: "config.settings.read" }],
  routes: [
    { index: true, lazy: async () => ({ Component: (await import("./pages/SettingsPage")).SettingsPage }) },
    { path: "settings", lazy: async () => ({ Component: (await import("./pages/SettingsPage")).SettingsPage }) },
    { path: "masters", lazy: async () => ({ Component: (await import("./pages/ConfigTypesPage")).ConfigTypesPage }) },
    { path: "settings/users", lazy: async () => ({ Component: (await import("./pages/EmployeesPage")).EmployeesPage }) },
    ...[
      { path: "audit-logs", title: "Audit Logs" },
      { path: "email-templates", title: "Email Templates" },
      { path: "categories", title: "Category Management" },
    ].map(({ path, title }) => ({
      path,
      lazy: async () => {
        const { SectionPage } = await import("./pages/SectionPage");
        return { Component: () => createElement(SectionPage, { title }) };
      },
    })),
  ],
};
