import { ApiError, paginate, type MockRoute } from "@techraq-platform/platform";
import type { CandidateListItem, RequisitionDetail, RequisitionListItem } from "./model";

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

/** Static API for the hyrio module (used while VITE_USE_MOCK is not "false"). */
export const hyrioMocks: readonly MockRoute[] = [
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
