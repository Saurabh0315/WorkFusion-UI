import { AppDialog, AppButton, AppKeyValue, AppPanel, AppStack, FormatDataType, useUiTime } from "@techraq/ui-react";
import { COMMON, labelOf } from "../options";
import { useCommonOptions } from "../useCommonOptions";
import type { ProfileForm } from "../schema";
import { formatExperience } from "../utils";

interface ProfilePreviewProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  values: ProfileForm;
}

/** A read-only summary of a profile: the preview dialog and the candidate view page both show it. */
export function ProfileSummary({ values: v }: { values: ProfileForm }) {
  const time = useUiTime();
  const genders = useCommonOptions(COMMON.gender).options;
  const locations = useCommonOptions(COMMON.location).options;
  const hiringSources = useCommonOptions(COMMON.hiringSource).options;
  const degrees = useCommonOptions(COMMON.qualification).options;
  const skills = useCommonOptions(COMMON.skill).options;
  const proficiencyLevels = useCommonOptions(COMMON.proficiency).options;
  const date = (d: string | null) => (d ? time.formatData(FormatDataType.Date, d) : "");
  const e = v.experience;
  const skillText = (group: ProfileForm["primarySkills"]) => group.filter((s) => s.skillId).map((s) => `${labelOf(skills, s.skillId)} (${labelOf(proficiencyLevels, s.proficiencyLevelId) || "no level"}, ${s.relevantExperience ?? 0} yrs)`).join(", ");

  return (
      <AppStack gap="lg">
        <AppPanel title="Professional details" headingLevel={3}>
          <AppKeyValue
            items={[
              { label: "Name", value: v.candidateName },
              { label: "Email", value: v.candidateEmail },
              { label: "Mobile", value: v.candidateMobileNumber },
              { label: "Emergency phone", value: v.candidateAlternateMobile },
              { label: "Date of birth", value: date(v.dateOfBirth) },
              { label: "Gender", value: labelOf(genders, v.gender) },
              { label: "Languages", value: v.languageSkills },
              { label: "Current location", value: labelOf(locations, v.locationId) },
              { label: "Preferred location", value: labelOf(locations, v.preferredLocationId) },
              { label: "Hiring source", value: labelOf(hiringSources, v.candidateSourceId) },
              { label: "CV", value: v.candidateResume?.name ?? "" },
            ]}
          />
        </AppPanel>
        <AppPanel title="Education" headingLevel={3}>
          <AppKeyValue
            items={v.educations.map((ed, i) => ({
              label: `Education ${i + 1}`,
              value: [labelOf(degrees, ed.degreeId), ed.educationLevel, ed.nameOfInstitute, ed.yearOfPassing, ed.grade && `${ed.grade}%`].filter(Boolean).join(", "),
            }))}
          />
        </AppPanel>
        <AppPanel title="Experience" headingLevel={3}>
          <AppKeyValue
            items={[
              { label: "Current company", value: e.currentCompany },
              { label: "Designation", value: e.currentDesignation },
              { label: "Total experience", value: formatExperience(e.totalExperience) },
              { label: "Notice period", value: e.noticePeriod === null ? "" : `${e.noticePeriod} days` },
              { label: "Current salary", value: e.currentSalary === null ? "" : time.formatData(FormatDataType.Currency, e.currentSalary) },
              { label: "Expected salary", value: e.expectedSalary === null ? "" : time.formatData(FormatDataType.Currency, e.expectedSalary) },
              { label: "Available in", value: e.availability === null ? "" : `${e.availability} days` },
              { label: "Summary", value: e.summary },
              ...e.workExperiences.map((w, i) => ({ label: `Past job ${i + 1}`, value: [w.designation, w.companyName, `${date(w.startDate)} to ${w.endDate ? date(w.endDate) : "present"}`].filter(Boolean).join(", ") })),
            ]}
          />
        </AppPanel>
        <AppPanel title="Certifications and skills" headingLevel={3}>
          <AppKeyValue
            items={[
              ...v.certifications.map((c, i) => ({ label: `Certification ${i + 1}`, value: [c.nameOfCertification, c.nameOfInstitute].filter(Boolean).join(", ") })),
              { label: "Primary skills", value: skillText(v.primarySkills) },
              { label: "Secondary skills", value: skillText(v.secondarySkills) },
              { label: "Tertiary skills", value: skillText(v.tertiarySkills) },
            ]}
          />
        </AppPanel>
      </AppStack>
  );
}

/** A read-only summary of everything entered so far, so the profile can be checked before it is submitted. */
export function ProfilePreview({ open, onOpenChange, values }: ProfilePreviewProps) {
  return (
    <AppDialog open={open} onOpenChange={onOpenChange} title="Profile preview" description={values.candidateName || "Candidate"} size="lg" footer={<AppButton onClick={() => onOpenChange(false)}>Close</AppButton>}>
      <ProfileSummary values={values} />
    </AppDialog>
  );
}
