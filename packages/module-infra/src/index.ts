import type { ModuleManifest } from "@techraq-platform/platform";
import { ClipboardList, History, KeyRound, Laptop, Server, UserCog } from "lucide-react";

/** Infra: Access Management (users, roles for every module) and Asset Management. API: /api/infra. */
export const infraModule: ModuleManifest = {
  id: "infra",
  label: "Infra",
  basePath: "/infra",
  requires: "infra.access",
  icon: Server,
  description: "Access Management and Asset Management",
  nav: [
    { id: "infra-assets", label: "Assets", path: "assets", icon: Laptop, requires: "infra.assets.read" },
    { id: "infra-requests", label: "My requests", path: "requests", icon: ClipboardList },
    { id: "infra-inventory", label: "Server Inventory", path: "inventory", icon: Server, requires: "infra.assets.read" },
    { id: "infra-repairs", label: "Repair history", path: "repairs", icon: History, requires: "infra.repairs.read" },
    { id: "infra-roles", label: "Roles", path: "roles", icon: KeyRound, requires: "infra.roles.read" },
    { id: "infra-users", label: "Users", path: "users", icon: UserCog, requires: "infra.users.read" },
  ],
  routes: [
    { index: true, lazy: async () => ({ Component: (await import("./pages/asset/Assetlist")).AssetsPage }) },
    { path: "assets", lazy: async () => ({ Component: (await import("./pages/asset/Assetlist")).AssetsPage }) },
    { path: "assets/new", lazy: async () => ({ Component: (await import("./pages/asset/Addasset")).AddAssetPage }) },
    { path: "assets/:id/edit", lazy: async () => ({ Component: (await import("./pages/asset/Editasset")).EditAssetPage }) },
    { path: "requests", lazy: async () => ({ Component: (await import("./pages/requesthandler/MyRequestsPage")).MyRequestsPage }) },
    { path: "requests/new", lazy: async () => ({ Component: (await import("./pages/requesthandler/NewRequestPage")).NewRequestPage }) },
    { path: "requests/:id", lazy: async () => ({ Component: (await import("./pages/requesthandler/RequestDetailPage")).RequestDetailPage }) },
    { path: "repairs", lazy: async () => ({ Component: (await import("./pages/RepairHistoryPage")).RepairHistoryPage }) },
    { path: "users", lazy: async () => ({ Component: (await import("./pages/UsersPage")).UsersPage }) },
    { path: "roles", lazy: async () => ({ Component: (await import("./pages/RolesPage")).RolesPage }) },
    { path: "inventory/new", lazy: async () => ({ Component: (await import("./pages/serverinventory/NewServerPage")).NewServerPage }) },
    { path: "inventory", lazy: async () => ({ Component: (await import("./pages/serverinventory/ServerInventoryPage")).ServerInventoryPage }) },
  ],
};
