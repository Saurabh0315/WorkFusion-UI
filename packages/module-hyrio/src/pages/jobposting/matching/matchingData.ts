/** A candidate suggested for a job post, as GetMatchingCandidates returns it. */
export type InviteStatus = "Not Sent" | "Shortlisted" | "Invitation Sent" | "Resent";

export interface MatchingCandidate {
  candidateId: number;
  name: string;
  email: string;
  mobileNumber: string;
  /** Years, as the candidate list shows them. */
  experience: number | null;
  primarySkill: string;
  inviteStatus: InviteStatus;
  interviewStatus: string;
  hasInterview: boolean;
  /** The candidate's communication record for this job (0 when none yet). */
  commStatusId: number;
}

export const inviteTone = { "Not Sent": "mute", Shortlisted: "info", "Invitation Sent": "ok", Resent: "warn" } as const;
export const inviteTooltip: Record<InviteStatus, string> = {
  "Not Sent": "No job invitation has been sent to this candidate yet",
  Shortlisted: "Shortlisted for this job; no invitation sent yet",
  "Invitation Sent": "Job invitation has been sent to this candidate",
  Resent: "Job invitation has been sent to this candidate again",
};
export const jobStatusTone = (status?: string | null) => {
  switch (status?.toLowerCase()) {
    case "open":
      return "ok";
    case "on hold":
    case "draft":
      return "warn";
    case "closed":
    case "canceled":
      return "bad";
    default:
      return "mute";
  }
};

const num = (v: unknown) => (v === null || v === undefined || v === "" ? null : Number(v));

/** The invitation status the API reports as free text ("Send Invitation", "Resend Invitation", "Shortlisted" ...). */
const inviteOf = (text: string): InviteStatus => {
  const t = text.toLowerCase();
  if (!t) return "Not Sent";
  if (t.includes("resend")) return "Resent";
  if (t.includes("invitation")) return "Invitation Sent";
  if (t.includes("shortlist")) return "Shortlisted";
  return "Not Sent";
};

/** One row of the GetMatchingCandidates answer, tolerant of the usual spellings of its fields. */
export function toMatchingCandidate(raw: Record<string, unknown>): MatchingCandidate {
  const comm = String(raw.candidateCommStatus ?? raw.CandidateCommStatus ?? "");
  return {
    candidateId: Number(raw.candidateId ?? raw.entityId),
    name: String(raw.name ?? raw.fullName ?? ""),
    email: String(raw.email ?? ""),
    mobileNumber: String(raw.mobileNumber ?? raw.phone ?? ""),
    experience: num(raw.experience),
    primarySkill: String(raw.skillset ?? raw.primarySkill ?? ""),
    inviteStatus: inviteOf(comm),
    interviewStatus: String(raw.status ?? raw.interviewStatus ?? ""),
    hasInterview: Number(raw.currentInterviewId) > 0,
    commStatusId: Number(raw.candidateCommStatusId ?? raw.CandidateCommStatusId ?? 0) || 0,
  };
}

/** Reads the rows and the total out of whichever wrapper the API used: { result: { items | data, totalCount } } or a bare list. */
export function readMatchingPage(res: unknown): { items: MatchingCandidate[]; total: number } {
  const outer = res as { result?: unknown; data?: unknown } | unknown[] | null;
  const inner = (Array.isArray(outer) ? outer : outer?.result ?? outer) as Record<string, unknown> | unknown[] | null;
  const rows = (Array.isArray(inner) ? inner : (inner?.items ?? inner?.data ?? [])) as Record<string, unknown>[];
  const total = Array.isArray(inner) ? rows.length : Number(inner?.totalCount ?? inner?.totalRecords ?? rows.length);
  return { items: rows.map(toMatchingCandidate), total };
}
