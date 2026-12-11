import type { ProfileForm } from "./schema";

export type ProfileStatus = "Draft" | "Submitted";

/** One row of the candidate list (GET /api/hyrio/candidates). */
export interface CandidateListRow {
  id: string;
  name: string;
  mobileNumber: string;
  email: string;
  skillset: string;
  /** Years, with months as decimals (3.5 = 3 years 6 months). */
  experience: number;
  location: string;
  preferredLocation: string;
  currentCompany: string;
  /** Days. */
  noticePeriod: number;
  qualification: string;
  candidateSource: string;
  /** Days until the candidate can join. */
  availability: number;
  lastActionOn: string; // UTC ISO instant
  lastActionBy: string;
  status: string;
  profileStatus: ProfileStatus;
}

/** A row as POST /hyrio/Candidates/GetAllCandidates returns it (the same as a list row, but with `candidateId`). */
export type CandidateApiRow = Omit<CandidateListRow, "id" | "skillset" | "status"> & { candidateId: number; skillset: string | null; status: string | null };

/** What the profile screen saves (POST /api/hyrio/candidates, PUT /api/hyrio/candidates/:id). */
export type CandidateSave = Omit<ProfileForm, "candidateResume"> & { candidateResumeName: string; submitStatus: ProfileStatus };

/** What it loads (GET /api/hyrio/candidates/:id). */
export type CandidateProfile = Omit<CandidateSave, "submitStatus"> & { id: string; profileStatus: ProfileStatus };

export const emptyProfile = (today: string): ProfileForm => ({
  candidateName: "",
  candidateEmail: "",
  candidateMobileNumber: "",
  candidateAlternateMobile: "",
  dateOfBirth: null,
  gender: null,
  languageSkills: "",
  locationId: null,
  preferredLocationId: null,
  profileReceivedDate: today,
  candidateSourceId: null,
  candidateResume: null,
  educations: [{ educationLevel: null, degreeId: null, specialization: "", nameOfInstitute: "", yearOfPassing: null, grade: "" }],
  experience: { currentCompany: "", currentDesignation: "", totalExperience: null, noticePeriod: null, currentSalary: null, expectedSalary: null, availability: null, summary: "", workExperiences: [] },
  certifications: [],
  primarySkills: [{ skillId: null, proficiencyLevelId: null, relevantExperience: null, certificateName: "" }],
  secondarySkills: [],
  tertiarySkills: [],
});
