import { emptyProfile } from "./model";
import type { Option } from "./options";
import type { ProfileForm } from "./schema";

/** `submitStatusTypeId` of the API. */
export const SubmitStatus = { Draft: 1, Submitted: 2 } as const;
export type SubmitStatusId = (typeof SubmitStatus)[keyof typeof SubmitStatus];

/** Skill category ids: the form keeps the three groups in separate tables. */
const skillGroups = [
  ["primarySkills", 1],
  ["secondarySkills", 2],
  ["tertiarySkills", 3],
] as const;

const toId = (value: string | null) => (value ? Number(value) : 0);
const asIso = (date: string | null) => (date ? `${date}T00:00:00.000Z` : null);

/** The file as base64 (what the API's `candidateResume` takes). */
async function fileToBase64(file: File): Promise<string> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

/** The names the API wants next to the ids (the form holds only the ids). */
export interface Labels {
  locations: readonly Option[];
  qualifications: readonly Option[];
  proficiencyLevels: readonly Option[];
}

/** The form as the body of POST /hyrio/Candidates/AddCandidate. `entityId` is 0 for a new candidate. */
export async function toPayload(form: ProfileForm, status: SubmitStatusId, entityId: number, labels: Labels) {
  const nameOf = (options: readonly Option[], value: string | null) => options.find((o) => o.value === value)?.label ?? "";
  const e = form.experience;
  const file = form.candidateResume;
  // A file with no bytes stands for the CV already saved on the server: send only its name and keep the saved one.
  const sendFile = file !== null && file.size > 0;

  return {
    entityId,
    candidateName: form.candidateName,
    candidateEmail: form.candidateEmail,
    candidateMobileNumber: form.candidateMobileNumber,
    candidateAlternateMobile: form.candidateAlternateMobile,
    candidateResumeName: file?.name ?? "",
    candidateResume: sendFile ? await fileToBase64(file) : null,
    dateOfBirth: form.dateOfBirth,
    gender: toId(form.gender),
    location: nameOf(labels.locations, form.locationId),
    locationId: toId(form.locationId),
    preferredLocation: nameOf(labels.locations, form.preferredLocationId),
    preferredLocationId: toId(form.preferredLocationId),
    candidateSourceId: toId(form.candidateSourceId),
    profileReceivedDate: form.profileReceivedDate,
    submitStatusTypeId: status,
    languageSkills: form.languageSkills,
    totalYearsExpierence: e.totalExperience ?? 0,
    candidateEducations: form.educations.map((ed) => ({
      entityId: ed.entityId ?? 0,
      candidateId: entityId,
      degreeId: toId(ed.degreeId),
      nameOfDegree: nameOf(labels.qualifications, ed.degreeId),
      degreeName: nameOf(labels.qualifications, ed.degreeId),
      specialization: ed.specialization,
      nameOfInstitute: ed.nameOfInstitute,
      educationLevel: ed.educationLevel ?? "",
      yearOfPassing: ed.yearOfPassing === null ? "" : String(ed.yearOfPassing),
      grade: ed.grade,
    })),
    candidateExperience: {
      candidateId: entityId,
      currentCompany: e.currentCompany,
      currentDesignation: e.currentDesignation,
      workExperience: e.totalExperience ?? 0,
      currentSalary: e.currentSalary,
      expectedSalary: e.expectedSalary,
      noticePeriod: e.noticePeriod,
      availability: e.availability,
      summary: e.summary,
      candidateWorkExperiences: e.workExperiences
        .filter((w) => w.companyName || w.designation || w.startDate || w.endDate || w.summary)
        .map((w) => ({
          entityId: w.entityId ?? 0,
          candidateId: entityId,
          companyName: w.companyName,
          designation: w.designation,
          yearOfExperience: w.yearOfExperience ?? 0,
          startDate: asIso(w.startDate),
          endDate: asIso(w.endDate),
          summary: w.summary,
        })),
    },
    candidateProfessionalCerts: form.certifications
      .filter((c) => c.nameOfCertification)
      .map((c) => ({
        entityId: c.entityId ?? 0,
        candidateId: entityId,
        nameOfCertification: c.nameOfCertification,
        nameOfInstitute: c.nameOfInstitute,
        examDate: asIso(c.examDate),
        issueDate: asIso(c.issueDate),
        expirationDate: asIso(c.expirationDate),
      })),
    candidateSkills: skillGroups.flatMap(([group, categoryId]) =>
      form[group]
        .filter((s) => s.skillId)
        .map((s) => ({
          entityId: s.entityId ?? 0,
          candidateId: entityId,
          skillCategoryId: categoryId,
          skillId: toId(s.skillId),
          relevantExperience: s.relevantExperience ?? 0,
          proficiencyLevelId: toId(s.proficiencyLevelId),
          proficiencyLevel: nameOf(labels.proficiencyLevels, s.proficiencyLevelId),
          isActive: true,
          candidateSkillCertificates: s.certificateName ? [{ entityId: s.certificateId ?? 0, candidateSkillId: s.entityId ?? 0, certificateName: s.certificateName, certificatePath: "" }] : [],
        })),
    ),
  };
}

// ---------------------------------------------------------------------------------------------
// Loading
// ---------------------------------------------------------------------------------------------

type Json = Record<string, any>;

const text = (v: unknown) => (v === null || v === undefined ? "" : String(v));
const idText = (v: unknown) => (v === null || v === undefined || v === 0 || v === "" ? null : String(v));
const dateOnly = (v: unknown) => (typeof v === "string" && v ? v.slice(0, 10) : null);
const numberOrNull = (v: unknown) => (v === null || v === undefined || v === "" ? null : Number(v));

/** A file from the base64 the API sends back (an empty file when only the name is known). */
function resumeFile(d: Json): File | null {
  const name = text(d.candidateResumeName);
  if (typeof d.candidateResume === "string" && d.candidateResume) {
    try {
      const binary = atob(d.candidateResume);
      const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
      return new File([bytes], name || "resume");
    } catch {
      /* fall through to the placeholder */
    }
  }
  return name ? new File([], name) : null;
}

/** The candidate returned by GET /hyrio/Candidates/:id as the form's values. */
export function fromDetails(details: unknown, today: string): ProfileForm {
  // Some endpoints wrap the candidate in `result`.
  const raw = details as Json;
  const d: Json = raw && typeof raw.result === "object" && raw.result !== null ? raw.result : raw;
  const blank = emptyProfile(today);
  const ex: Json = d.candidateExperience ?? {};
  const skillsOf = (categoryId: number, fallback: ProfileForm["primarySkills"]) => {
    const rows = ((d.candidateSkills ?? []) as Json[]).filter((s) => (Number(s.skillCategoryId) || 1) === categoryId); // no category (null) counts as primary
    return rows.length
      ? rows.map((s) => ({
          entityId: numberOrNull(s.entityId) ?? undefined,
          certificateId: numberOrNull(s.candidateSkillCertificates?.[0]?.entityId) ?? undefined,
          skillId: idText(s.skillId),
          proficiencyLevelId: idText(s.proficiencyLevelId),
          relevantExperience: numberOrNull(s.relevantExperience),
          certificateName: text(s.candidateSkillCertificates?.[0]?.certificateName),
        }))
      : fallback;
  };
  const educations = ((d.candidateEducations ?? []) as Json[]).map((ed) => ({
    entityId: numberOrNull(ed.entityId) ?? undefined,
    educationLevel: ed.educationLevel ? text(ed.educationLevel) : null,
    degreeId: idText(ed.degreeId),
    specialization: text(ed.specialization),
    nameOfInstitute: text(ed.nameOfInstitute),
    yearOfPassing: numberOrNull(ed.yearOfPassing),
    grade: text(ed.grade),
  }));

  return {
    candidateName: text(d.candidateName),
    candidateEmail: text(d.candidateEmail),
    candidateMobileNumber: text(d.candidateMobileNumber),
    candidateAlternateMobile: text(d.candidateAlternateMobile),
    dateOfBirth: dateOnly(d.dateOfBirth),
    gender: idText(d.gender),
    languageSkills: text(d.languageSkills),
    locationId: idText(d.locationId),
    preferredLocationId: idText(d.preferredLocationId),
    profileReceivedDate: dateOnly(d.profileReceivedDate),
    candidateSourceId: idText(d.candidateSourceId),
    candidateResume: resumeFile(d),
    educations: educations.length ? educations : blank.educations,
    experience: {
      currentCompany: text(ex.currentCompany),
      currentDesignation: text(ex.currentDesignation),
      totalExperience: numberOrNull(ex.workExperience ?? d.totalYearsExpierence),
      noticePeriod: numberOrNull(ex.noticePeriod),
      currentSalary: numberOrNull(ex.currentSalary),
      expectedSalary: numberOrNull(ex.expectedSalary),
      availability: numberOrNull(ex.availability),
      summary: text(ex.summary),
      workExperiences: ((ex.candidateWorkExperiences ?? []) as Json[]).map((w) => ({
        entityId: numberOrNull(w.entityId) ?? undefined,
        companyName: text(w.companyName),
        designation: text(w.designation),
        startDate: dateOnly(w.startDate),
        endDate: dateOnly(w.endDate),
        yearOfExperience: numberOrNull(w.yearOfExperience),
        summary: text(w.summary),
      })),
    },
    certifications: ((d.candidateProfessionalCerts ?? []) as Json[]).map((c) => ({
      entityId: numberOrNull(c.entityId) ?? undefined,
      nameOfCertification: text(c.nameOfCertification),
      nameOfInstitute: text(c.nameOfInstitute),
      examDate: dateOnly(c.examDate),
      issueDate: dateOnly(c.issueDate),
      expirationDate: dateOnly(c.expirationDate),
    })),
    primarySkills: skillsOf(1, blank.primarySkills),
    secondarySkills: skillsOf(2, []),
    tertiarySkills: skillsOf(3, []),
  };
}
