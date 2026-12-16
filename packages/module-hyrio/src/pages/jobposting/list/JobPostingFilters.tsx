import { AppButton, AppDialog, AppGrid, AppGridItem } from "@techraq/ui-react";
import { emptyJobPostingSearch, fieldColumns, FormDateField, FormMultiSelect, FormNumberField, FormSelect, type SearchJobPostingDto } from "@techraq-platform/platform";
import { useForm } from "react-hook-form";
import { useLookup } from "../useLookup";

/** The filter fields as the form holds them: ids as text, because the selects work with text. */
interface FilterForm {
  status: string | null;
  jobTypeId: string | null;
  workLocationId: string | null;
  workModeId: string | null;
  departmentId: string | null;
  primarySkillIds: string[];
  experienceFrom: number | null;
  experienceTo: number | null;
  createdOn: string | null;
  modifiedOn: string | null;
}

const text = (v: number | null) => (v === null ? null : String(v));
const id = (v: string | null) => (v ? Number(v) : null);

const toForm = (s: SearchJobPostingDto): FilterForm => ({
  status: text(s.status),
  jobTypeId: text(s.jobTypeId),
  workLocationId: text(s.workLocationId),
  workModeId: text(s.workModeId),
  departmentId: text(s.departmentId),
  primarySkillIds: s.primarySkillIds.map(String),
  experienceFrom: s.experienceFrom,
  experienceTo: s.experienceTo,
  createdOn: s.createdOn,
  modifiedOn: s.modifiedOn,
});

/** How many filters are on (not counting the search box, which has its own field), for the badge on the Filters button. */
export const activeJobFilterCount = (s: SearchJobPostingDto) => Object.values({ ...toForm(s) }).filter((v) => (Array.isArray(v) ? v.length > 0 : v !== null && v !== "")).length;

/** The filters of the job posting list, in a pop-up like the candidate list. */
export function JobPostingFilters({ open, onOpenChange, values, onApply }: { open: boolean; onOpenChange: (open: boolean) => void; values: SearchJobPostingDto; onApply: (values: SearchJobPostingDto) => void }) {
  const statuses = useLookup("status").options;
  const jobTypes = useLookup("jobType").options;
  const locations = useLookup("location").options;
  const workModes = useLookup("workMode").options;
  const departments = useLookup("department").options;
  const skills = useLookup("primarySkill").options;
  const { control, handleSubmit, reset } = useForm<FilterForm>({ values: toForm(values) });

  const apply = handleSubmit((f) => {
    onApply({
      ...values,
      status: id(f.status),
      jobTypeId: id(f.jobTypeId),
      workLocationId: id(f.workLocationId),
      workModeId: id(f.workModeId),
      departmentId: id(f.departmentId),
      primarySkillIds: f.primarySkillIds.map(Number),
      experienceFrom: f.experienceFrom,
      experienceTo: f.experienceTo,
      createdOn: f.createdOn,
      modifiedOn: f.modifiedOn,
      pageNumber: 1,
    });
    onOpenChange(false);
  });

  return (
    <AppDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Filters"
      description="Show only the job postings that match all of these."
      footer={
        <>
          <AppButton
            variant="outline"
            onClick={() => {
              reset(toForm(emptyJobPostingSearch));
              onApply({ ...emptyJobPostingSearch, searchField: values.searchField });
              onOpenChange(false);
            }}
          >
            Clear all
          </AppButton>
          <AppButton type="submit" form="job-posting-filters">
            Apply filters
          </AppButton>
        </>
      }
    >
      <form id="job-posting-filters" onSubmit={apply} noValidate>
        <AppGrid columns={12}>
          <AppGridItem span={fieldColumns.half}><FormSelect control={control} name="status" label="Status" options={statuses} placeholder="Any" clearable /></AppGridItem>
          <AppGridItem span={fieldColumns.half}><FormSelect control={control} name="jobTypeId" label="Job Type" options={jobTypes} placeholder="Any" clearable /></AppGridItem>
          <AppGridItem span={fieldColumns.half}><FormSelect control={control} name="workLocationId" label="Location" options={locations} placeholder="Any" searchable clearable /></AppGridItem>
          <AppGridItem span={fieldColumns.half}><FormSelect control={control} name="workModeId" label="Work Mode" options={workModes} placeholder="Any" clearable /></AppGridItem>
          <AppGridItem span={fieldColumns.half}><FormSelect control={control} name="departmentId" label="Department" options={departments} placeholder="Any" searchable clearable /></AppGridItem>
          <AppGridItem span={fieldColumns.half}><FormMultiSelect control={control} name="primarySkillIds" label="Primary Skills" options={skills} placeholder="Any" /></AppGridItem>
          <AppGridItem span={fieldColumns.half}><FormNumberField control={control} name="experienceFrom" label="Experience from (years)" min={0} step={0.5} /></AppGridItem>
          <AppGridItem span={fieldColumns.half}><FormNumberField control={control} name="experienceTo" label="Experience to (years)" min={0} step={0.5} /></AppGridItem>
          <AppGridItem span={fieldColumns.half}><FormDateField control={control} name="createdOn" label="Created On" clearable /></AppGridItem>
          <AppGridItem span={fieldColumns.half}><FormDateField control={control} name="modifiedOn" label="Modified On" clearable /></AppGridItem>
        </AppGrid>
      </form>
    </AppDialog>
  );
}
