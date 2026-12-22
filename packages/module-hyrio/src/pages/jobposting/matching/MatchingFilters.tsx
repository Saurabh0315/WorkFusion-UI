import { AppButton, AppDialog, AppGrid, AppGridItem } from "@techraq/ui-react";
import { fieldColumns, FormMultiSelect, FormNumberField, FormSelect, FormTextField } from "@techraq-platform/platform";
import { useForm } from "react-hook-form";
import { useLookup } from "../useLookup";
import { qualificationOptions as defaultQualifications } from "./matchingData";

export interface MatchingFilterValues {
  search: string;
  skillIds: string[];
  qualification: string | null;
  experience: number | null;
  noticePeriod: number | null;
}

export const emptyMatchingFilters: MatchingFilterValues = { search: "", skillIds: [], qualification: null, experience: null, noticePeriod: null };

export const activeMatchingFilterCount = (v: MatchingFilterValues) => [v.search.trim(), v.skillIds.length, v.qualification, v.experience, v.noticePeriod].filter((x) => x !== "" && x !== 0 && x !== null).length;

/** The filters of "View suitable candidates", in a pop-up like the other lists. */
export function MatchingFilters({ open, onOpenChange, values, onApply, qualificationOptions = defaultQualifications }: { qualificationOptions?: { value: string; label: string }[]; open: boolean; onOpenChange: (open: boolean) => void; values: MatchingFilterValues; onApply: (values: MatchingFilterValues) => void }) {
  const skills = useLookup("primarySkill").options;
  const { control, handleSubmit, reset } = useForm<MatchingFilterValues>({ values });

  const apply = handleSubmit((f) => {
    onApply(f);
    onOpenChange(false);
  });

  return (
    <AppDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Filters"
      description="Narrow the suggested candidates."
      footer={
        <>
          <AppButton
            variant="outline"
            onClick={() => {
              reset(emptyMatchingFilters);
              onApply(emptyMatchingFilters);
              onOpenChange(false);
            }}
          >
            Reset
          </AppButton>
          <AppButton type="submit" form="matching-filters">
            Search
          </AppButton>
        </>
      }
    >
      <form id="matching-filters" onSubmit={apply} noValidate>
        <AppGrid columns={12}>
          <AppGridItem span={fieldColumns.full}><FormTextField control={control} name="search" inputType="text" label="Search (name, email, skill)" placeholder="Search" /></AppGridItem>
          <AppGridItem span={fieldColumns.half}><FormMultiSelect control={control} name="skillIds" label="Skills" options={skills} placeholder="Any" /></AppGridItem>
          <AppGridItem span={fieldColumns.half}><FormSelect control={control} name="qualification" label="Qualification" options={qualificationOptions} placeholder="Any" clearable /></AppGridItem>
          <AppGridItem span={fieldColumns.half}><FormNumberField control={control} name="experience" label="Experience from (years)" min={0} step={1} /></AppGridItem>
          <AppGridItem span={fieldColumns.half}><FormNumberField control={control} name="noticePeriod" label="Notice period up to (days)" min={0} step={1} /></AppGridItem>
        </AppGrid>
      </form>
    </AppDialog>
  );
}
