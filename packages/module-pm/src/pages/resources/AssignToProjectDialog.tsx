import { zodResolver } from "@hookform/resolvers/zod";
import { AppAlert, AppButton, AppDialog, AppGrid, AppGridItem, useUiTime } from "@techraq/ui-react";
import { appToast, fieldColumns, FormDateField, FormSelect } from "@techraq-platform/platform";
import { useEffect } from "react";
import { useForm, useWatch } from "react-hook-form";
import { allocationOptions, loadOf, people, personOptions, projectOptions, projectRoles, projects } from "./resourceData";
import { assignSchema, type AssignValues } from "./schema";

const FORM_ID = "assign-to-project";
const roleOptions = projectRoles.map((r) => ({ value: r, label: r }));

interface AssignToProjectDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Person to preselect (from a row's Assign button); empty to pick one. */
  personId?: string;
}

/** The "Assign to project" pop-up: add a person to a project team with a role, an allocation and a start date. */
export function AssignToProjectDialog({ open, onOpenChange, personId }: AssignToProjectDialogProps) {
  const { today } = useUiTime();
  const { control, handleSubmit, reset } = useForm<AssignValues>({
    resolver: zodResolver(assignSchema),
    mode: "onTouched",
    defaultValues: { personId: "", projectCode: "", role: "Developer", alloc: "50", startDate: null },
  });

  // A fresh form every time the pop-up opens.
  useEffect(() => {
    if (!open) return;
    const person = people.find((p) => p.id === personId);
    const role = person && projectRoles.includes(person.role) ? person.role : "Developer";
    const firstFree = projects.find((p) => !person?.assignments.some((a) => a.projectCode === p.code)) ?? projects[0];
    reset({ personId: personId ?? "", projectCode: firstFree.code, role, alloc: "50", startDate: today() });
  }, [open, personId, reset, today]);

  const [selectedId, alloc] = useWatch({ control, name: ["personId", "alloc"] });
  const selected = people.find((p) => p.id === selectedId);
  const after = selected ? loadOf(selected) + Number(alloc || 0) : null;

  const submit = handleSubmit((values) => {
    const person = people.find((p) => p.id === values.personId);
    const project = projects.find((p) => p.code === values.projectCode);
    appToast.success("Assigned to project", { description: `${person?.name ?? "Person"} is on ${project?.name ?? "the project"} at ${values.alloc}%.` });
    onOpenChange(false);
  });

  return (
    <AppDialog
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      title="Assign to project"
      description={selected ? `${selected.name} · currently ${loadOf(selected)}% allocated` : "Add a person to a project team"}
      footer={
        <>
          <AppButton variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </AppButton>
          <AppButton type="submit" form={FORM_ID}>
            Assign
          </AppButton>
        </>
      }
    >
      <form id={FORM_ID} onSubmit={submit} noValidate>
        <AppGrid columns={12}>
          <AppGridItem span={fieldColumns.half}>
            <FormSelect control={control} name="personId" label="Person" placeholder="Select a person" options={personOptions} required />
          </AppGridItem>
          <AppGridItem span={fieldColumns.half}>
            <FormSelect control={control} name="projectCode" label="Project" options={projectOptions} required />
          </AppGridItem>
          <AppGridItem span={fieldColumns.half}>
            <FormSelect control={control} name="role" label="Project role" options={roleOptions} required />
          </AppGridItem>
          <AppGridItem span={fieldColumns.half}>
            <FormSelect control={control} name="alloc" label="Allocation" options={allocationOptions} required />
          </AppGridItem>
          <AppGridItem span={fieldColumns.half}>
            <FormDateField control={control} name="startDate" label="Start date" required />
          </AppGridItem>
          <AppGridItem span={fieldColumns.half}>
            {selected && after !== null ? (
              <AppAlert tone={after > 100 ? "warning" : "info"} live>
                {after > 100 ? `${selected.name} will be at ${after}% (over-allocated).` : `${selected.name} will be at ${after}%.`}
              </AppAlert>
            ) : null}
          </AppGridItem>
        </AppGrid>
      </form>
    </AppDialog>
  );
}
