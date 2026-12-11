import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { AppAlert, AppButton, AppEmptyState, AppGrid, AppGridItem, AppPageContainer, AppPageHeader, AppPanel, AppStack, useUiTime } from "@techraq/ui-react";
import { ApiError, appToast, createAsset, fieldColumns, getAllAssets, FormCheckbox, FormDateField, FormNumberField, FormSelect, FormTextField, RequirePermission } from "@techraq-platform/platform";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { categories, categoryLabel } from "../../model";
import { newAssetSchema, type NewAsset } from "./schema";

const LIST_PATH = "/infra/assets";
const FORM_ID = "new-asset";

/** "Add asset": its own page (route /infra/assets/new) that registers a new asset in stock (POST /api/infra/assets). */
export function AddAssetPage() {
  const queryClient = useQueryClient();
  const { today } = useUiTime();
  const [savedTag, setSavedTag] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  async function  getAllAssetsList() {
        const res = await getAllAssets<any>();
        console.log("res", res);
        return res;
  }

  // All assets, loaded when the page opens (the "infra-assets" prefix means adding an asset below refreshes it).
  useEffect(() => {
    const res:any =  getAllAssetsList();
    console.log("res", res);
  }, []);

  const defaultValues: NewAsset = { tag: "", name: "", category: "Laptop", serialNumber: "", purchasedOn: today(), cost: null, underWarranty: false };

  const {
    control,
    handleSubmit,
    reset,
    setError,
    formState: { isSubmitting },
  } = useForm<NewAsset>({ resolver: zodResolver(newAssetSchema), defaultValues, mode: "onTouched" });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await createAsset<{ id: string }>({ ...values, serialNumber: values.serialNumber || null });
    } catch (error) {
      if (error instanceof ApiError && error.status === 400 && error.errors) {
        // The server's messages go under their fields (keys come back in any case, for example "Tag").
        const known = new Map(Object.keys(defaultValues).map((key) => [key.toLowerCase(), key as keyof NewAsset]));
        let placed = false;
        for (const [key, messages] of Object.entries(error.errors)) {
          const field = known.get(key.replace(/^\$\./, "").toLowerCase());
          if (field) {
            setError(field, { type: "server", message: messages[0] });
            placed = true;
          }
        }
        if (!placed) setFormError(error.detail ?? error.message);
        appToast.warning("Please fix the highlighted fields", { id: "add-asset-invalid" });
      } else {
        const message = error instanceof ApiError && error.detail ? error.detail : "Couldn't add the asset. Try again.";
        setFormError(message);
        appToast.error("Asset was not added", { id: "add-asset-failed", description: message });
      }
      return;
    }
    const tag = values.tag.trim().toUpperCase();
    appToast.success("Asset added", { description: `${tag} is in the register as in stock.` });
    void queryClient.invalidateQueries({ queryKey: ["infra-assets"] });
    void queryClient.invalidateQueries({ queryKey: ["infra-assets-summary"] });
    reset(defaultValues);
    setSavedTag(tag);
  });

  return (
    <AppPageContainer>
      <AppPageHeader title="Add asset" subtitle="The asset starts in stock, unassigned." backHref={LIST_PATH} backLabel="Back to assets" />
      <RequirePermission permission="infra.assets.write">
        {savedTag ? (
          <AppEmptyState
            title={`${savedTag} was added`}
            description="It is in the register as in stock."
            action={
              <AppStack direction="row" gap="md" justify="center">
                <AppButton href={LIST_PATH}>Back to assets</AppButton>
                <AppButton variant="outline" onClick={() => setSavedTag(null)}>
                  Add another
                </AppButton>
              </AppStack>
            }
          />
        ) : (
          <AppPanel title="Asset details">
            <AppStack gap="lg">
              {formError ? (
                <AppAlert tone="error" live>
                  {formError}
                </AppAlert>
              ) : null}
              <form id={FORM_ID} onSubmit={onSubmit} noValidate>
                <AppGrid columns={12} >
                  <AppGridItem span={fieldColumns.half}><FormTextField control={control} name="tag" inputType="text" label="Tag" helperText="For example LAP-0042" required /></AppGridItem>
                  <AppGridItem span={fieldColumns.half}><FormSelect control={control} name="category" label="Category" options={categories.map((c) => ({ value: c, label: categoryLabel[c] }))} required /></AppGridItem>
                  <AppGridItem span={fieldColumns.full}><FormTextField control={control} name="name" inputType="text" label="Name" required /></AppGridItem>
                  <AppGridItem span={fieldColumns.full}><FormTextField control={control} name="serialNumber" inputType="text" label="Serial number" /></AppGridItem>
                  <AppGridItem span={fieldColumns.half}><FormDateField control={control} name="purchasedOn" label="Purchased on" max={today()} required /></AppGridItem>
                  <AppGridItem span={fieldColumns.half}><FormNumberField control={control} name="cost" label="Cost (INR)" min={0} step={1} required /></AppGridItem>
                  <AppGridItem span={fieldColumns.full}><FormCheckbox control={control} name="underWarranty" label="Under warranty" description="Tick if the manufacturer's warranty still applies." /></AppGridItem>
                </AppGrid>
              </form>
              <AppStack direction="row" gap="md" justify="end">
                <AppButton variant="outline" href={LIST_PATH}>
                  Cancel
                </AppButton>
                <AppButton type="submit" form={FORM_ID} loading={isSubmitting}>
                  Save
                </AppButton>
              </AppStack>
            </AppStack>
          </AppPanel>
        )}
      </RequirePermission>
    </AppPageContainer>
  );
}
