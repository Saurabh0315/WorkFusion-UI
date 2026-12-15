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
