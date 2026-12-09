import { ApiError, paginate, type Me, type MockRoute } from "@techraq-platform/platform";

const me: Me = {
  userId: "u1",
  displayName: "Demo Admin",
  email: "demo.admin@example.com",
  employeeId: "e1",
  roles: ["Administrator"],
  modules: ["pm", "hyrio", "infra", "config"],
  permissions: [
    "pm.access", "pm.projects.read", "pm.resources.read",
    "hyrio.access", "hyrio.employees.read", "hyrio.requisitions.read", "hyrio.candidates.read", "hyrio.hire", "hyrio.jobpostings.read", "hyrio.interviews.read",
    "infra.access", "infra.users.read", "infra.roles.read", "infra.assets.read", "infra.assets.write", "infra.repairs.read", "config.access", "config.settings.read",
  ],
};

const repairs = [
  { id: "rp1", assetTag: "LAP-0007", assetName: "Dell Latitude 7420", issue: "Battery not charging", vendor: "Dell Service Centre", sentOn: "2026-11-18", returnedOn: null, cost: 0, status: "InRepair" },
  { id: "rp2", assetTag: "LAP-0012", assetName: "MacBook Pro 14", issue: "Cracked screen", vendor: "Apple Authorised", sentOn: "2026-10-02", returnedOn: "2026-10-15", cost: 18500, status: "Repaired" },
  { id: "rp3", assetTag: "MON-0003", assetName: "LG 27 inch monitor", issue: "No display", vendor: "LG Service", sentOn: "2026-09-10", returnedOn: "2026-09-24", cost: 0, status: "Unrepairable" },
  { id: "rp4", assetTag: "PHN-0002", assetName: "Pixel 8", issue: "Speaker failure", vendor: "Google Support", sentOn: "2026-08-22", returnedOn: "2026-09-01", cost: 4200, status: "Repaired" },
];

const users = [
  { id: "u1", displayName: "Demo Admin", email: "demo.admin@example.com", isActive: true, signedIn: true, roles: ["Administrator"] },
  { id: "u2", displayName: "Asha Rao", email: "asha.rao@example.com", isActive: true, signedIn: true, roles: ["Project Manager"] },
  { id: "u3", displayName: "Vikram Shah", email: "vikram.shah@example.com", isActive: true, signedIn: false, roles: ["Engineer", "Reviewer"] },
  { id: "u4", displayName: "Meera Nair", email: "meera.nair@example.com", isActive: false, signedIn: false, roles: ["Viewer"] },
];

const roles = [
  { id: "ro1", name: "Administrator", description: "Full access to every module", isSystem: true, permissionCount: 13, userCount: 1 },
  { id: "ro2", name: "Project Manager", description: "Manage projects and resources", isSystem: true, permissionCount: 4, userCount: 1 },
  { id: "ro3", name: "Engineer", description: "Read projects", isSystem: false, permissionCount: 2, userCount: 1 },
  { id: "ro4", name: "Viewer", description: null, isSystem: false, permissionCount: 1, userCount: 1 },
];

type Status = "InStock" | "Assigned" | "InRepair" | "Retired";

interface Asset {
  id: string;
  tag: string;
  name: string;
  category: string;
  serialNumber: string | null;
  status: Status;
  assignedEmployeeId: string | null;
  assignedTo: string | null;
  assignedOn: string | null;
  purchasedOn: string;
  cost: number;
}

const unassigned = { assignedEmployeeId: null, assignedTo: null, assignedOn: null } as const;

const assets: Asset[] = [
  { id: "as1", tag: "LAP-0001", name: "MacBook Pro 14 inch", category: "Laptop", serialNumber: "C02XK1", status: "Assigned", assignedEmployeeId: "e2", assignedTo: "Vikram Shah", assignedOn: "2026-02-01", purchasedOn: "2026-01-15", cost: 210_000 },
  { id: "as2", tag: "LAP-0002", name: "Dell Latitude 5440", category: "Laptop", serialNumber: "DL5440A", status: "InStock", ...unassigned, purchasedOn: "2026-03-10", cost: 95_000 },
  { id: "as3", tag: "MON-0001", name: "LG UltraFine 27 inch", category: "Monitor", serialNumber: null, status: "Assigned", assignedEmployeeId: "e3", assignedTo: "Neha Iyer", assignedOn: "2026-04-02", purchasedOn: "2026-03-20", cost: 38_000 },
  { id: "as4", tag: "PHN-0001", name: "iPhone 15", category: "Phone", serialNumber: "F2LXQ9", status: "InRepair", ...unassigned, purchasedOn: "2025-11-11", cost: 79_900 },
  { id: "as5", tag: "SRV-0001", name: "Dell PowerEdge R650", category: "Server", serialNumber: "SRV650X", status: "InStock", ...unassigned, purchasedOn: "2025-08-01", cost: 640_000 },
  { id: "as6", tag: "LIC-0001", name: "JetBrains All Products", category: "SoftwareLicense", serialNumber: null, status: "Retired", ...unassigned, purchasedOn: "2024-12-01", cost: 25_000 },
];

/** Static API for the infra module (used while VITE_USE_MOCK is not "false"). */
export const infraMocks: readonly MockRoute[] = [
  { method: "GET", path: "/infra/me", handler: () => me },
  { method: "GET", path: "/infra/users", handler: ({ query }) => paginate(users, query) },
  { method: "GET", path: "/infra/roles", handler: () => roles },
  {
    method: "GET",
    path: "/infra/assets/summary",
    handler: () => ({
      total: assets.length,
      inStock: assets.filter((a) => a.status === "InStock").length,
      assigned: assets.filter((a) => a.status === "Assigned").length,
      inRepair: assets.filter((a) => a.status === "InRepair").length,
      totalCost: assets.reduce((sum, a) => sum + a.cost, 0),
    }),
  },
  {
    method: "GET",
    path: "/infra/repairs",
    handler: ({ query }) => paginate(query.get("status") ? repairs.filter((r) => r.status === query.get("status")) : repairs, query),
  },
  {
    method: "GET",
    path: "/infra/assets",
    handler: ({ query }) => {
      const status = query.get("status");
      const category = query.get("category");
      return paginate(assets.filter((a) => (!status || a.status === status) && (!category || a.category === category)), query);
    },
  },
  {
    method: "POST",
    path: "/infra/assets",
    handler: ({ body }) => {
      const input = body as Pick<Asset, "tag" | "name" | "category" | "serialNumber" | "purchasedOn"> & { cost: number | null };
      const tag = input.tag.trim().toUpperCase();
      if (assets.some((a) => a.tag === tag)) {
        throw new ApiError(400, { title: "Validation failed", errors: { tag: ["This tag is already in use."] } }, "Validation failed");
      }
      const id = `as${assets.length + 1}`;
      assets.push({ ...input, tag, cost: input.cost ?? 0, id, status: "InStock", ...unassigned });
      return { id };
    },
  },
  {
    method: "POST",
    path: "/infra/assets/:id/return",
    handler: ({ params }) => {
      const asset = assets.find((a) => a.id === params.id);
      if (asset) Object.assign(asset, { status: "InStock", ...unassigned });
      return undefined;
    },
  },
];
