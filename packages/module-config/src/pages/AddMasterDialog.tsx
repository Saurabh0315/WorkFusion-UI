import { zodResolver } from "@hookform/resolvers/zod";
import { AppButton, AppDialog, AppGrid, AppGridItem } from "@techraq/ui-react";
import { addCommonData, ApiError, appToast, fieldColumns, FormTextField, updateCommonData, FormSelect } from "@techraq-platform/platform";
import { useEffect, useState, useCallback } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { apiGet } from "@techraq-platform/platform";
import { type MasterRow, type MasterType } from "./masters";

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
  const [detectedParentType, setDetectedParentType] = useState<string | null>(null); // Store actual parent type name

  // Determine parent type dynamically from backend API (master.parentType)
  const parentType = master.parentType;
  const hasParent = !!parentType;

  // Define the loading function - dynamically fetch parents for this type
  const loadParentData = useCallback(async () => {
    try {
      console.log(`📦 Attempting to load parent options for type: "${master.type}"...`);
      setParentOptions([]); // Clear while loading
      setDetectedParentType(null); // Clear parent type
      
      // Always try to call the endpoint - it will return parents if this is a child type
      const response = await apiGet<any>(
        `/common/getparentdropdowns?childType=${encodeURIComponent(master.type)}&pageNumber=1&pageSize=1000`
      );
      
      console.log(`📥 Parent data response:`, response);
      
      // Handle different response formats
      let items: any[] = [];
      let parentTypeName: string | null = null;
      
      // Try multiple paths to find the items array
      if (response?.result?.data && Array.isArray(response.result.data)) {
        items = response.result.data;
        console.log(`✅ Extracted items from response.result.data (count: ${items.length})`);
      } else if (response?.data?.data && Array.isArray(response.data.data)) {
        items = response.data.data;
        console.log(`✅ Extracted items from response.data.data (count: ${items.length})`);
      } else if (response?.data?.items && Array.isArray(response.data.items)) {
        items = response.data.items;
        console.log(`✅ Extracted items from response.data.items (count: ${items.length})`);
      } else if (response?.items && Array.isArray(response.items)) {
        items = response.items;
        console.log(`✅ Extracted items from response.items (count: ${items.length})`);
      } else if (Array.isArray(response)) {
        items = response;
        console.log(`✅ Response is direct array (count: ${items.length})`);
      }
      
      // Map to dropdown options
      const options = items.map((item: any) => ({
        value: String(item.id || item.entityId || item.Id),
        label: item.name || item.Name || item.label || item.Label || ""
      })).filter((opt: any) => {
        const isValid = !!(opt.value && opt.label);
        return isValid;
      });
      
      console.log(`✅ Loaded ${options.length} parent options:`, options);
      
      // If we got parent options, it means this IS a child type
      if (options.length > 0) {
        // Extract parent type name from response metadata or infer from context
        // The backend should ideally return the parent type name
        // For now, we'll derive it from the response structure or use a mapping
        
        // Try to get parent type from response
        if (response?.data?.parentTypeName) {
          parentTypeName = response.data.parentTypeName;
        } else {
          // Fallback: Use a simple mapping based on child type
          const parentTypeMapping: Record<string, string> = {
            "SubCategory": "Category",
            "Qualification level": "Education level",
            "JobWorkflowSubStatus": "JobWorkflowStatus",
            // Add more mappings as needed
          };
          parentTypeName = parentTypeMapping[master.type] || null;
        }
        
        setParentOptions(options);
        setDetectedParentType(parentTypeName);
        console.log(`🎉 "${master.type}" IS a child type with parents available. Parent type: "${parentTypeName}"`);
      } else {
        console.log(`ℹ️ "${master.type}" has no parents (independent type)`);
        setParentOptions([]);
        setDetectedParentType(null);
      }
    } catch (err) {
      console.error(`❌ Failed to load parent data for "${master.type}":`, err);
      setParentOptions([]);
      setDetectedParentType(null);
      // Don't show error toast for independent types
    }
  }, [master.type]);

  // Load parent options when dialog opens or master type changes
  useEffect(() => {
    console.log(`🔄 AddMasterDialog useEffect triggered:`, { 
      open, 
      masterType: master.type
    });
    if (open) {
      // Always try to load parents when dialog opens - the API will return empty if not a child type
      console.log(`🔄 Dialog opened, attempting to load parent options...`);
      void loadParentData();
    } else {
      console.log(`📌 Dialog closed, clearing parent options`);
      setParentOptions([]);
    }
  }, [open, master.type, loadParentData]);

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
          {parentOptions.length > 0 && (
            <AppGridItem span={fieldColumns.full}>
              <FormSelect
                control={control}
                name="parentId"
                label={detectedParentType || parentType || "Parent"}
                placeholder={detectedParentType ? `Select ${detectedParentType.toLowerCase()}` : "Select a parent"}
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
