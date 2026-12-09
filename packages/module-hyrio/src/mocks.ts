import { ApiError, paginate, type MockRoute } from "@techraq-platform/platform";
import type { CandidateListItem, CandidateRow, InterviewListItem, JobPostingListItem, RequisitionDetail, RequisitionListItem } from "./model";

const employees: { id: string; employeeCode: string; fullName: string; email: string; department: string | null; designation: string | null; location: string | null; joinedOn: string; isActive: boolean }[] = [
  { id: "e1", employeeCode: "EMP-001", fullName: "Asha Rao", email: "asha.rao@example.com", department: "Delivery", designation: "Project Manager", location: "Hyderabad", joinedOn: "2021-04-12", isActive: true },
  { id: "e2", employeeCode: "EMP-002", fullName: "Vikram Shah", email: "vikram.shah@example.com", department: "Engineering", designation: "Tech Lead", location: "Bengaluru", joinedOn: "2020-08-03", isActive: true },
  { id: "e3", employeeCode: "EMP-003", fullName: "Neha Iyer", email: "neha.iyer@example.com", department: "Engineering", designation: "Senior Developer", location: "Chennai", joinedOn: "2022-01-17", isActive: true },
  { id: "e4", employeeCode: "EMP-004", fullName: "Rahul Verma", email: "rahul.verma@example.com", department: "QA", designation: "QA Engineer", location: "Pune", joinedOn: "2023-06-05", isActive: true },
  { id: "e5", employeeCode: "EMP-005", fullName: "Meera Nair", email: "meera.nair@example.com", department: "Finance", designation: "Analyst", location: "Hyderabad", joinedOn: "2019-11-25", isActive: false },
];

const requisitions: RequisitionListItem[] = [
  { id: "r1", code: "REQ-101", title: "Senior React Developer", department: "Engineering", hiringManager: "Vikram Shah", openings: 2, status: "Open", openedOn: "2026-10-05", candidateCount: 4, interviewCount: 2 },
  { id: "r2", code: "REQ-102", title: "QA Automation Engineer", department: "QA", hiringManager: "Rahul Verma", openings: 1, status: "Open", openedOn: "2026-10-20", candidateCount: 3, interviewCount: 1 },
  { id: "r3", code: "REQ-103", title: "Finance Analyst", department: "Finance", hiringManager: "Meera Nair", openings: 1, status: "OnHold", openedOn: "2026-09-12", candidateCount: 2, interviewCount: 0 },
  { id: "r4", code: "REQ-104", title: "DevOps Engineer", department: "Engineering", hiringManager: "Vikram Shah", openings: 1, status: "Closed", openedOn: "2026-07-01", candidateCount: 5, interviewCount: 5 },
];

const candidates: CandidateListItem[] = [
  { id: "c1", fullName: "Ishaan Gupta", email: "ishaan.gupta@example.com", phone: "+91 90000 00001", stage: "Interview", employeeId: null },
  { id: "c2", fullName: "Sana Khan", email: "sana.khan@example.com", phone: "+91 90000 00002", stage: "Offer", employeeId: null },
  { id: "c3", fullName: "Dev Patel", email: "dev.patel@example.com", phone: null, stage: "Screening", employeeId: null },
  { id: "c4", fullName: "Lakshmi Reddy", email: "lakshmi.reddy@example.com", phone: "+91 90000 00004", stage: "Rejected", employeeId: null },
];

const candidateRows: CandidateRow[] = [
  { ...candidates[0]!, role: "Senior React Developer", appliedOn: "2026-10-12" },
  { ...candidates[1]!, role: "Senior React Developer", appliedOn: "2026-10-08" },
  { ...candidates[2]!, role: "QA Automation Engineer", appliedOn: "2026-10-27" },
  { ...candidates[3]!, role: "Finance Analyst", appliedOn: "2026-09-20" },
  { id: "c5", fullName: "Rohan Mehta", email: "rohan.mehta@example.com", phone: "+91 90000 00005", stage: "Applied", employeeId: null, role: "DevOps Engineer", appliedOn: "2026-11-02" },
];

const jobPostings: JobPostingListItem[] = [
  { id: "j1", code: "JOB-201", title: "Senior React Developer", department: "Engineering", location: "Hyderabad", employmentType: "Full time", status: "Published", postedOn: "2026-10-06", applicants: 24 },
  { id: "j2", code: "JOB-202", title: "QA Automation Engineer", department: "QA", location: "Pune", employmentType: "Full time", status: "Published", postedOn: "2026-10-21", applicants: 11 },
  { id: "j3", code: "JOB-203", title: "Finance Analyst", department: "Finance", location: "Hyderabad", employmentType: "Contract", status: "Draft", postedOn: "2026-11-01", applicants: 0 },
  { id: "j4", code: "JOB-204", title: "DevOps Engineer", department: "Engineering", location: "Remote", employmentType: "Full time", status: "Closed", postedOn: "2026-07-02", applicants: 37 },
];

const interviews: InterviewListItem[] = [
  { id: "i1", candidate: "Ishaan Gupta", role: "Senior React Developer", interviewer: "Vikram Shah", round: "Technical", mode: "Video", scheduledAt: "2026-12-10T05:30:00Z", status: "Scheduled" },
  { id: "i2", candidate: "Sana Khan", role: "Senior React Developer", interviewer: "Asha Rao", round: "HR", mode: "On-site", scheduledAt: "2026-12-04T09:00:00Z", status: "Completed" },
  { id: "i3", candidate: "Dev Patel", role: "QA Automation Engineer", interviewer: "Rahul Verma", round: "Screening", mode: "Phone", scheduledAt: "2026-12-11T11:00:00Z", status: "Scheduled" },
  { id: "i4", candidate: "Lakshmi Reddy", role: "Finance Analyst", interviewer: "Meera Nair", round: "Technical", mode: "Video", scheduledAt: "2026-11-20T07:00:00Z", status: "Cancelled" },
];

/** Static API for the hyrio module (used while VITE_USE_MOCK is not "false"). */
export const hyrioMocks: readonly MockRoute[] = [
  { method: "GET", path: "/hyrio/candidates", handler: ({ query }) => paginate(query.get("stage") ? candidateRows.filter((c) => c.stage === query.get("stage")) : candidateRows, query) },
  { method: "GET", path: "/hyrio/job-postings", handler: ({ query }) => paginate(query.get("status") ? jobPostings.filter((j) => j.status === query.get("status")) : jobPostings, query) },
  { method: "GET", path: "/hyrio/interviews", handler: ({ query }) => paginate(query.get("status") ? interviews.filter((i) => i.status === query.get("status")) : interviews, query) },
  { method: "GET", path: "/hyrio/employees", handler: ({ query }) => paginate(employees, query) },
  {
    method: "GET",
    path: "/hyrio/requisitions",
    handler: ({ query }) => {
      const status = query.get("status");
      return paginate(status ? requisitions.filter((r) => r.status === status) : requisitions, query);
    },
  },
  {
    method: "GET",
    path: "/hyrio/requisitions/:id",
    handler: ({ params }): RequisitionDetail => {
      const { candidateCount: _c, interviewCount: _i, ...requisition } = requisitions.find((r) => r.id === params.id) ?? requisitions[0]!;
      return { ...requisition, candidates };
    },
  },
  {
    method: "POST",
    path: "/hyrio/candidates/:id/hire",
    handler: ({ params }) => {
      const candidate = candidates.find((c) => c.id === params.id);
      if (!candidate) throw new ApiError(404, { title: "Not found", detail: "Candidate not found." }, "Not found");
      const employeeId = `e-${candidate.id}`;
      candidate.stage = "Hired";
      candidate.employeeId = employeeId;
      employees.push({
        id: employeeId,
        employeeCode: `EMP-${100 + employees.length}`,
        fullName: candidate.fullName,
        email: candidate.email,
        department: "Engineering",
        designation: "New hire",
        location: null,
        joinedOn: new Date().toISOString().slice(0, 10),
        isActive: true,
      });
      return { employeeId };
    },
  },
];
