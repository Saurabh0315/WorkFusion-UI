import { AppButton, AppDialog } from "@techraq/ui-react";
import { FormSelect } from "@techraq-platform/platform";
import { useForm } from "react-hook-form";
import { PROJECT_STATUSES } from "./model";

export interface ProjectFilterValues {
  status: string | null;
}

export const emptyProjectFilters: ProjectFilterValues = { status: null };

export const activeProjectFilterCount = (v: ProjectFilterValues) => Object.values(v).filter(Boolean).length;

export function ProjectFilters({ open, onOpenChange, values, onApply }: { open: boolean; onOpenChange: (open: boolean) => void; values: ProjectFilterValues; onApply: (values: ProjectFilterValues) => void }) {
  const { control, handleSubmit, reset } = useForm<ProjectFilterValues>({ values });

  const apply = (next: ProjectFilterValues) => {
    onApply(next);
    onOpenChange(false);
  };

  return (
    <AppDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Filters"
      footer={
        <>
          <AppButton variant="outline" onClick={() => { reset(emptyProjectFilters); apply(emptyProjectFilters); }}>Clear all</AppButton>
          <AppButton type="submit" form="project-filters">Apply filters</AppButton>
        </>
      }
    >
      <form id="project-filters" onSubmit={handleSubmit(apply)} noValidate>
        <FormSelect control={control} name="status" label="Status" options={PROJECT_STATUSES.map((s) => ({ value: s, label: s }))} placeholder="All" clearable />
      </form>
    </AppDialog>
  );
}