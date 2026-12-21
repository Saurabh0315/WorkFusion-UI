import { useEffect, useState } from "react";

import { useQuery, useQueryClient } from "@tanstack/react-query";

import {
  AppAlert,
  AppButton,
  AppPageContainer,
  AppPageHeader,
  AppStack,
} from "@techraq/ui-react";

import {
  ApiError,
  appToast,
  getAssetById,
  updateAsset,
  getAssetImage,
  uploadAssetImage,
  deleteAssetImage,
  RequirePermission,
} from "@techraq-platform/platform";

import { AssetForm } from "./AssetForm";
import type { AssetFormValues } from "./schema";

interface WarrantyDto {
  assetWarrantyId: number;
  masterTableId: number | null;
  warrantyFromDate: string | null;
  warrantyToDate: string | null;
}

interface AssetDto {
  id: string;
  name: string;
  tag: string;
  entityName: string | null;
  categoryId: number | null;
  subCategoryId: number | null;
  manufacturerId: number | null;
  model: string | null;
  serialNumber: string | null;
  supplierId: number | null;
  location: string | null;
  procurementCondition: string | null;
  purchasedOn: string | null;
  cost: number | null;
  imageName: string | null;
  warranties: WarrantyDto[];
}

interface UpdateAssetResponse {
  isSuccess: boolean;
  statusCode: number;
  message: string;
  result: AssetDto;
}

const LIST_PATH = "/infra/assets";

function toDate(value: string | null | undefined) {
  return value ? value.substring(0, 10) : null;
}

function toSelectValue(value: number | null | undefined) {
  return value == null ? "" : String(value);
}

function mapAssetToForm(asset: AssetDto): AssetFormValues {
  return {
    entityName: asset.entityName ?? "",
    category: toSelectValue(asset.categoryId),
    subCategory: toSelectValue(asset.subCategoryId),
    name: asset.name ?? "",
    tag: asset.tag ?? "",
    manufacturer: toSelectValue(asset.manufacturerId),
    model: asset.model ?? "",
    serialNumber: asset.serialNumber ?? "",
    supplier: toSelectValue(asset.supplierId),
    location: asset.location ?? "",
    procurementCondition: asset.procurementCondition ?? "",
    purchasedOn: toDate(asset.purchasedOn),
    cost: asset.cost ?? null,
    imageName: asset.imageName ?? null,

    warranties: (asset.warranties ?? []).map((warranty) => ({
      assetWarrantyId: warranty.assetWarrantyId,
      warrantyType: toSelectValue(warranty.masterTableId),
      warrantyFrom: toDate(warranty.warrantyFromDate),
      warrantyTo: toDate(warranty.warrantyToDate),
    })),
  };
}

function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return error.detail || error.message;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "An unexpected error occurred.";
}

export function EditAssetPage() {
  const id = window.location.pathname.match(/\/infra\/assets\/([^/]+)\/edit\/?$/)?.[1];

  const queryClient = useQueryClient();

  const [formError, setFormError] = useState("");
  const [imageWarning, setImageWarning] = useState("");
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [initialValues, setInitialValues] =
    useState<AssetFormValues>();

  const [isSaved, setIsSaved] = useState(false);

  // Load existing asset details.
  const assetQuery = useQuery({
    queryKey: ["infra-asset", id],
    queryFn: () => getAssetById<AssetDto>(id!),
    enabled: Boolean(id),
    refetchOnWindowFocus: false,
  });

  const asset = assetQuery.data;

  // Populate the shared AssetForm.
  useEffect(() => {
    if (asset) {
      setInitialValues(mapAssetToForm(asset));
    }
  }, [asset]);

  // Load existing asset image.
  const imageQuery = useQuery({
    queryKey: ["infra-asset-image", id, asset?.imageName],
    queryFn: () => getAssetImage(id!),
    enabled: Boolean(id && asset?.imageName),
    retry: false,
    refetchOnWindowFocus: false,
  });

  // Convert the image Blob into a preview URL.
  useEffect(() => {
    if (!imageQuery.data) {
      setImageUrl(null);
      return;
    }

    const url = URL.createObjectURL(imageQuery.data);

    setImageUrl(url);

    return () => URL.revokeObjectURL(url);
  }, [imageQuery.data]);

  // Update asset details and warranties.
  const handleSave = async (
    values: AssetFormValues,
    image: File | null,
    removeImage: boolean,
  ) => {
    if (!id) {
      return;
    }

    setFormError("");
    setImageWarning("");

    const request = {
      tag: values.tag.trim(),
      manufacturerId: Number(values.manufacturer),
      model: values.model.trim() || null,
      serialNumber: values.serialNumber.trim() || null,
      supplierId: Number(values.supplier),
      location: values.location || null,
      procurementCondition: values.procurementCondition,
      purchasedOn: values.purchasedOn,
      cost: values.cost,

      warranties: values.warranties.map((warranty) => ({
        assetWarrantyId: warranty.assetWarrantyId ?? null,
        masterTableId: Number(warranty.warrantyType),
        warrantyFromDate: warranty.warrantyFrom,
        warrantyToDate: warranty.warrantyTo,
      })),
    };

    try {
      const response =
        await updateAsset<UpdateAssetResponse>(id, request);

      if (!response.isSuccess) {
        throw new Error(
          response.message || "Unable to update asset.",
        );
      }
    } catch (error) {
      const message = getErrorMessage(error);

      setFormError(message);
      appToast.error(message);

      return;
    }

    // Image operations are handled separately.
    let imageFailed = false;

    try {
      if (image) {
        await uploadAssetImage(id, image);
      } else if (removeImage && asset?.imageName) {
        await deleteAssetImage(id);
      }
    } catch {
      imageFailed = true;

      setImageWarning(
        "Asset details were updated successfully, but the image operation failed. Please reopen the asset and try again.",
      );
    }

    // Refresh cached asset data.
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: ["infra-assets"],
      }),
      queryClient.invalidateQueries({
        queryKey: ["infra-assets-summary"],
      }),
      queryClient.invalidateQueries({
        queryKey: ["infra-asset", id],
      }),
      queryClient.invalidateQueries({
        queryKey: ["infra-asset-image", id],
      }),
    ]);

    setIsSaved(true);

    if (imageFailed) {
      appToast.warning(
        "Asset updated, but image operation failed.",
      );
    } else {
      appToast.success("Asset updated successfully.");
    }
  };

  return (
    <RequirePermission permission="infra.assets.write">
      <AppPageContainer>
        <AppPageHeader
          title="Edit Asset"
          
        />

        <AppStack>
          {!id && (
            <AppAlert tone="error" live>
              Invalid Asset ID.
            </AppAlert>
          )}

          {assetQuery.isLoading && (
            <AppAlert >
              Loading asset details...
            </AppAlert>
          )}

          {assetQuery.isError && (
            <AppAlert tone="error" live>
              {getErrorMessage(assetQuery.error)}
            </AppAlert>
          )}

          {formError && (
            <AppAlert tone="error" live>
              {formError}
            </AppAlert>
          )}

          {imageWarning && (
            <AppAlert >
              {imageWarning}
            </AppAlert>
          )}

          {!isSaved && imageQuery.isError && (
            <AppAlert >
              Unable to load the existing asset image.
            </AppAlert>
          )}

          {isSaved ? (
            <AppStack>
              <AppAlert >
                Asset details updated successfully.
              </AppAlert>

              <AppButton href={LIST_PATH}>
                Back to Assets
              </AppButton>
            </AppStack>
          ) : (
            initialValues &&
            !assetQuery.isError && (
              <AssetForm
                mode="edit"
                initialValues={initialValues}
                existingImageUrl={imageUrl}
                onSave={handleSave}
              />
            )
          )}
        </AppStack>
      </AppPageContainer>
    </RequirePermission>
  );
}

export default EditAssetPage;

