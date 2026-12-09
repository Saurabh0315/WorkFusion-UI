import { infraMocks } from "./mocks";
import type { ModuleManifest } from "@techraq-platform/platform";
import { KeyRound, Laptop, Server, UserCog } from "lucide-react";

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
    { id: "infra-users", label: "Users", path: "users", icon: UserCog, requires: "infra.users.read" },
    { id: "infra-roles", label: "Roles", path: "roles", icon: KeyRound, requires: "infra.roles.read" },
  ],
  mocks: infraMocks,
  routes: [
    { index: true, lazy: async () => ({ Component: (await import("./pages/asset/Assetlist")).AssetsPage }) },
    { path: "assets", lazy: async () => ({ Component: (await import("./pages/asset/Assetlist")).AssetsPage }) },
    { path: "assets/new", lazy: async () => ({ Component: (await import("./pages/asset/Addasset")).AddAssetPage }) },
    { path: "users", lazy: async () => ({ Component: (await import("./pages/UsersPage")).UsersPage }) },
    { path: "roles", lazy: async () => ({ Component: (await import("./pages/RolesPage")).RolesPage }) },
  ],
};
