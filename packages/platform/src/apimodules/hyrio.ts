import { apiPost, type PagedResult } from "../apiconfig";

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
