export type RequisitionStatus = "Open" | "OnHold" | "Closed";
export type CandidateStage = "Applied" | "Screening" | "Interview" | "Offer" | "Hired" | "Rejected";

export const requisitionStatus: Record<RequisitionStatus, { label: string; tone: "ok" | "warn" | "mute" }> = {
  Open: { label: "Open", tone: "ok" },
  OnHold: { label: "On hold", tone: "warn" },
  Closed: { label: "Closed", tone: "mute" },
};

export const candidateStage: Record<CandidateStage, { label: string; tone: "ok" | "warn" | "bad" | "info" | "mute" | "accent" }> = {
  Applied: { label: "Applied", tone: "mute" },
  Screening: { label: "Screening", tone: "info" },
  Interview: { label: "Interview", tone: "accent" },
  Offer: { label: "Offer", tone: "warn" },
  Hired: { label: "Hired", tone: "ok" },
  Rejected: { label: "Rejected", tone: "bad" },
};

export interface RequisitionListItem {
  id: string;
  code: string;
  title: string;
  department: string;
  hiringManager: string;
  openings: number;
  status: RequisitionStatus;
  openedOn: string; // yyyy-MM-dd
  candidateCount: number;
  interviewCount: number;
}

export interface CandidateListItem {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  stage: CandidateStage;
  employeeId: string | null;
}

export interface RequisitionDetail extends Omit<RequisitionListItem, "candidateCount" | "interviewCount"> {
  candidates: CandidateListItem[];
}
