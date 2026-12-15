import { zodResolver } from "@hookform/resolvers/zod";
import { AppButton, AppDialog, AppGrid, AppGridItem } from "@techraq/ui-react";
import { addCommonData, ApiError, appToast, fieldColumns, FormTextField, updateCommonData } from "@techraq-platform/platform";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import type { MasterRow, MasterType } from "./masters";

const schema = z.object({ name: z.string().trim().min(1, "Name: enter it.").max(100, "Name: at most 100 characters.") });
type MasterForm = z.infer<typeof schema>;

/** The pop-up behind the + button (a new value of the chosen master list) and the edit button (`row`: rename that value). */
export function AddMasterDialog({ open, onOpenChange, master, row, onAdded }: { open: boolean; onOpenChange: (open: boolean) => void; master: MasterType; row?: MasterRow | null; onAdded: () => void }) {
  const { control, handleSubmit, reset } = useForm<MasterForm>({ resolver: zodResolver(schema), defaultValues: { name: "" } });
  const [saving, setSaving] = useState(false);

  // A fresh form every time the pop-up opens, for whichever list is chosen.
  useEffect(() => {
    if (open) reset({ name: row?.name ?? "" });
  }, [open, master.type, row, reset]);

  const submit = handleSubmit(async ({ name }) => {
    setSaving(true);
    try {
      if (row) await updateCommonData(master.type, row.id, { name });
      else await addCommonData(master.type, { name });
      appToast.success(`${master.singular} ${row ? "updated" : "added"}`, { description: name });
      onOpenChange(false);
      onAdded();
    } catch (error) {
      appToast.error(`${master.singular} was not ${row ? "updated" : "added"}`, { id: "master-add-failed", description: error instanceof ApiError ? (error.detail ?? error.message) : "Try again." });
    } finally {
      setSaving(false);
    }
  });

  return (
    <AppDialog
      open={open}
      onOpenChange={onOpenChange}
      title={`${row ? "Edit" : "Add"} ${master.singular.toLowerCase()}`}
      footer={
        <>
          <AppButton variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </AppButton>
          <AppButton type="submit" form="add-master" loading={saving}>
            Save
          </AppButton>
        </>
      }
    >
      <form id="add-master" onSubmit={submit} noValidate>
        <AppGrid columns={12}>
          <AppGridItem span={fieldColumns.full}>
            <FormTextField control={control} name="name" inputType="text" label={`${master.singular} name`} placeholder={`Enter ${master.singular.toLowerCase()} name`} required />
          </AppGridItem>
        </AppGrid>
      </form>
    </AppDialog>
  );
}
