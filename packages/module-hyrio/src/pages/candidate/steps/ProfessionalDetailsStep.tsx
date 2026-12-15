import { AppGrid, AppGridItem, AppPanel, AppStack, useUiTime } from "@techraq/ui-react";
import { fieldColumns, FormDateField, FormFileUpload, FormSelect, FormTextField } from "@techraq-platform/platform";
import type { Control } from "react-hook-form";
import { COMMON } from "../options";
import { useCommonOptions } from "../useCommonOptions";
import type { ProfileForm } from "../schema";

/** Step 1: personal information, then location and the CV side by side. */
export function ProfessionalDetailsStep({ control }: { control: Control<ProfileForm> }) {
  const { today } = useUiTime();
  const genders = useCommonOptions(COMMON.gender).options;
  const locations = useCommonOptions(COMMON.location).options;
  const hiringSources = useCommonOptions(COMMON.hiringSource).options;
  return (
    <AppStack gap="md">
      <AppPanel title="Personal information" subtitle="Candidate's contact details" headingLevel={2}>
        <AppGrid columns={12}>
          <AppGridItem span={fieldColumns.third}>
            <FormTextField control={control} name="candidateName" inputType="text" label="Candidate Name" placeholder="Enter Candidate Name" required />
          </AppGridItem>
          <AppGridItem span={fieldColumns.third}>
            <FormTextField control={control} name="candidateEmail" inputType="email" label="Email ID" placeholder="Enter Email" required />
          </AppGridItem>
          <AppGridItem span={fieldColumns.third}>
            <FormTextField control={control} name="candidateMobileNumber" inputType="text" inputMode="tel" maxLength={10} label="Mobile Number" placeholder="Enter Mobile Number" required />
          </AppGridItem>
          <AppGridItem span={fieldColumns.third}>
            <FormTextField control={control} name="candidateAlternateMobile" inputType="text" inputMode="tel" maxLength={10} label="Alternate Mobile Number" placeholder="Enter Alternate Mobile Number" />
          </AppGridItem>
          <AppGridItem span={fieldColumns.third}>
            <FormDateField control={control} name="dateOfBirth" label="Date of Birth" max={today()} />
          </AppGridItem>
          <AppGridItem span={fieldColumns.third}>
            <FormSelect control={control} name="gender" label="Gender" options={genders} placeholder="Select Gender" />
          </AppGridItem>
          <AppGridItem span={fieldColumns.third}>
            <FormTextField control={control} name="languageSkills" inputType="text" label="Language Skills" placeholder="Enter Language Skills" />
          </AppGridItem>
        </AppGrid>
      </AppPanel>
      <AppGrid columns={{ base: 1, lg: 2 }}>
        <AppGridItem span={1}>
          <AppPanel fill title="Location & sourcing" subtitle="Where the candidate is and how the profile came in" headingLevel={2}>
            <AppGrid columns={12}>
              <AppGridItem span={fieldColumns.half}>
                <FormSelect control={control} name="locationId" label="Current Location" options={locations} placeholder="Select Current Location" required />
              </AppGridItem>
              <AppGridItem span={fieldColumns.half}>
                <FormSelect control={control} name="preferredLocationId" label="Preferred Location" options={locations} placeholder="Select Preferred Location" required />
              </AppGridItem>
              <AppGridItem span={fieldColumns.half}>
                <FormDateField control={control} name="profileReceivedDate" label="Profile Received Date" max={today()} />
              </AppGridItem>
              <AppGridItem span={fieldColumns.half}>
                <FormSelect control={control} name="candidateSourceId" label="Hiring Source" options={hiringSources} placeholder="Select Hiring Source" />
              </AppGridItem>
            </AppGrid>
          </AppPanel>
        </AppGridItem>
        <AppGridItem span={1}>
          <AppPanel fill title="Upload CV" subtitle="The CV is shown on the candidate profile and sent to the client. Use a .pdf, .doc or .docx file, 1 MB at most." headingLevel={2}>
            <FormFileUpload control={control} name="candidateResume" label="CV" accept={[".pdf", ".doc", ".docx"]} maxSize={1024 * 1024} helperText="PDF or Word, up to 1 MB" required />
          </AppPanel>
        </AppGridItem>
      </AppGrid>
    </AppStack>
  );
}
