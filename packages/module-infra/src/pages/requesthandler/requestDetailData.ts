import { requests, type RequestItem } from "./requestData";

/** Everything the request page shows for one request (static data for now). */
export interface RequestDetail {
  request: RequestItem;
  raisedOn: string;
  priority: string;
  details: { label: string; value: string }[];
  activity: { text: string; by: string }[];
}

export function requestDetail(id: string | undefined): RequestDetail | undefined {
  const request = requests.find((r) => r.id === id);
  if (!request) return undefined;
  return {
    request,
    raisedOn: `${request.raised} 2026, 10:12`,
    priority: "High",
    details: [
      { label: "Request type", value: request.type },
      { label: "Resource", value: request.id === "REQ-2041" ? "Azure subscription · tr-prod / rg-kantar-insights" : request.subtitle },
      { label: "Access level", value: "Contributor" },
      { label: "Needed by", value: "02 Dec 2026" },
      { label: "Access until", value: "31 Mar 2027 (auto-revoke)" },
      { label: "Project", value: "Kantar Insights Portal" },
      { label: "Justification", value: "Deploy release 2.4 hot-fix pipelines and review App Service logs for the Kantar Insights Portal." },
    ],
    activity: [
      { text: "Request submitted", by: `Sneha Reddy · ${request.raised}, 10:12` },
      { text: "Assigned to Delivery Manager for approval", by: `System · ${request.raised}, 10:12` },
      { text: "Reminder sent to Arjun Mehta", by: `System · ${request.raised}, 16:00` },
    ],
  };
}

export const flowSteps = [
  { label: "Requester", detail: "You · submitted" },
  { label: "Delivery Manager", detail: "Arjun Mehta · approves business need" },
  { label: "IT Admin", detail: "Kiran Rao · validates & provisions" },
  { label: "Access provisioned", detail: "Credentials / device issued" },
  { label: "Notification", detail: "Requester notified by email & in-app" },
];
