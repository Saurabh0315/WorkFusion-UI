/** Static data for the request pages (replace with API calls when the endpoints exist). */

export type RequestStatus = "Pending" | "In progress" | "Provisioned" | "Rejected" | "Withdrawn";

export interface RequestItem {
  id: string;
  title: string;
  subtitle: string;
  type: string;
  raised: string;
  /** 1 = with Delivery Manager, 2 = with IT Admin, 5 = done. */
  step: number;
  status: RequestStatus;
}

export const requests: RequestItem[] = [
  { id: "REQ-2041", title: "Azure Access", subtitle: "tr-prod / rg-kantar", type: "Azure Access", raised: "30 Nov", step: 1, status: "Pending" },
  { id: "REQ-2027", title: "Software License Request", subtitle: "Figma Professional", type: "Software License Request", raised: "24 Nov", step: 5, status: "Provisioned" },
  { id: "REQ-2019", title: "Laptop/System Request", subtitle: "27″ Dell monitor", type: "Laptop/System Request", raised: "21 Nov", step: 2, status: "In progress" },
  { id: "REQ-2004", title: "Database Access", subtitle: "alt-n-prod (replica)", type: "Database Access", raised: "14 Nov", step: 1, status: "Rejected" },
];

export const statusTone: Record<RequestStatus, "ok" | "warn" | "bad" | "info" | "mute"> = {
  Pending: "warn",
  "In progress": "info",
  Provisioned: "ok",
  Rejected: "bad",
  Withdrawn: "bad",
};

export function whereItIsNow(r: RequestItem): string {
  if (r.status === "Rejected") return "Rejected by Delivery Manager";
  if (r.status === "Withdrawn") return "Withdrawn by you";
  if (r.status === "Provisioned") return "Step 5 of 5 · Notified";
  return r.step === 1 ? "Step 2 of 5 · Delivery Manager" : "Step 3 of 5 · IT Admin";
}

export const requestTypes = [
  { value: "Biomatrix Access", description: "Office biometric / door access" },
  { value: "Azure Access", description: "Subscriptions, resource groups, roles" },
  { value: "Database Access", description: "PostgreSQL, SQL Server, MongoDB" },
  { value: "IONOS Access", description: "IONOS cloud & hosting panel" },
  { value: "Laptop/System Request", description: "New, replacement or upgrade" },
  { value: "Active Directory Access", description: "AD groups, shared drives, mail lists" },
  { value: "Local Server Access", description: "On-prem servers & file shares" },
  { value: "Software Installation", description: "Install approved software" },
  { value: "Software License Request", description: "Paid licences & seats" },
] as const;

export const resourceOptions = [
  { value: "tr-prod", label: "Azure subscription · tr-prod" },
  { value: "tr-dev", label: "Azure subscription · tr-dev" },
];
export const accessLevelOptions = ["Contributor", "Reader", "Owner"].map((v) => ({ value: v, label: v }));
export const projectOptions = ["Kantar Insights Portal", "WorkFusion Platform"].map((v) => ({ value: v, label: v }));
export const priorityOptions = ["High", "Normal", "Low"].map((v) => ({ value: v, label: v }));

export const approvalFlow = [
  { label: "Requester", detail: "You · draft" },
  { label: "Delivery Manager", detail: "Arjun Mehta · approves business need" },
  { label: "IT Admin", detail: "Kiran Rao · validates & provisions" },
  { label: "Access provisioned", detail: "Credentials / device issued" },
  { label: "Notification", detail: "Requester notified by email & in-app" },
];
