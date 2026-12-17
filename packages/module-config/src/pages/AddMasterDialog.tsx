import { zodResolver } from "@hookform/resolvers/zod";
import { AppButton, AppDialog, AppGrid, AppGridItem } from "@techraq/ui-react";
import { addCommonData, ApiError, appToast, fieldColumns, FormTextField, updateCommonData, FormSelect } from "@techraq-platform/platform";
import { useEffect, useState, useCallback } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { getAllCommonData } from "@techraq-platform/platform";
import { toMasterRows, type MasterRow, type MasterType } from "./masters";

const schema = z.object({ 
  name: z.string().trim().min(1, "Name: enter it.").max(100, "Name: at most 100 characters."),
  parentId: z.string().optional(),
});
type MasterForm = z.infer<typeof schema>;

/** The pop-up behind the + button (a new value of the chosen master list) and the edit button (`row`: rename that value). */
export function AddMasterDialog({ open, onOpenChange, master, row, onAdded, existingItems = [] }: { open: boolean; onOpenChange: (open: boolean) => void; master: MasterType; row?: MasterRow | null; onAdded: () => void; existingItems?: MasterRow[] }) {
  const { control, handleSubmit, reset } = useForm<MasterForm>({ resolver: zodResolver(schema), defaultValues: { name: "", parentId: "" } });
  const [saving, setSaving] = useState(false);
  const [parentOptions, setParentOptions] = useState<Array<{ value: string; label: string }>>([]);

  // Determine parent type dynamically from backend API (master.parentType)
  // Parent dropdown only shows if backend provides parentType for this master type
  const parentType = master.parentType;
  const hasParent = !!parentType;

  // Define the loading function
  const loadParentData = useCallback(async () => {
    if (!parentType) {
      console.log(`⚠️ parentType is undefined, skipping loadParentData`);
      return;
    }
    try {
      console.log(`📦 Loading parent data for "${parentType}"...`);
      setParentOptions([]); // Clear previous options while loading
      const response = await getAllCommonData(parentType, 1, 1000);
      
      console.log(`📥 Parent data FULL response:`, response);
      
      // Use the same mapping logic as toMasterRows for consistency
      const rows = toMasterRows(response);
      console.log(`📋 Mapped parent rows (count: ${rows.length}):`, rows);
      
      const options = rows.map((row) => ({
        value: row.id,
        label: row.name
      })).filter((opt) => {
        const isValid = !!(opt.value && opt.label);
        if (!isValid) {
          console.warn(`⚠️ Filtered out invalid option:`, opt);
        }
        return isValid;
      });
      
      console.log(`✅ Loaded ${options.length} parent options:`, options);
      setParentOptions(options);
      
      if (options.length === 0) {
        console.warn(`⚠️ No parent options found for "${parentType}". Rows: ${rows.length}, Filtered: ${options.length}`);
      }
    } catch (err) {
      console.error(`❌ Failed to load parent data for "${parentType}":`, err);
      console.error(`Error details:`, {
        message: err instanceof Error ? err.message : String(err),
        stack: err instanceof Error ? err.stack : undefined,
      });
      setParentOptions([]);
      appToast.error("Failed to load parent options", { description: "Please try again." });
    }
  }, [parentType]);

  // Load parent options when dialog opens or master type changes
  useEffect(() => {
    console.log(`🔄 AddMasterDialog useEffect triggered:`, { 
      open, 
      masterType: master.type, 
      hasParent, 
      parentType 
    });
    if (open) {
      if (hasParent) {
        console.log(`🔄 Dialog opened for ${master.type}, loading parent options for "${parentType}"...`);
        void loadParentData();
      } else {
        console.log(`ℹ️ ${master.type} has no parentType from backend, hiding parent dropdown`);
        setParentOptions([]);
      }
    } else {
      console.log(`📌 Dialog closed, clearing parent options`);
      setParentOptions([]);
    }
  }, [open, master.type, hasParent, parentType, loadParentData]);

  // A fresh form every time the pop-up opens, for whichever list is chosen.
  useEffect(() => {
    if (open) {
      const parentIdValue = (row && (row as any).parentId) ? String((row as any).parentId) : "";
      console.log(`📝 Resetting form for ${master.type}:`, { 
        isEditing: !!row, 
        name: row?.name ?? "", 
        parentId: parentIdValue 
      });
      reset({ name: row?.name ?? "", parentId: parentIdValue });
    }
  }, [open, master.type, row, reset]);

  const submit = handleSubmit(async ({ name, parentId }) => {
    setSaving(true);
    try {
      // Check for duplicates when adding new item (not when updating)
      if (!row) {
        const isDuplicate = existingItems.some(item => item.name.toLowerCase() === name.toLowerCase());
        if (isDuplicate) {
          appToast.error(`${master.singular} already exists`, { id: "duplicate-error", description: `"${name}" is already in the ${master.type.toLowerCase()} list.` });
          setSaving(false);
          return;
        }
      } else {
        // When updating, check for duplicates excluding the current item
        const isDuplicate = existingItems.some(item => item.id !== row.id && item.name.toLowerCase() === name.toLowerCase());
        if (isDuplicate) {
          appToast.error(`${master.singular} already exists`, { id: "duplicate-error", description: `"${name}" is already in the ${master.type.toLowerCase()} list.` });
          setSaving(false);
          return;
        }
      }
      
      const parentIdValue = parentId ? Number(parentId) : 0;
      
      if (row) await updateCommonData(row.id, { name, type: master.type, parentId: parentIdValue });
      else await addCommonData(master.type, { name, parentId: parentIdValue });
      appToast.success(`${master.singular} ${row ? "updated" : "added"}`, { description: name });
      onOpenChange(false);
      onAdded();
    } catch (error) {
      appToast.error(`${master.singular} was not ${row ? "updated" : "added"}`, { id: "master-add-failed", description: error instanceof ApiError ? (error.detail ?? error.message) : "Try again." });
    } finally {
      setSaving(false);
    }
  });

  // Debug logging
  if (typeof window !== "undefined") {
    console.log(`🔍 AddMasterDialog State:`, {
      dialogOpen: open,
      master: master.type,
      parentType,
      hasParent,
      parentOptions: parentOptions.map(opt => `${opt.label}(${opt.value})`).join(", "),
    });
  }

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
          {hasParent && (
            <AppGridItem span={fieldColumns.full}>
              <FormSelect
                control={control}
                name="parentId"
                label={parentType}
                placeholder={`Select ${parentType.toLowerCase()}`}
                options={parentOptions}
                required
              />
            </AppGridItem>
          )}
          <AppGridItem span={fieldColumns.full}>
            <FormTextField control={control} name="name" inputType="text" label={`${master.singular} name`} placeholder={`Enter ${master.singular.toLowerCase()} name`} required />
          </AppGridItem>
        </AppGrid>
      </form>
    </AppDialog>
  );
}
