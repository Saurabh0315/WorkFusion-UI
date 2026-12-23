import { apiDelete, apiGet, apiPost, apiPut, type PagedResult } from "../apiconfig";

/**
 * The body of POST /hyrio/Candidates/GetAllCandidates (CandidateListSearchDTO in the API).
 * Leave a filter out (or null / "" / []) for "any": the API treats 0 as a real value.
 */
export interface CandidateSearchRequest {
  pageNumber: number;
  pageSize: number;
  globalsearchtext?: string | null;
  skillIds?: number[] | null;
  jobId?: number | null;
  experienceFrom?: number | null;
  experienceTo?: number | null;
  qualification?: string | null;
  location?: string | null;
  noticePeriod?: number | null;
  currentCompany?: string | null;
  candidateSourceIds?: number[] | null;
  availability?: number | null;
  isExport?: boolean;
}

/** Drops the filters that are not set, so the API reads them as "any". */
const setFiltersOnly = (request: CandidateSearchRequest) =>
  Object.fromEntries(Object.entries(request).filter(([, v]) => v !== undefined && v !== null && v !== "" && !(Array.isArray(v) && v.length === 0)));

/**
 * POST /hyrio/Candidates/GetAllCandidates: one page of candidates matching the filters. The API wraps it as
 * { statusCode, result: { items, totalCount, pageNumber, pageSize } }; this returns it as a PagedResult.
 */
export async function getCandidateslist<T = unknown>(request: CandidateSearchRequest): Promise<PagedResult<T>> {
  const res:any = await apiPost<{ result?: { items?: T[]; totalCount?: number; pageNumber?: number; pageSize?: number } | null }>("/hyrio/Candidates/GetAllCandidates", setFiltersOnly(request));
  const page = res?.result;
  return { items: page?.data ?? [], totalCount: page?.totalCount ?? 0, page: page?.pageNumber ?? request.pageNumber, pageSize: page?.pageSize ?? request.pageSize };
}

/** POST /hyrio/Candidates/AddCandidate: adds a candidate (`entityId` 0) or updates one (its `entityId`). */
export function addUpdateCandidate<T = unknown>(body: unknown): Promise<T> {
  return apiPost<T>("/hyrio/Candidates/UpsertCandidate", body);
}

/** GET /hyrio/Candidates/:id: one candidate with its education, experience, certifications and skills. */
export function getCandidateDetailsById<T = unknown>(id: string | number): Promise<T> {
  return apiGet<T>(`/hyrio/Candidates/${id}`);
}

export function deleteCandidate(id: string | number): Promise<void> {
  return apiDelete(`/hyrio/Candidates/${id}`);
}


export function getMatchingCandidates<T = unknown>(body: unknown): Promise<T[]> {
  return apiPost<T[]>(`/hyrio/Candidates/GetMatchingCandidates`, body);
}

export function sendJobNotificationToCandidate<T = unknown>(body: unknown): Promise<T> {
  return apiPost<T>(`/hyrio/CandidateRecruitment/SendJobInvitations`, body);
}

export function changeCandidateStatusShortlisted<T = unknown>(body: unknown): Promise<T> {
  return apiPost<T>(`/hyrio/CandidateRecruitment/ShortlistCandidates`, body);
}

/**
 * GET /common/getalldropdowns (CommonDropdownController): the choices of one master list. `type` names the list
 * ("Gender", "Location" ...) and `parentId` narrows it to the children of one parent (the qualifications of an
 * education level). 0 means all, so parentId is left out: the API would otherwise filter on ParentId == 0.
 */
export function getCommonData<T = unknown>(type: string, parentId = 0): Promise<T> {
  const parent = parentId ? `&parentId=${parentId}` : "";
  return apiGet<T>(`/common/getalldropdowns?type=${encodeURIComponent(type)}${parent}`);
}

/** The body of POST /hyrio/JobPosting/GetJobPostingsList (SearchJobPostDto in the API). null = no filter. */
export interface SearchJobPostingDto {
  searchField: string;
  jobTitle: string;
  jobId: string;
  jobCode: string;
  clientName: string;
  /** The status id (JobPostWfStatusTypeId), not its name. */
  status: number | null;
  jobTypeId: number | null;
  workLocationId: number | null;
  workModeId: number | null;
  departmentId: number | null;
  experienceFrom: number | null;
  experienceTo: number | null;
  primarySkillIds: number[];
  createdOn: string | null; // yyyy-MM-dd
  modifiedOn: string | null; // yyyy-MM-dd
  pageNumber: number;
  pageSize: number;
}

export const emptyJobPostingSearch: SearchJobPostingDto = {
  searchField: "",
  jobTitle: "",
  jobId: "",
  jobCode: "",
  clientName: "",
  status: null,
  jobTypeId: null,
  workLocationId: null,
  workModeId: null,
  departmentId: null,
  experienceFrom: null,
  experienceTo: null,
  primarySkillIds: [],
  createdOn: null,
  modifiedOn: null,
  pageNumber: 1,
  pageSize: 10,
};

/**
 * POST /hyrio/JobPosting/GetJobPostingsList. The API wraps the rows in a CommandResult
 * ({ isSuccess, message, result }); this returns `result`, every match (the API does not page yet).
 * Say the row type: getJobPostingsList<JobPostingListItem>(search).
 */
export async function getJobPostingsList<T = unknown>(search: SearchJobPostingDto): Promise<T[]> {
  const response = await apiPost<{ result: T[] | null }>("/hyrio/JobPosting/GetJobPostingsList", search);
  return response.result ?? [];
}

// ---- Job posting: one record, its lookups and its actions. The paths are the old Hyrio ones moved under /hyrio/JobPosting; confirm them with the API. ----



export function getJobPostingById<T = unknown>(id: string | number): Promise<T> {
  return apiGet<T>(`/hyrio/JobPosting/${id}`);
}
export function addJobPosting<T = unknown>(body: unknown): Promise<T> {
  return apiPost<T>("/hyrio/JobPosting/UpsertJobPost", body);
}
export function updateJobPosting<T = unknown>(id: string | number, body: unknown): Promise<T> {
  return apiPut<T>(`/hyrio/JobPosting/${id}`, body);
}
export function getActiveUsers<T = unknown>(): Promise<T[]> {
  return apiGet<T[]>("/hyrio/Employees/GetActiveEmployees");
}

export function deleteJobPosting(id: string | number): Promise<void> {
  return apiDelete(`/hyrio/JobPosting/${id}`);
}
export function markJobPostingOpen<T = unknown>(id: string | number): Promise<T> {
  return apiPost<T>("/hyrio/JobPosting/MarkAsOpen", { entityId: Number(id) });
}

/** The lookups of the job posting list and form, each a GET that returns `{ result: [{ value, label }] }`. */
export const jobPostingLookups = {
  department: "/hyrio/departments/GetAllDepartments",
  location: "/hyrio/locations/GetLocationsDropDown",
  status: "/hyrio/JobPosting/GetJobPostWfStatusTypeOptions",
  jobType: "/hyrio/GlobalMaster/GetJobTypeOptions",
  workMode: "/hyrio/GlobalMaster/GetWorkModeOptions",
  primarySkill: "/hyrio/demandrequest/getprimaryskills",
  secondarySkill: "/hyrio/demandrequest/getotherskills",
  priority: "/hyrio/GlobalMaster/GetHiringPriority",
  recruiter: "/hyrio/users/GetRecruitersforDropdown",
  hiringManager: "/hyrio/users/GetHiringManagersforDropdown",
} as const;
export type JobPostingLookup = keyof typeof jobPostingLookups;

export function getJobPostingLookup<T = unknown>(lookup: JobPostingLookup): Promise<T> {
  return apiGet<T>(jobPostingLookups[lookup]);
}


