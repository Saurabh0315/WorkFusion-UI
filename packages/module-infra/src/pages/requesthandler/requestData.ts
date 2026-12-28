import { Building2, Database, Download, KeyRound, Laptop, Layers3, Server, UserRound, UsersRound } from "lucide-react";
import type { RequestListItem } from "./requestApi";

export type RequestItem = RequestListItem;

export function getRequestTypeIcon(type: string) {
  switch (type) {
    case "Azure Access": return Layers3;
    case "Database Access": return Database;
    case "IONOS Access": return Building2;
    case "Laptop/System Request": return Laptop;
    case "Active Directory Access": return UsersRound;
    case "Local Server Access": return Server;
    case "Software Installation": return Download;
    case "Software License Request": return KeyRound;
    default: return UserRound;
  }
}

export function statusTone(status: string): "ok" | "warn" | "bad" | "info" | "mute" {
  switch (status.toLowerCase()) {
    case "provisioned":
    case "completed":
      return "ok";
    case "draft":
    case "pending":
    case "submitted":
      return "warn";
    case "rejected":
    case "cancelled":
    case "withdrawn":
      return "bad";
    case "in progress":
    case "inprogress":
      return "info";
    default:
      return "mute";
  }
}

export function displayRequestStatus(status: string): string {
  return status;
}

export function formatRaisedDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat(undefined, { day: "2-digit", month: "short" }).format(date);
}

export function formatRequestDate(value: string): string {
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? new Date(`${value}T00:00:00`)
    : new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat(undefined, { day: "2-digit", month: "short", year: "numeric" }).format(date);
}

export const resourceOptions = [
  { value: "SQL Server - tr-dev", label: "SQL Server - tr-dev" },
  { value: "Azure subscription - tr-dev", label: "Azure subscription - tr-dev" },
];
export const accessLevelOptions = ["Contributor", "Reader", "Owner"].map((value) => ({ value, label: value }));
export const priorityOptions = ["High", "Normal", "Low"].map((value) => ({ value, label: value }));
export const projectOptions = [
  { value: "1", label: "Kantar Insights Portal" },
  { value: "2", label: "WorkFusion Platform" },
];
