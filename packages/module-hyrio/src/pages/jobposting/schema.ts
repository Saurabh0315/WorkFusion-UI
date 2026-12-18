import { z } from "zod";

// Rules of the job posting form. Select values are the ids as text; dates are yyyy-MM-dd text.

const text = (label: string, min = 2, max = 100) => z.string().trim().min(1, `${label}: enter it.`).min(min, `${label}: too short.`).max(max, `${label}: at most ${max} characters.`);
const picked = (label: string) => z.string().nullable().refine((v) => Boolean(v), `${label}: choose one.`);
const whole = (label: string, min: number) =>
  z
    .number()
    .nullable()
    .refine((v): boolean => v !== null, `${label}: enter it.`)
    .refine((v) => v === null || (Number.isInteger(v) && v >= min), `${label}: a whole number, at least ${min}.`);

export const jobPostingSchema = z.object({
  jobTitle: text("Job title"),
  clientName: text("Client name"),
  projectName: text("Project name"),
  departmentId: picked("Department"),
  numberOfPositions: whole("Number of positions", 1),
  jobType: picked("Job type"),
  workLocation: picked("Work location"),
  workMode: picked("Work mode"),
  requiredExperience: z.number().nullable().refine((v): boolean => v !== null, "Required experience: enter it.").refine((v) => v === null || v >= 0, "Required experience: cannot be negative."),
  requiredQualification: text("Required qualification"),
  primarySkillIds: z.array(z.string()).min(1, "Choose at least one primary skill."),
  secondarySkillIds: z.array(z.string()),
  jobDescription: z.string().trim().min(10, "Job description: at least 10 characters."),
  rolesAndResponsibilities: z.string().trim(),
  projectRequirements: z.string().trim(),
  noticePeriod: whole("Notice period", 0),
  hiringPriorityId: picked("Hiring priority"),
  jobPostWfStatusTypeId: picked("Status"),
  targetJoiningDate: z.string().nullable().refine((v) => Boolean(v), "Target joining date: choose it."),
  recruiter: picked("Recruiter"),
  hiringManager: picked("Hiring manager"),
  isPublic: z.boolean(),
});

export type JobPostingForm = z.infer<typeof jobPostingSchema>;

export const DRAFT_STATUS_ID = 1;
export const OPEN_STATUS_ID = 2;
export const ON_HOLD_STATUS_ID = 3;

export const emptyJobPosting: JobPostingForm = {
  jobTitle: "",
  clientName: "",
  projectName: "",
  departmentId: null,
  numberOfPositions: null,
  jobType: null,
  workLocation: null,
  workMode: null,
  requiredExperience: null,
  requiredQualification: "",
  primarySkillIds: [],
  secondarySkillIds: [],
  jobDescription: "",
  rolesAndResponsibilities: "",
  projectRequirements: "",
  noticePeriod: null,
  hiringPriorityId: null,
  jobPostWfStatusTypeId: String(DRAFT_STATUS_ID),
  targetJoiningDate: null,
  recruiter: null,
  hiringManager: null,
  isPublic: false,
};

const num = (v: string | null) => (v === null || v === "" ? null : Number(v));

/** The body of POST / PUT a job posting (the shape of the old Hyrio form, ids as numbers). */
export function toPayload(form: JobPostingForm, entityId: number, jobCode: string | null) {
  return {
    entityId,
    jobCode,
    jobTitle: form.jobTitle.trim(),
    clientName: form.clientName.trim(),
    projectName: form.projectName.trim(),
    departmentId: num(form.departmentId),
    numberOfPositions: form.numberOfPositions,
    jobType: num(form.jobType),
    workLocation: form.workLocation,
    locationId: num(form.workLocation),
    workMode: num(form.workMode),
    requiredExperience: form.requiredExperience,
    requiredQualification: form.requiredQualification.trim(),
    primarySkillIds: form.primarySkillIds.map(Number),
    secondarySkillIds: form.secondarySkillIds.map(Number),
    jobDescription: form.jobDescription.trim(),
    noticePeriod: form.noticePeriod,
    hiringPriorityId: num(form.hiringPriorityId),
    jobPostWfStatusTypeId: num(form.jobPostWfStatusTypeId) ?? DRAFT_STATUS_ID,
    targetJoiningDate: form.targetJoiningDate ? `${form.targetJoiningDate}T00:00:00.000Z` : null,
    recruiter: num(form.recruiter),
    hiringManager: num(form.hiringManager),
    isPublic: form.isPublic,
  };
}

/** The body of POST /hyrio/JobPosting/UpsertJobPost: `jobPostingId` 0 adds a job post. */
export function toApiPayload(form: JobPostingForm, jobPostingId = 0) {
  return {
    jobPostingId,
    jobTitle: form.jobTitle.trim(),
    clientName: form.clientName.trim(),
    projectName: form.projectName.trim(),
    departmentId: num(form.departmentId),
    numberOfPositions: form.numberOfPositions,
    jobType: num(form.jobType),
    locationId: num(form.workLocation),
    workMode: num(form.workMode),
    requiredExperience: form.requiredExperience,
    requiredQualification: form.requiredQualification.trim(),
    primarySkillIds: form.primarySkillIds.map(Number),
    secondarySkillIds: form.secondarySkillIds.map(Number),
    jobDescription: form.jobDescription.trim(),
    rolesAndResponsibilities: form.rolesAndResponsibilities.trim(),
    projectRequirements: form.projectRequirements.trim() || " ",
    noticePeriod: form.noticePeriod,
    hiringPriorityId: num(form.hiringPriorityId),
    jobPostWfStatusTypeId: num(form.jobPostWfStatusTypeId) ?? DRAFT_STATUS_ID,
    targetJoiningDate: form.targetJoiningDate ? `${form.targetJoiningDate}T00:00:00.000Z` : null,
    recruiter: num(form.recruiter),
    hiringManager: num(form.hiringManager),
    isPublic: form.isPublic,
  };
}

const id = (v: unknown) => (v === null || v === undefined || v === "" ? null : String(v));
const ids = (v: unknown) => (Array.isArray(v) ? v.map(String) : []);

/** A saved job posting (GET) as form values; a clone starts as a draft with no code. */
export function fromDetails(raw: unknown, clone = false): { form: JobPostingForm; jobCode: string | null } {
  const outer = raw as { result?: unknown } | null;
  const d = (outer && typeof outer === "object" && "result" in outer && outer.result ? outer.result : raw) as Record<string, unknown>;
  const str = (v: unknown) => (typeof v === "string" ? v : "");
  const numOrNull = (v: unknown) => (v === null || v === undefined || v === "" ? null : Number(v));
  return {
    jobCode: clone ? null : ((d.jobCode as string | null | undefined) ?? null),
    form: {
      jobTitle: str(d.jobTitle),
      clientName: str(d.clientName),
      projectName: str(d.projectName),
      departmentId: id(d.departmentId),
      numberOfPositions: numOrNull(d.numberOfPositions),
      jobType: id(d.jobTypeId ?? d.jobType),
      workLocation: id(d.locationId ?? d.workLocation),
      workMode: id(d.workModeId ?? d.workMode),
      requiredExperience: numOrNull(d.requiredExperience),
      requiredQualification: str(d.requiredQualification),
      primarySkillIds: ids(d.primarySkillIds),
      secondarySkillIds: ids(d.secondarySkillIds),
      jobDescription: str(d.jobDescription),
      rolesAndResponsibilities: str(d.rolesAndResponsibilities),
      projectRequirements: str(d.projectRequirements),
      noticePeriod: numOrNull(d.noticePeriod),
      hiringPriorityId: id(d.hiringPriorityId),
      jobPostWfStatusTypeId: clone ? String(DRAFT_STATUS_ID) : id(d.jobPostWfStatusTypeId),
      targetJoiningDate: typeof d.targetJoiningDate === "string" ? d.targetJoiningDate.slice(0, 10) : null,
      recruiter: id(d.recruiter),
      hiringManager: id(d.hiringManager),
      isPublic: Boolean(d.isPublic),
    },
  };
}
