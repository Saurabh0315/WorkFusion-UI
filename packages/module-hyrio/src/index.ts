import { hyrioMocks } from "./mocks";
import type { ModuleManifest } from "@techraq-platform/platform";
import { Briefcase, ClipboardList, Users } from "lucide-react";

/** Hyrio: Hiring (requisitions, candidates, hire) and HRMS (employees, departments). API: /api/hyrio. */
export const hyrioModule: ModuleManifest = {
  id: "hyrio",
  label: "Hyrio",
  basePath: "/hyrio",
  requires: "hyrio.access",
  icon: Briefcase,
  description: "Hiring and HRMS: requisitions, candidates and employees",
  nav: [
    { id: "hyrio-requisitions", label: "Requisitions", path: "requisitions", icon: ClipboardList, requires: "hyrio.requisitions.read" },
    { id: "hyrio-employees", label: "Employees", path: "employees", icon: Users, requires: "hyrio.employees.read" },
  ],
  mocks: hyrioMocks,
  routes: [
    { index: true, lazy: async () => ({ Component: (await import("./pages/RequisitionsPage")).RequisitionsPage }) },
    { path: "requisitions", lazy: async () => ({ Component: (await import("./pages/RequisitionsPage")).RequisitionsPage }) },
    { path: "requisitions/:id", lazy: async () => ({ Component: (await import("./pages/RequisitionDetailPage")).RequisitionDetailPage }) },
    { path: "employees", lazy: async () => ({ Component: (await import("./pages/EmployeesPage")).EmployeesPage }) },
  ],
};



// const hyrioModule :any =[
//   Candidates, Job Postings,Interviews ,
// ]
// const InfrastructureModule :any =[
//   Assets, Repair History
// ]

// Const SettingsModule :any =[
//   Masters,Role Configuration,User Management,Audit Logs,Email Templates,Category Management,
// ]


