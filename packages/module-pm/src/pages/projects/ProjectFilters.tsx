import { AppButton, AppDialog, AppGrid, AppGridItem } from "@techraq/ui-react";
import { fieldColumns, FormSelect } from "@techraq-platform/platform";
import { useForm } from "react-hook-form";
import { PROJECT_HEALTH, PROJECT_PRIORITIES, PROJECT_STATUSES } from "./model";

/** The filters of the project list; null is "all". */
export interface ProjectFilterValues {
  status: string | null;
  priority: string | null;
  health: string | null;
}

export const emptyProjectFilters: ProjectFilterValues = { status: null, priority: null, health: null };

export const activeProjectFilterCount = (v: ProjectFilterValues) => Object.values(v).filter(Boolean).length;

const options = (values: readonly string[]) => values.map((value) => ({ value, label: value }));

/** The filters pop-up of the project list: status, priority and health. */
export function ProjectFilters({ open, onOpenChange, values, onApply }: { open: boolean; onOpenChange: (open: boolean) => void; values: ProjectFilterValues; onApply: (values: ProjectFilterValues) => boolean }) {
  const { control, handleSubmit, reset } = useForm<ProjectFilterValues>({ values });

  const apply = handleSubmit((f) => {
    if (onApply(f)) onOpenChange(false);
  });

  return (
    <AppDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Filters"
      description="Show only the projects that match all of these."
      footer={
        <>
          <AppButton
            variant="outline"
            onClick={() => {
              reset(emptyProjectFilters);
              onApply(emptyProjectFilters);
              onOpenChange(false);
            }}
          >
            Clear all
          </AppButton>
          <AppButton type="submit" form="project-filters">
            Apply filters
          </AppButton>
        </>
      }
    >
      <form id="project-filters" onSubmit={apply} noValidate>
        <AppGrid columns={12}>
          <AppGridItem span={fieldColumns.full}>
            <FormSelect control={control} name="status" label="Status" options={options([...PROJECT_STATUSES, "Active", "Planned"])} placeholder="All" clearable />
          </AppGridItem>
          <AppGridItem span={fieldColumns.full}>
            <FormSelect control={control} name="priority" label="Priority" options={options(PROJECT_PRIORITIES)} placeholder="All" clearable helperText="Filters the current page only." />
          </AppGridItem>
          <AppGridItem span={fieldColumns.full}>
            <FormSelect control={control} name="health" label="Health" options={options(PROJECT_HEALTH)} placeholder="All" clearable helperText="Health is not provided by the project API." />
          </AppGridItem>
        </AppGrid>
      </form>
    </AppDialog>
  );
}
