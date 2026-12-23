import type { Me } from "@techraq-platform/platform";

/**
 * The signed-in user, set here until there is a real source for it (GET /api/infra/me was removed).
 * Its permissions decide which menu items and pages the shell shows. Replace it when sign-in returns
 * the user's real roles and permissions.
 */
export const currentUser: Me = {
  userId: "u1",
  displayName: "Demo Admin",
  email: "demo.admin@example.com",
  employeeId: "e1",
  roles: ["Administrator"],
  modules: ["pm", "hyrio", "infra", "config"],
  permissions: [
    "pm.access", "pm.projects.read", "pm.projects.write", "pm.resources.read",
    "hyrio.access", "hyrio.employees.read", "hyrio.employees.write", "hyrio.requisitions.read", "hyrio.candidates.read", "hyrio.candidates.write", "hyrio.hire", "hyrio.jobpostings.read", "hyrio.jobpostings.write", "hyrio.interviews.read",
    "infra.access", "infra.users.read", "infra.roles.read", "infra.roles.manage", "infra.assets.read", "infra.assets.write", "infra.repairs.read", "config.access", "config.settings.read", "config.settings.write",
  ],
};
