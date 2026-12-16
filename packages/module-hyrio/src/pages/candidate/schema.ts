import { z } from "zod";

// Rules of the candidate profile form. They give instant feedback; the server is the gate.
// Dates are yyyy-MM-dd text (never Date objects) so they never shift with the time zone.

const required = (message: string) => z.string().trim().min(1, message);
const picked = (message: string) => z.string().nullable().refine((v) => Boolean(v), message);
const filled = (value: unknown) => (typeof value === "string" ? value.trim() !== "" : value !== null && value !== undefined);

const educationSchema = (thisYear: number) =>
  z.object({
    entityId: z.number().optional(),
    educationLevel: picked("Education level: choose one."),
    degreeId: picked("Qualification: choose one."),
    specialization: z.string().trim().max(100, "Specialization: at most 100 characters."),
    nameOfInstitute: required("Name of college or university: enter it."),
    yearOfPassing: z
      .number()
      .nullable()
      .refine((v): boolean => v !== null, "Year of passing: enter it.")
      .refine((v) => v === null || (v >= 1950 && v <= thisYear), `Year of passing: between 1950 and ${thisYear}.`),
    grade: z.string().trim().refine((v) => v === "" || /^(100(\.0{1,2})?|\d{1,2}(\.\d{1,2})?)$/.test(v), "Percentage: 0 to 100 with up to 2 decimals."),
  });

const workRowSchema = z.object({
  entityId: z.number().optional(),
  companyName: z.string(),
  designation: z.string(),
  startDate: z.string().nullable(),
  endDate: z.string().nullable(),
  yearOfExperience: z.number().nullable(),
  summary: z.string(),
});

const nonNegative = (label: string) => z.number().nullable().refine((v) => v === null || v >= 0, `${label}: cannot be negative.`);

/** Current employment is required once the candidate has started describing any experience. */
const experienceSchema = z
  .object({
    currentCompany: z.string(),
    currentDesignation: z.string(),
    totalExperience: z.number().nullable(),
    noticePeriod: nonNegative("Notice period"),
    currentSalary: nonNegative("Current salary"),
    expectedSalary: nonNegative("Expected salary"),
    availability: nonNegative("Availability"),
    summary: z.string().max(2000, "Summary: at most 2000 characters."),
    workExperiences: z.array(workRowSchema),
  })
  .superRefine((e, ctx) => {
    const rowFilled = (r: z.infer<typeof workRowSchema>) => filled(r.companyName) || filled(r.designation) || filled(r.startDate) || filled(r.endDate) || filled(r.summary);
    const started =
      filled(e.currentCompany) || filled(e.currentDesignation) || filled(e.noticePeriod) || filled(e.currentSalary) || filled(e.expectedSalary) || filled(e.availability) || filled(e.summary) || e.workExperiences.some(rowFilled);
    const need = (path: (string | number)[], ok: boolean, message: string) => {
      if (!ok) ctx.addIssue({ code: "custom", path, message });
    };
    if (started) {
      need(["currentCompany"], filled(e.currentCompany), "Current company: enter it.");
      need(["currentDesignation"], filled(e.currentDesignation), "Current designation: enter it.");
      need(["noticePeriod"], e.noticePeriod !== null, "Notice period: enter the days.");
      need(["currentSalary"], e.currentSalary !== null && e.currentSalary > 0, "Current salary: enter an amount above 0.");
      need(["expectedSalary"], e.expectedSalary !== null && e.expectedSalary > 0, "Expected salary: enter an amount above 0.");
      need(["availability"], e.availability !== null, "Availability: enter the days.");
      need(["summary"], filled(e.summary), "Summary: write a short brief.");
    }
    const latestStart = e.workExperiences.reduce((latest, r) => (r.startDate && r.startDate > latest ? r.startDate : latest), "");
    e.workExperiences.forEach((row, i) => {
      if (!rowFilled(row)) return;
      need(["workExperiences", i, "companyName"], filled(row.companyName), "Organization: enter the name.");
      need(["workExperiences", i, "designation"], filled(row.designation), "Designation: enter it.");
      need(["workExperiences", i, "startDate"], filled(row.startDate), "Start date: choose a date.");
      // Only the current job (the latest start) may stay open-ended.
      need(["workExperiences", i, "endDate"], filled(row.endDate) || row.startDate === latestStart, "End date: choose a date.");
      if (row.startDate && row.endDate) need(["workExperiences", i, "endDate"], row.endDate >= row.startDate, "End date: cannot be before the start date.");
    });
  });

const certificationSchema = z
  .object({
    entityId: z.number().optional(),
    nameOfCertification: z.string(),
    nameOfInstitute: z.string(),
    examDate: z.string().nullable(),
    issueDate: z.string().nullable(),
    expirationDate: z.string().nullable(),
  })
  .superRefine((c, ctx) => {
    const any = filled(c.nameOfCertification) || filled(c.nameOfInstitute) || filled(c.examDate) || filled(c.issueDate) || filled(c.expirationDate);
    if (any && !filled(c.nameOfCertification)) ctx.addIssue({ code: "custom", path: ["nameOfCertification"], message: "Certification: enter the name." });
    if (c.issueDate && c.expirationDate && c.expirationDate < c.issueDate) ctx.addIssue({ code: "custom", path: ["expirationDate"], message: "Expiration date: cannot be before the issue date." });
  });

/** A primary skill needs its skill and years of use; a secondary or tertiary one only needs its skill once anything is filled. */
const skillSchema = (primary: boolean) =>
  z
    .object({
      entityId: z.number().optional(),
      certificateId: z.number().optional(),
      skillId: z.string().nullable(),
      proficiencyLevelId: z.string().nullable(),
      relevantExperience: z.number().nullable(),
      certificateName: z.string(),
    })
    .superRefine((s, ctx) => {
      const any = filled(s.skillId) || filled(s.proficiencyLevelId) || filled(s.relevantExperience) || filled(s.certificateName);
      const need = (path: string, ok: boolean, message: string) => {
        if (!ok) ctx.addIssue({ code: "custom", path: [path], message });
      };
      if (primary || any) need("skillId", filled(s.skillId), "Skill: choose one.");
      if (primary) {
        need("relevantExperience", s.relevantExperience !== null, "Relevant experience: enter the years.");
      }
      if (s.relevantExperience !== null && s.relevantExperience < 0) ctx.addIssue({ code: "custom", path: ["relevantExperience"], message: "Relevant experience: cannot be negative." });
    });

/** `today` is yyyy-MM-dd from `useUiTime().today()`. */
export function makeProfileSchema(today: string) {
  const notFuture = (label: string) => z.string().nullable().refine((v) => !v || v <= today, `${label}: cannot be in the future.`);
  return z.object({
    candidateName: required("Name: enter the candidate's full name.").max(150, "Name: at most 150 characters."),
    candidateEmail: required("Email: enter an email address.").refine((v) => v === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "Email: enter a valid address."),
    candidateMobileNumber: required("Mobile number: enter it.").refine((v) => v === "" || /^\d{10}$/.test(v), "Mobile number: exactly 10 digits."),
    candidateAlternateMobile: z.string().trim().refine((v) => v === "" || /^\d{10}$/.test(v), "Emergency number: exactly 10 digits."),
    dateOfBirth: notFuture("Date of birth"),
    gender: z.string().nullable(),
    languageSkills: z.string().trim().max(200, "Languages: at most 200 characters."),
    locationId: picked("Current location: choose one."),
    preferredLocationId: picked("Preferred location: choose one."),
    profileReceivedDate: notFuture("Profile received date"),
    candidateSourceId: z.string().nullable(),
    candidateResume: z.custom<File | null>((v) => v === null || v instanceof File).refine((v): boolean => v !== null, "CV: upload the candidate's CV."),
    educations: z.array(educationSchema(Number(today.slice(0, 4)))).min(1, "Add at least one education."),
    experience: experienceSchema,
    certifications: z.array(certificationSchema),
    primarySkills: z.array(skillSchema(true)).min(1, "Add at least one primary skill."),
    secondarySkills: z.array(skillSchema(false)),
    tertiarySkills: z.array(skillSchema(false)),
  });
}

export type ProfileForm = z.infer<ReturnType<typeof makeProfileSchema>>;

/** The form fields of each step, for validating one step at a time. */
export const stepFields: Record<number, readonly (keyof ProfileForm)[]> = {
  0: ["candidateName", "candidateEmail", "candidateMobileNumber", "candidateAlternateMobile", "dateOfBirth", "gender", "languageSkills", "locationId", "preferredLocationId", "profileReceivedDate", "candidateSourceId", "candidateResume"],
  1: ["educations"],
  2: ["experience"],
  3: ["certifications"],
  4: ["primarySkills", "secondarySkills", "tertiarySkills"],
};
