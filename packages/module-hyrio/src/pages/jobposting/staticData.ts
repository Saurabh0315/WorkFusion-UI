import type { JobPostingLookup, SearchJobPostingDto } from "@techraq-platform/platform";
import type { JobPostingListItem } from "../../model";
import type { Option } from "../candidate/options";
import { toPayload, type JobPostingForm } from "./schema";

/**
 * Static data for the job posting screens, used until the API is ready. Set to false to call the real endpoints
 * (the lookups, the list, one job post, save and delete in apimodules/hyrio.ts). Changes made on screen live in
 * memory only and are lost on reload.
 */
export const USE_STATIC_JOB_DATA = true;

const opts = (labels: string[], start = 1): Option[] => labels.map((label, i) => ({ value: String(start + i), label }));

export const staticLookups: Record<JobPostingLookup, Option[]> = {
  department: opts(["Engineering", "Quality Assurance", "Design", "Data & Analytics", "Human Resources", "Sales"]),
  location: opts(["Hyderabad", "Bengaluru", "Pune", "Chennai", "Mumbai", "Remote"]),
  status: opts(["Draft", "Open", "On Hold", "Closed"]),
  jobType: opts(["Full Time", "Contract", "Intern"]),
  workMode: opts(["Onsite", "Hybrid", "Remote"]),
  primarySkill: opts(["React Js", "ASP .NET Core", "Java", "AI Prompt Engineer", "Automation testing", "Python", "SQL Server", "Angular"]),
  secondarySkill: opts(["TypeScript", "Azure", "Docker", "Selenium", "Git", "Node Js"]),
  priority: opts(["High", "Medium", "Low"]),
  recruiter: opts(["Anita Rao", "Kiran Kumar", "Sneha Reddy"]),
  hiringManager: opts(["Ravi Verma", "Meera Nair", "Suresh Babu"]),
};

const label = (lookup: JobPostingLookup, value: string | number | null | undefined) => staticLookups[lookup].find((o) => o.value === String(value))?.label ?? null;
const labels = (lookup: JobPostingLookup, values: number[]) => values.map((v) => label(lookup, v)).filter(Boolean).join(", ");

const summary = (shortlisted: number, inProgress: number, onHold: number, selected: number, rejected: number) => ({ shortlisted, inProgress, onHold, selected, rejected });

let nextId = 8;
let jobs: JobPostingListItem[] = [
  { entityId: 1, jobCode: "DAD49YC", jobTitle: "Data analyst", projectName: "Data structring", clientName: "PWC", departmentId: 4, departmentName: "Data & Analytics", numberOfPositions: 5, jobTypeId: 1, jobType: "Full Time", locationId: 1, workLocation: "Hyderabad", workModeId: 2, workMode: "Hybrid", requiredExperience: 4, requiredQualification: "B.Tech", primarySkillIds: [4, 7], secondarySkillIds: [3], primarySkillName: "AI Prompt Engineer, Python", jobDescription: "Analyse data sets and build dashboards.", noticePeriod: 30, hiringPriorityId: 1, jobPostWfStatusTypeId: 1, jobPostWfStatusType: "Draft", targetJoiningDate: "2027-02-01", recruiter: 1, hiringManager: 1, age: "2 days ago", isPublic: false, pipelineSummary: summary(0, 0, 0, 0, 0) },
  { entityId: 2, jobCode: "AII1326", jobTitle: "AI QA Engineer", projectName: "Infra portal", clientName: "TechRAQ Info Solutions", departmentId: 2, departmentName: "Quality Assurance", numberOfPositions: 4, jobTypeId: 1, jobType: "Full Time", locationId: 1, workLocation: "Hyderabad", workModeId: 1, workMode: "Onsite", requiredExperience: 1, requiredQualification: "B.Tech", primarySkillIds: [4, 5], secondarySkillIds: [4], primarySkillName: "AI Prompt Engineer, Automation testing", jobDescription: "Test AI features end to end.", noticePeriod: 30, hiringPriorityId: 2, jobPostWfStatusTypeId: 2, jobPostWfStatusType: "Open", targetJoiningDate: "2027-01-15", recruiter: 2, hiringManager: 2, age: "5 days ago", isPublic: true, pipelineSummary: summary(6, 2, 1, 1, 2) },
  { entityId: 3, jobCode: "REV0FR8", jobTitle: "React Intern", projectName: "Veros", clientName: "Data Ex", departmentId: 1, departmentName: "Engineering", numberOfPositions: 3, jobTypeId: 3, jobType: "Intern", locationId: 2, workLocation: "Bengaluru", workModeId: 3, workMode: "Remote", requiredExperience: 0, requiredQualification: "Any graduate", primarySkillIds: [1], secondarySkillIds: [1], primarySkillName: "React Js", jobDescription: "Build UI screens with React.", noticePeriod: 15, hiringPriorityId: 3, jobPostWfStatusTypeId: 2, jobPostWfStatusType: "Open", targetJoiningDate: "2027-01-10", recruiter: 1, hiringManager: 3, age: "1 week ago", isPublic: true, pipelineSummary: summary(3, 1, 0, 0, 1) },
  { entityId: 4, jobCode: "REV0AWX", jobTitle: "AI Engineer", projectName: "Veros", clientName: "Data Ex", departmentId: 1, departmentName: "Engineering", numberOfPositions: 3, jobTypeId: 1, jobType: "Full Time", locationId: 2, workLocation: "Bengaluru", workModeId: 2, workMode: "Hybrid", requiredExperience: 0, requiredQualification: "M.Tech", primarySkillIds: [4], secondarySkillIds: [2], primarySkillName: "React Js", jobDescription: "Design AI pipelines.", noticePeriod: 45, hiringPriorityId: 1, jobPostWfStatusTypeId: 2, jobPostWfStatusType: "Open", targetJoiningDate: "2027-03-01", recruiter: 3, hiringManager: 1, age: "1 week ago", isPublic: false, pipelineSummary: summary(2, 0, 1, 0, 0) },
  { entityId: 5, jobCode: "UIG2CQ5", jobTitle: "UI/UX Developer", projectName: "Greenfield Project", clientName: "Cyient", departmentId: 3, departmentName: "Design", numberOfPositions: 3, jobTypeId: 1, jobType: "Full Time", locationId: 3, workLocation: "Pune", workModeId: 2, workMode: "Hybrid", requiredExperience: 2, requiredQualification: "B.Des", primarySkillIds: [5], secondarySkillIds: [], primarySkillName: "Automation testing", jobDescription: "Design and build product UIs.", noticePeriod: 30, hiringPriorityId: 2, jobPostWfStatusTypeId: 2, jobPostWfStatusType: "Open", targetJoiningDate: "2027-02-15", recruiter: 2, hiringManager: 2, age: "2 weeks ago", isPublic: true, pipelineSummary: summary(4, 1, 0, 1, 1) },
  { entityId: 6, jobCode: "FUUAG9U", jobTitle: "Full Stack Developer", projectName: "Unique ideas", clientName: "Cyient", departmentId: 1, departmentName: "Engineering", numberOfPositions: 5, jobTypeId: 1, jobType: "Full Time", locationId: 1, workLocation: "Hyderabad", workModeId: 1, workMode: "Onsite", requiredExperience: 5, requiredQualification: "B.Tech", primarySkillIds: [2], secondarySkillIds: [2, 3], primarySkillName: "ASP .NET Core", jobDescription: "Build services and UIs.", noticePeriod: 60, hiringPriorityId: 1, jobPostWfStatusTypeId: 2, jobPostWfStatusType: "Open", targetJoiningDate: "2027-03-15", recruiter: 1, hiringManager: 3, age: "3 weeks ago", isPublic: true, pipelineSummary: summary(5, 2, 0, 1, 0) },
  { entityId: 7, jobCode: "SEE5QTK", jobTitle: "Senior Java Developer", projectName: "Enterprise Banking App", clientName: "ABC Technologies Pvt Ltd", departmentId: 1, departmentName: "Engineering", numberOfPositions: 5, jobTypeId: 1, jobType: "Full Time", locationId: 5, workLocation: "Mumbai", workModeId: 1, workMode: "Onsite", requiredExperience: 5, requiredQualification: "B.Tech", primarySkillIds: [3], secondarySkillIds: [5], primarySkillName: "Java", jobDescription: "Lead the banking back end.", noticePeriod: 60, hiringPriorityId: 1, jobPostWfStatusTypeId: 1, jobPostWfStatusType: "Draft", targetJoiningDate: "2027-04-01", recruiter: 2, hiringManager: 1, age: "1 month ago", isPublic: false, pipelineSummary: summary(0, 0, 0, 0, 0) },
];

const text = (...parts: (string | null | undefined)[]) => parts.join(" ").toLowerCase();

/** The static list, filtered the way the API would. */
export function staticJobPostings(s: SearchJobPostingDto): JobPostingListItem[] {
  const q = s.searchField.trim().toLowerCase();
  return jobs.filter(
    (j) =>
      (!q || text(j.jobTitle, j.jobCode, j.clientName).includes(q)) &&
      (s.status === null || j.jobPostWfStatusTypeId === s.status) &&
      (s.jobTypeId === null || j.jobTypeId === s.jobTypeId) &&
      (s.workLocationId === null || j.locationId === s.workLocationId) &&
      (s.workModeId === null || j.workModeId === s.workModeId) &&
      (s.departmentId === null || j.departmentId === s.departmentId) &&
      (s.experienceFrom === null || (j.requiredExperience ?? 0) >= s.experienceFrom) &&
      (s.experienceTo === null || (j.requiredExperience ?? 0) <= s.experienceTo) &&
      (s.primarySkillIds.length === 0 || s.primarySkillIds.some((id) => j.primarySkillIds?.includes(id))),
  );
}

export const staticJobPostingById = (id: string | number) => jobs.find((j) => String(j.entityId) === String(id)) ?? null;

/** Adds (entityId 0) or replaces a job post in the static list from the form values. */
export function saveStaticJobPosting(form: JobPostingForm, entityId: number, jobCode: string | null) {
  const p = toPayload(form, entityId, jobCode);
  const row: JobPostingListItem = {
    ...p,
    entityId: entityId || nextId,
    jobCode: jobCode ?? `JOB${String(nextId).padStart(4, "0")}`,
    numberOfPositions: p.numberOfPositions,
    departmentName: label("department", p.departmentId),
    jobType: label("jobType", p.jobType),
    jobTypeId: p.jobType ?? undefined,
    workLocation: label("location", p.locationId),
    workModeId: p.workMode ?? undefined,
    workMode: label("workMode", p.workMode),
    primarySkillName: labels("primarySkill", p.primarySkillIds),
    secondarySkillName: labels("secondarySkill", p.secondarySkillIds),
    jobPostWfStatusType: label("status", p.jobPostWfStatusTypeId) ?? undefined,
    age: "just now",
    pipelineSummary: entityId ? (staticJobPostingById(entityId)?.pipelineSummary ?? null) : summary(0, 0, 0, 0, 0),
    requiredExperience: p.requiredExperience ?? undefined,
    noticePeriod: p.noticePeriod ?? undefined,
    departmentId: p.departmentId ?? undefined,
    locationId: p.locationId ?? undefined,
    hiringPriorityId: p.hiringPriorityId ?? undefined,
    recruiter: p.recruiter ?? undefined,
    hiringManager: p.hiringManager ?? undefined,
  };
  if (entityId) jobs = jobs.map((j) => (j.entityId === entityId ? row : j));
  else {
    jobs = [row, ...jobs];
    nextId += 1;
  }
}

export function deleteStaticJobPosting(id: number) {
  jobs = jobs.filter((j) => j.entityId !== id);
}
