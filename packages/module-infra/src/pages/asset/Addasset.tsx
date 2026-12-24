import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

import {
  AppAlert,
  AppButton,
  AppEmptyState,
  AppPageContainer,
  AppPageHeader,
  AppStack,
} from "@techraq/ui-react";

import {
  ApiError,
  appToast,
  createAsset,
  uploadAssetImage,
  RequirePermission,
} from "@techraq-platform/platform";

import { AssetForm } from "./AssetForm";
import type { AssetFormValues } from "./schema";

const LIST_PATH = "/infra/assets";

interface CreateAssetResponse {
  isSuccess: boolean;
  statusCode: number;
  message: string;
  objectId: string;
  result: {
    id: string;
    name: string;
    tag: string;
  };
}

export function AddAssetPage() {
  const queryClient = useQueryClient();

  const [savedAsset, setSavedAsset] = useState<{
    id: string;
    name: string;
  } | null>(null);

  const [formError, setFormError] =
    useState<string | null>(null);

  const [imageWarning, setImageWarning] =
    useState<string | null>(null);

  const handleSave = async (
    values: AssetFormValues,
    image: File | null
  ) => {
    setFormError(null);
    setImageWarning(null);

    // Map UI fields to backend request DTO.
    const request = {
      entityName: values.entityName,
      categoryId: Number(values.category),
      subCategoryId: Number(values.subCategory),
      tag: values.tag.trim(),
      manufacturerId: Number(values.manufacturer),
      model: values.model.trim() || null,
      serialNumber: values.serialNumber.trim() || null,
      cost: values.cost,
      supplierId: Number(values.supplier),
      location: values.location || null,
      procurementCondition: values.procurementCondition,
      purchasedOn: values.purchasedOn,

      warranties: values.warranties.map((warranty) => ({
        masterTableId: Number(warranty.warrantyType),
        warrantyFromDate: warranty.warrantyFrom,
        warrantyToDate: warranty.warrantyTo,
      })),
    };

    let asset: CreateAssetResponse["result"];

    // Step 1: Create asset and warranties.
    try {
      const response =
        await createAsset<CreateAssetResponse>(request);

      if (!response.isSuccess || !response.result?.id) {
        throw new Error(
          response.message || "Asset creation failed."
        );
      }

      asset = response.result;
    } catch (error) {
      const message =
        error instanceof ApiError
          ? error.detail ?? error.message
          : error instanceof Error
            ? error.message
            : "Unable to create asset.";

      setFormError(message);

      appToast.error("Asset was not added", {
        description: message,
      });

      return;
    }

    // Step 2: Upload image using the generated asset ID.
    let imageFailed = false;

    if (image) {
      try {
        await uploadAssetImage(asset.id, image);
      } catch {
        imageFailed = true;

        setImageWarning(
          "Asset was created successfully, but image upload failed. You can upload the image from Edit Asset."
        );
      }
    }

    // Step 3: Refresh asset list and summary.
    void queryClient.invalidateQueries({
      queryKey: ["infra-assets"],
    });

    void queryClient.invalidateQueries({
      queryKey: ["infra-assets-summary"],
    });

    // Step 4: Display success confirmation.
    setSavedAsset({
      id: asset.id,
      name: asset.name,
    });

    if (imageFailed) {
      appToast.warning("Asset added, but image upload failed");
    } else {
      appToast.success("Asset added successfully", {
        description: `${asset.name} is now in stock.`,
      });
    }
  };

  return (
    <AppPageContainer>
      <AppPageHeader
        title="Add Asset"
        subtitle="Register a new asset in stock."
        backHref={LIST_PATH}
        backLabel="Back to assets"
      />

      <RequirePermission permission="infra.assets.write">
        {savedAsset ? (
          <AppStack gap="lg">
            {imageWarning && (
              <AppAlert tone="error" live>
                {imageWarning}
              </AppAlert>
            )}

            <AppEmptyState
              title={`${savedAsset.name} was added`}
              description="The asset is registered and in stock."
              action={
                <AppStack
                  direction="row"
                  gap="md"
                  justify="center"
                >
                  <AppButton href={LIST_PATH}>
                    Back to assets
                  </AppButton>

                  <AppButton
                    variant="outline"
                    onClick={() => {
                      setSavedAsset(null);
                      setFormError(null);
                      setImageWarning(null);
                    }}
                  >
                    Add another
                  </AppButton>
                </AppStack>
              }
            />
          </AppStack>
        ) : (
          <AppStack gap="lg">
            {formError && (
              <AppAlert tone="error" live>
                {formError}
              </AppAlert>
            )}

            <AssetForm
              mode="add"
              onSave={handleSave}
            />
          </AppStack>
        )}
      </RequirePermission>
    </AppPageContainer>
  );
}
