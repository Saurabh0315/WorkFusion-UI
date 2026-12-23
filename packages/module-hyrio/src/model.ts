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

export type JobPostingStatus = "Draft" | "Published" | "Closed";
export const jobPostingStatus: Record<JobPostingStatus, { label: string; tone: "ok" | "warn" | "mute" }> = {
  Draft: { label: "Draft", tone: "warn" },
  Published: { label: "Published", tone: "ok" },
  Closed: { label: "Closed", tone: "mute" },
};

export interface JobPostingListItem {
  entityId?: number;
  /** The post's GUID (the API's JobId). */
  jobId?: string;
    jobCode?: string | null;
    jobTitle: string;
    clientName: string;
    projectName?: string;
    departmentId?: number;
    departmentName?: string | null;
    numberOfPositions?:  number | null;
    jobType?: string | null;
    jobTypeId?: number;
    workLocation?: string | null;
    locationId?: number;
    workMode?: string | null;
    workModeId?: number;
    requiredExperience?: number;
    requiredQualification?: string;
    primarySkillIds?: number[];
secondarySkillIds?: number[];
primarySkillName?: string;   // comma-joined, used by the list grid
secondarySkillName?: string;
    jobDescription?: string;
    noticePeriod?: number;
    hiringPriorityId?: number;     
    jobPostWfStatusTypeId?: number;
    jobPostWfStatusType?: string;
    targetJoiningDate?: any;
    recruiter?: number;
    hiringManager?: number;
    createdByName?: string;
    createdOn?: any;
    modifiedByName?: string;
    modifiedOn?: any;
    postedAgo?: string;
    /** "3 days ago": how long the post has been open (the API's Age). */
    age?: string | null;
    isPublic?: boolean;
    // Returned with the list (not for employees); drives the expandable sub row
    pipelineSummary?: IJobPipelineSummary | null;
}


// Interview pipeline counts for one job post
export interface IJobPipelineSummary {
    shortlisted: number;
    selected: number;
    rejected: number;
    onHold: number;
    inProgress: number;
}


export type InterviewStatus = "Scheduled" | "Completed" | "Cancelled";
export const interviewStatus: Record<InterviewStatus, { label: string; tone: "info" | "ok" | "mute" }> = {
  Scheduled: { label: "Scheduled", tone: "info" },
  Completed: { label: "Completed", tone: "ok" },
  Cancelled: { label: "Cancelled", tone: "mute" },
};

export interface InterviewListItem {
  id: string;
  candidate: string;
  role: string;
  interviewer: string;
  round: string;
  mode: "Video" | "On-site" | "Phone";
  scheduledAt: string; // UTC ISO instant
  status: InterviewStatus;
}
