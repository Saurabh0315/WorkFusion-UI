import { apiGet, apiPost, type PagedResult } from "../apiconfig";

const data:any = 
{

  "pageSize": 1,

  "pageNumber": 20,

  "skillIds": [

    0

  ],

  "jobId": 0,

  "globalsearchtext": "",

  "experienceFrom": 0,

  "experienceTo": 0,

  "qualification": "",

  "location": "",

  "noticePeriod": 0,

  "currentCompany": "",

  "candidateSourceIds": [

    0

  ],

  "availability": 0,

  "isExport": true

}
 
/** GET /hyrio/Candidates/GetAllCandidates: all candidates (one page). Say the row type: getCandidateslist<CandidateListItem>(). */
export function getCandidateslist<T = unknown>(): Promise<PagedResult<T>> {
  return apiPost<PagedResult<T>>("/hyrio/Candidates/GetAllCandidates", data);
}

/** POST /hyrio/Candidates/AddCandidate: adds a candidate (`entityId` 0) or updates one (its `entityId`). */
export function addUpdateCandidate<T = unknown>(body: unknown): Promise<T> {
  return apiPost<T>("/hyrio/Candidates/UpsertCandidate", body);
}

/** GET /hyrio/Candidates/:id: one candidate with its education, experience, certifications and skills. */
export function getCandidateDetailsById<T = unknown>(id: string | number): Promise<T> {
  return apiGet<T>(`/hyrio/Candidates/${id}`);
}

/**
 * GET /common/dropdowns: the choices of one master list. `type` names the list ("Gender", "Location" ...) and
 * `parentId` narrows it to the children of one parent (the qualifications of an education level); 0 means all.
 */
export function getCommonData<T = unknown>(type: string, parentId = 0): Promise<T> {
  return apiGet<T>(`/common/dropdowns?type=${encodeURIComponent(type)}&parentId=${parentId}`);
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
  pageSize: 20,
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
