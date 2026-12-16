import { AppButton, AppDialog, AppGrid, AppGridItem } from "@techraq/ui-react";
import { fieldColumns, FormNumberField, FormSelect, FormTextField } from "@techraq-platform/platform";
import { useForm } from "react-hook-form";
import { COMMON } from "../options";
import { useCommonOptions } from "../useCommonOptions";

/** The filters of the candidate list. They live in the page address (?qualification=...), so a filtered list can be shared. */
export interface CandidateFilterValues {
  search: string;
  qualification: string | null;
  experienceFrom: number | null;
  experienceTo: number | null;
  location: string;
  currentCompany: string;
  noticePeriod: number | null;
  availability: number | null;
}

export const emptyFilters: CandidateFilterValues = { search: "", qualification: null, experienceFrom: null, experienceTo: null, location: "", currentCompany: "", noticePeriod: null, availability: null };

/** How many filters are on, for the badge on the Filters button. */
export const activeFilterCount = (f: CandidateFilterValues) => Object.values(f).filter((v) => v !== null && v !== "").length;

export function CandidateFilters({ open, onOpenChange, values, onApply }: { open: boolean; onOpenChange: (open: boolean) => void; values: CandidateFilterValues; onApply: (values: CandidateFilterValues) => void }) {
  const educationLevels = useCommonOptions(COMMON.educationLevel, 0, true).options;
  const { control, handleSubmit, reset } = useForm<CandidateFilterValues>({ values });
  const apply = handleSubmit((next) => {
    onApply(next);
    onOpenChange(false);
  });

  return (
    <AppDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Filters"
      description="Show only the candidates that match all of these."
      footer={
        <>
          <AppButton
            variant="outline"
            onClick={() => {
              reset(emptyFilters);
              onApply(emptyFilters);
              onOpenChange(false);
            }}
          >
            Clear all
          </AppButton>
          <AppButton type="submit" form="candidate-filters">
            Apply filters
          </AppButton>
        </>
      }
    >
      <form id="candidate-filters" onSubmit={apply} noValidate>
        <AppGrid columns={12}>
          <AppGridItem span={fieldColumns.full}><FormTextField control={control} name="search" inputType="search" label="Search" placeholder="Name, email, skill or company" /></AppGridItem>
          <AppGridItem span={fieldColumns.half}><FormSelect control={control} name="qualification" label="Qualification" options={educationLevels} placeholder="Any" /></AppGridItem>
          <AppGridItem span={fieldColumns.half}><FormTextField control={control} name="location" inputType="text" label="Location" /></AppGridItem>
          <AppGridItem span={fieldColumns.half}><FormNumberField control={control} name="experienceFrom" label="Experience from (years)" min={0} step={0.5} /></AppGridItem>
          <AppGridItem span={fieldColumns.half}><FormNumberField control={control} name="experienceTo" label="Experience to (years)" min={0} step={0.5} /></AppGridItem>
          <AppGridItem span={fieldColumns.half}><FormTextField control={control} name="currentCompany" inputType="text" label="Current company" /></AppGridItem>
          <AppGridItem span={fieldColumns.half}><FormNumberField control={control} name="noticePeriod" label="Notice period up to (days)" min={0} step={1} /></AppGridItem>
          <AppGridItem span={fieldColumns.half}><FormNumberField control={control} name="availability" label="Available within (days)" min={0} step={1} /></AppGridItem>
        </AppGrid>
      </form>
    </AppDialog>
  );
}
