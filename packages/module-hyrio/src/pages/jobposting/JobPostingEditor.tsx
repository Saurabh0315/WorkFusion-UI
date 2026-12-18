import { zodResolver } from "@hookform/resolvers/zod";
import { AppButton, AppGrid, AppGridItem, AppPageHeader, AppPanel, AppStack, useUiTime } from "@techraq/ui-react";
import { addJobPosting, ApiError, appToast, fieldColumns, FormCheckbox, FormDateField, FormMultiSelect, FormNumberField, FormSelect, FormTextField, updateJobPosting } from "@techraq-platform/platform";
import { Check } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router";
import { saveStaticJobPosting, USE_STATIC_JOB_DATA } from "./staticData";
import { jobPostingSchema, toApiPayload, toPayload, type JobPostingForm } from "./schema";
import { useLookup } from "./useLookup";

const LIST_PATH = "/hyrio/job-postings";

/** The job posting form, shared by the add, clone and edit pages. `initialId` is set only when editing. */
export function JobPostingEditor({ initial, initialId, jobCode }: { initial: JobPostingForm; initialId?: string; jobCode?: string | null }) {
  const { today } = useUiTime();
  const navigate = useNavigate();
  const form = useForm<JobPostingForm>({ resolver: zodResolver(jobPostingSchema), defaultValues: initial, mode: "onTouched" });
  const { control, handleSubmit } = form;
  const [saving, setSaving] = useState(false);

  const departments = useLookup("department").options;
  const locations = useLookup("location").options;
  const jobTypes = useLookup("jobType").options;
  const workModes = useLookup("workMode").options;
  const primarySkills = useLookup("primarySkill").options;
  const secondarySkills = useLookup("secondarySkill").options;
  const priorities = useLookup("priority").options;
  const statuses = useLookup("status").options;
  const recruiters = useLookup("recruiter").options;
  const managers = useLookup("hiringManager").options;

  const save = handleSubmit(
    async (values) => {
      setSaving(true);
      try {
        const entityId = Number(initialId ?? 0) || 0;
        // Adding always goes to the API; editing still uses the static data while USE_STATIC_JOB_DATA is on.
        const useStatic = USE_STATIC_JOB_DATA && Boolean(initialId);
        if (useStatic) saveStaticJobPosting(values, entityId, jobCode ?? null);
        const res = useStatic
          ? undefined
          : initialId
            ? await updateJobPosting<{ statusCode?: number; message?: string }>(initialId, toPayload(values, entityId, jobCode ?? null))
            : await addJobPosting<{ statusCode?: number; message?: string }>(toApiPayload(values));
        if (res && typeof res === "object" && res.statusCode !== undefined && res.statusCode !== 200) {
          appToast.error("The job post was not saved", { id: "job-save-failed", description: res.message });
          return;
        }
        appToast.success(initialId ? "Job post updated" : "Job post saved");
        navigate(LIST_PATH);
      } catch (error) {
        appToast.error("The job post was not saved", { id: "job-save-failed", description: error instanceof ApiError ? (error.detail ?? error.message) : "Try again." });
      } finally {
        setSaving(false);
      }
    },
    () => appToast.warning("Please fix the highlighted fields", { id: "job-invalid" }),
  );

  return (
    <form noValidate onSubmit={(e) => void save(e)}>
      <AppPageHeader title={initialId ? "Edit Job Post" : "Add Job Post"} subtitle={jobCode ? `Job code ${jobCode}` : undefined} backHref={LIST_PATH} backLabel="Back to job postings" />
      <AppStack gap="md">
        <AppPanel title="Job details" subtitle="What the job is and where it sits" headingLevel={2}>
          <AppGrid columns={12}>
            <AppGridItem span={fieldColumns.third}><FormTextField control={control} name="jobTitle" inputType="text" label="Job Title" placeholder="Enter Job Title" required /></AppGridItem>
            <AppGridItem span={fieldColumns.third}><FormTextField control={control} name="clientName" inputType="text" label="Client Name" placeholder="Enter Client Name" required /></AppGridItem>
            <AppGridItem span={fieldColumns.third}><FormTextField control={control} name="projectName" inputType="text" label="Project Name" placeholder="Enter Project Name" required /></AppGridItem>
            <AppGridItem span={fieldColumns.third}><FormSelect control={control} name="departmentId" label="Department" options={departments} placeholder="Select Department" searchable required /></AppGridItem>
            <AppGridItem span={fieldColumns.third}><FormNumberField control={control} name="numberOfPositions" label="Number of Positions" min={1} step={1} required /></AppGridItem>
            <AppGridItem span={fieldColumns.third}><FormSelect control={control} name="jobType" label="Job Type" options={jobTypes} placeholder="Select Job Type" required /></AppGridItem>
            <AppGridItem span={fieldColumns.third}><FormSelect control={control} name="workLocation" label="Work Location" options={locations} placeholder="Select Work Location" searchable required /></AppGridItem>
            <AppGridItem span={fieldColumns.third}><FormSelect control={control} name="workMode" label="Work Mode" options={workModes} placeholder="Select Work Mode" required /></AppGridItem>
          </AppGrid>
        </AppPanel>

        <AppPanel title="Requirements" subtitle="Experience, qualification and skills" headingLevel={2}>
          <AppGrid columns={12}>
            <AppGridItem span={fieldColumns.third}><FormNumberField control={control} name="requiredExperience" label="Required Experience (years)" min={0} step={0.5} required /></AppGridItem>
            <AppGridItem span={fieldColumns.third}><FormTextField control={control} name="requiredQualification" inputType="text" label="Required Qualification" placeholder="Enter Required Qualification" required /></AppGridItem>
            <AppGridItem span={fieldColumns.third}><FormNumberField control={control} name="noticePeriod" label="Notice Period (days)" min={0} step={1} required /></AppGridItem>
            <AppGridItem span={fieldColumns.half}><FormMultiSelect control={control} name="primarySkillIds" label="Primary Skills" options={primarySkills} placeholder="Select Primary Skills" required /></AppGridItem>
            <AppGridItem span={fieldColumns.half}><FormMultiSelect control={control} name="secondarySkillIds" label="Secondary Skills" options={secondarySkills} placeholder="Select Secondary Skills" /></AppGridItem>
          </AppGrid>
        </AppPanel>

        <AppPanel title="Hiring details" subtitle="Who hires, how urgent and when" headingLevel={2}>
          <AppGrid columns={12}>
            <AppGridItem span={fieldColumns.third}><FormSelect control={control} name="hiringPriorityId" label="Hiring Priority" options={priorities} placeholder="Select Hiring Priority" required /></AppGridItem>
            <AppGridItem span={fieldColumns.third}><FormDateField control={control} name="targetJoiningDate" label="Target Joining Date" min={today()} required /></AppGridItem>
            <AppGridItem span={fieldColumns.third}><FormSelect control={control} name="jobPostWfStatusTypeId" label="Status" options={statuses} placeholder="Select Status" required /></AppGridItem>
            <AppGridItem span={fieldColumns.third}><FormSelect control={control} name="recruiter" label="Recruiter" options={recruiters} placeholder="Select Recruiter" searchable required /></AppGridItem>
            <AppGridItem span={fieldColumns.third}><FormSelect control={control} name="hiringManager" label="Hiring Manager" options={managers} placeholder="Select Hiring Manager" searchable required /></AppGridItem>
            <AppGridItem span={fieldColumns.third}><FormCheckbox control={control} name="isPublic" label="Show this job on the public careers page" /></AppGridItem>
          </AppGrid>
        </AppPanel>

        <AppPanel title="Job description" subtitle="What the candidate will do and needs" headingLevel={2}>
          <FormTextField control={control} name="jobDescription" inputType="multiline" minRows={6} maxRows={20} maxLength={5000} label="Job Description" placeholder="Enter Job Description" required />
          <AppGrid columns={12}>
            <AppGridItem span={fieldColumns.half}><FormTextField control={control} name="rolesAndResponsibilities" inputType="multiline" minRows={3} maxRows={12} maxLength={5000} label="Roles and Responsibilities" placeholder="Enter Roles and Responsibilities" /></AppGridItem>
            <AppGridItem span={fieldColumns.half}><FormTextField control={control} name="projectRequirements" inputType="multiline" minRows={3} maxRows={12} maxLength={5000} label="Project Requirements" placeholder="Enter Project Requirements" /></AppGridItem>
          </AppGrid>
        </AppPanel>

        <AppPanel>
          <AppStack direction="row" gap="sm" justify="end">
            <AppButton variant="outline" href={LIST_PATH}>
              Cancel
            </AppButton>
            <AppButton type="submit" startIcon={<Check aria-hidden="true" />} loading={saving}>
              {initialId ? "Update" : "Save"}
            </AppButton>
          </AppStack>
        </AppPanel>
      </AppStack>
    </form>
  );
}
