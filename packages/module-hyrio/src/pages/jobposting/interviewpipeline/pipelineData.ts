/** Static data for the interview pipeline screen, until the pipeline API is connected. */

export type PipelineStatus = "In Progress" | "On Hold" | "Selected" | "Rejected";
export type PipelineFilter = "all" | PipelineStatus;

export interface PipelineCandidate {
  id: number;
  candidateName: string;
  candidateEmail: string;
  mobileNumber: string;
  /** The candidate's status for the job (Shortlisted, Invitation Sent, Interview Scheduled ...). */
  jobStatus: string;
  interviewRound: string | null;
  /** ISO date (yyyy-mm-dd). */
  interviewDate: string | null;
  interviewTime: string | null;
  interviewStatus: PipelineStatus;
  remarks: string | null;
}

export interface PipelineJob {
  jobCode: string;
  jobTitle: string;
  projectName: string;
  clientName: string;
  status: string;
}

export const pipelineJob: PipelineJob = {
  jobCode: "DAD3234",
  jobTitle: "Data Analyst",
  projectName: "Data structuring",
  clientName: "PWC",
  status: "Open",
};

export const pipelineCandidates: PipelineCandidate[] = [
  { id: 1, candidateName: "Ananya Rao", candidateEmail: "ananya.rao@example.com", mobileNumber: "9876543210", jobStatus: "Interview Scheduled", interviewRound: "Technical Round 1", interviewDate: "2026-12-26", interviewTime: "10:00 AM - 11:00 AM", interviewStatus: "In Progress", remarks: "Strong SQL and Python basics." },
  { id: 2, candidateName: "Rahul Verma", candidateEmail: "rahul.verma@example.com", mobileNumber: "9123456780", jobStatus: "Interview Completed", interviewRound: "HR Round", interviewDate: "2026-12-20", interviewTime: "02:00 PM - 03:00 PM", interviewStatus: "Selected", remarks: "Good communication; offer can be released." },
  { id: 3, candidateName: "Priya Nair", candidateEmail: "priya.nair@example.com", mobileNumber: "9988776655", jobStatus: "Interview Completed", interviewRound: "Technical Round 2", interviewDate: "2026-12-18", interviewTime: "11:30 AM - 12:30 PM", interviewStatus: "Rejected", remarks: "Needs more depth in data modelling." },
  { id: 4, candidateName: "Karthik Reddy", candidateEmail: "karthik.reddy@example.com", mobileNumber: "9090909090", jobStatus: "Interview On Hold", interviewRound: "Technical Round 1", interviewDate: "2026-12-22", interviewTime: "04:00 PM - 05:00 PM", interviewStatus: "On Hold", remarks: "Waiting for the client's confirmation." },
  { id: 5, candidateName: "Sneha Kulkarni", candidateEmail: "sneha.kulkarni@example.com", mobileNumber: "8899001122", jobStatus: "Shortlisted", interviewRound: null, interviewDate: null, interviewTime: null, interviewStatus: "In Progress", remarks: null },
  { id: 6, candidateName: "Vikram Singh", candidateEmail: "vikram.singh@example.com", mobileNumber: "7766554433", jobStatus: "Interview Scheduled", interviewRound: "Managerial Round", interviewDate: "2026-12-27", interviewTime: "09:30 AM - 10:30 AM", interviewStatus: "In Progress", remarks: "Reschedule requested once." },
];

export const pipelineTabs: { key: PipelineFilter; label: string; tone: "info" | "accent" | "warn" | "ok" | "bad" }[] = [
  { key: "all", label: "Shortlisted", tone: "info" },
  { key: "In Progress", label: "In progress", tone: "accent" },
  { key: "On Hold", label: "On hold", tone: "warn" },
  { key: "Selected", label: "Selected", tone: "ok" },
  { key: "Rejected", label: "Rejected", tone: "bad" },
];

export const interviewTone: Record<PipelineStatus, "accent" | "warn" | "ok" | "bad"> = {
  "In Progress": "accent",
  "On Hold": "warn",
  Selected: "ok",
  Rejected: "bad",
};

/** yyyy-mm-dd to dd-mm-yyyy, without going through a time zone. */
export function formatDate(value: string | null): string {
  if (!value) return "—";
  const [y, m, d] = value.split("-");
  return y && m && d ? `${d}-${m}-${y}` : value;
}
