import { useEffect, useRef, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { useForm, useFieldArray } from "react-hook-form";
import { Eye, Trash2 } from "lucide-react";
import { AppDialog } from "@techraq/ui-react";
import {
  AppFileInput,
  AppImageViewer,
  AppAlert,
  AppButton,
  AppGrid,
  AppGridItem,
  AppPanel,
  AppStack,
  useUiTime,
} from "@techraq/ui-react";

import {
  fieldColumns,
  FormTextField,
  FormSelect,
  FormDateField,
  FormNumberField,
  getCommonData,
  getAssetNamePreview,
} from "@techraq-platform/platform";

import {
  assetFormSchema,
  type AssetFormValues,
} from "./schema";

// --------------------------------------------------
// Types
// --------------------------------------------------

interface DropdownItem {
  id: number;
  name: string;
}

interface DropdownResponse {
  result?: DropdownItem[] | null;
  data?: DropdownItem[] | null;
}

interface AssetFormProps {
  mode: "add" | "edit";
  initialValues?: AssetFormValues;
  existingImageUrl?: string | null;
  onSave: (
    values: AssetFormValues,
    image: File | null,
    removeImage: boolean
  ) => Promise<void>;
}

const LIST_PATH = "/infra/assets";
const FORM_ID = "asset-details-form";

// --------------------------------------------------
// GlobalMaster dropdowns
// --------------------------------------------------

function useMasterDropdown(
  type: string,
  parentId = 0,
  enabled = true
) {
  return useQuery({
    queryKey: ["global-master", type, parentId],

    queryFn: async () => {
      const response = await getCommonData<
        DropdownResponse | DropdownItem[]
      >(type, parentId);

      const items = Array.isArray(response)
        ? response
        : response.result ?? response.data ?? [];

      return items.map((item) => ({
        value: String(item.id),
        label: item.name,
      }));
    },

    enabled,
  });
}

// --------------------------------------------------
// Default form values
// --------------------------------------------------

function getDefaultValues(
  today: string
): AssetFormValues {
  return {
    entityName: "",
    category: "",
    subCategory: "",
    name: "",
    tag: "",
    manufacturer: "",
    model: "",
    serialNumber: "",
    supplier: "",
    location: "",
    procurementCondition: "",
    purchasedOn: today,
    cost: null,
    imageName: null,
    warranties: [],
  };
}

// --------------------------------------------------
// Reusable Add and Edit Asset form
// --------------------------------------------------

export function AssetForm({
  mode,
  initialValues,
  existingImageUrl,
  onSave,
}: AssetFormProps) {
  const { today } = useUiTime();

  const isEdit = mode === "edit";

  const [selectedImage, setSelectedImage] =
    useState<File | null>(null);
  const [showRemoveImageDialog, setShowRemoveImageDialog] =
    useState(false);

  const [previewUrl, setPreviewUrl] =
    useState<string | null>(null);

  const [removeImage, setRemoveImage] =
    useState(false);

  const [imageError, setImageError] =
    useState<string | null>(null);

  const {
    control,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { isSubmitting },
  } = useForm<AssetFormValues>({
    resolver: zodResolver(assetFormSchema),
    defaultValues:
      initialValues ?? getDefaultValues(today()),
    mode: "onTouched",
  });

  // Load existing asset details in Edit mode.

  useEffect(() => {
    if (initialValues) {
      reset(initialValues);
    }
  }, [initialValues, reset]);

  // --------------------------------------------------
  // Warranty rows
  // --------------------------------------------------

  const { fields, append, remove } = useFieldArray({
    control,
    name: "warranties",
  });

  const entityName = watch("entityName");
  const category = watch("category");
  const subCategory = watch("subCategory");
  const previousCategory = useRef(category);
  const categoryChanged = previousCategory.current !== category;

  useEffect(() => {
    if (!isEdit && previousCategory.current !== category) {
      setValue("subCategory", "", { shouldDirty: true });
      setValue("name", "");
    }
    previousCategory.current = category;
  }, [category, isEdit, setValue]);
  const purchasedOn = watch("purchasedOn");

  // --------------------------------------------------
  // Load GlobalMaster values
  // --------------------------------------------------

  const entities = useMasterDropdown("EntityName");

  const categories = useMasterDropdown("Category");

  const subCategories = useMasterDropdown(
    "SubCategory",
    Number(category) || 0,
    Boolean(category)
  );

  const canPreview = !isEdit && !categoryChanged &&
    Boolean(entityName && category && subCategory) &&
    Boolean(subCategories.data?.some(
      (item) => item.value === subCategory
    ));

  const namePreview = useQuery({
    queryKey: ["infra-asset-name-preview", entityName, category, subCategory],
    queryFn: ({ signal }) => getAssetNamePreview(
      entityName, Number(category), Number(subCategory), signal
    ),
    enabled: canPreview,
    staleTime: 0,
    refetchOnMount: "always",
    retry: false,
  });

  const previewReady = canPreview && namePreview.isSuccess &&
    !namePreview.isFetching && Boolean(namePreview.data?.name);

  useEffect(() => {
    if (!isEdit) {
      setValue("name", previewReady ? namePreview.data?.name ?? "" : "");
    }
  }, [isEdit, previewReady, namePreview.data, setValue]);

  const manufacturers =
    useMasterDropdown("Manufacturer");

  const suppliers = useMasterDropdown("Supplier");

  const locations = useMasterDropdown("Location");

  const procurementConditions =
    useMasterDropdown("ProcurementCondition");

  const warrantyTypes =
    useMasterDropdown("WarrantyType");

  const masterQueries = [
    entities,
    categories,
    subCategories,
    manufacturers,
    suppliers,
    locations,
    procurementConditions,
    warrantyTypes,
  ];

  const mastersLoading = masterQueries.some(
    (query) => query.isFetching
  );

  const mastersError = masterQueries.some(
    (query) => query.isError
  );

  // Backend expects names for these fields,
  // rather than GlobalMaster IDs.

  const entityOptions = (entities.data ?? []).map(
    (item) => ({
      value: item.label,
      label: item.label,
    })
  );

  const locationOptions = (locations.data ?? []).map(
    (item) => ({
      value: item.label,
      label: item.label,
    })
  );

  const procurementOptions = (
    procurementConditions.data ?? []
  ).map((item) => ({
    value: item.label,
    label: item.label,
  }));

  // --------------------------------------------------
  // Image selection and preview
  // --------------------------------------------------

  useEffect(() => {
    if (!selectedImage) {
      setPreviewUrl(null);
      return;
    }

    const url = URL.createObjectURL(selectedImage);

    setPreviewUrl(url);

    return () => URL.revokeObjectURL(url);
  }, [selectedImage]);

  function handleImageSelection(file: File | null) {
    setImageError(null);

    if (!file) {
      return;
    }

    if (file.size === 0) {
      setImageError("Image cannot be empty.");
      return;
    }

    const allowedTypes = [
      "image/jpeg",
      "image/png",
    ];

    if (!allowedTypes.includes(file.type)) {
      setImageError(
        "Only JPG, JPEG and PNG images are allowed."
      );
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setImageError(
        "Image size cannot exceed 5 MB."
      );
      return;
    }

    setSelectedImage(file);
    setRemoveImage(false);

    setValue("imageName", file.name, {
      shouldDirty: true,
    });
  }

  function handleRemoveImage() {
    setSelectedImage(null);
    setPreviewUrl(null);
    setRemoveImage(true);
    setImageError(null);

    setValue("imageName", null, {
      shouldDirty: true,
    });
  }

  const displayedImage =
    previewUrl ??
    (!removeImage ? existingImageUrl : null);

  const [viewerUrl, setViewerUrl] = useState<string | null>(null);
  const [imageSize, setImageSize] = useState<{
    src: string;
    width: number;
    height: number;
  } | null>(null);

  const canViewImage = Boolean(
    displayedImage && imageSize?.src === displayedImage &&
    imageSize.width > 0 && imageSize.height > 0
  );

  useEffect(() => {
    setViewerUrl(null);
  }, [displayedImage]);

  // --------------------------------------------------
  // Save
  // --------------------------------------------------

  const submit = handleSubmit(async (values) => {
    if (imageError || mastersError || mastersLoading || (!isEdit && !previewReady)) {
      return;
    }

    await onSave(
      values,
      selectedImage,
      removeImage
    );
  });

  // --------------------------------------------------
  // UI
  // --------------------------------------------------

  return (
    <AppStack gap="lg">
      {mastersError && (
        <AppAlert tone="error" live>
          Unable to load master dropdown values.
          Please refresh and try again.
        </AppAlert>
      )}

      {canPreview && namePreview.isError && (
        <AppAlert tone="error" live>
          {namePreview.error instanceof Error
            ? namePreview.error.message
            : "Unable to generate asset name."}
          <AppButton type="button" variant="outline"
            onClick={() => { void namePreview.refetch(); }}>
            Retry
          </AppButton>
        </AppAlert>
      )}

      <form
        id={FORM_ID}
        onSubmit={submit}
        noValidate
      >
        <AppStack gap="lg">

          {/* Asset Details */}

          <AppPanel title="Asset Details">
            <AppGrid columns={12}>

              <AppGridItem span={fieldColumns.half}>
                <FormSelect
                  control={control}
                  name="entityName"
                  label="Entity Name"
                  options={entityOptions}
                  disabled={isEdit || isSubmitting}
                  required
                />
              </AppGridItem>

              <AppGridItem span={fieldColumns.half}>
                <FormSelect
                  control={control}
                  name="category"
                  label="Category"
                  options={categories.data ?? []}
                  disabled={isEdit || isSubmitting}
                  required
                />
              </AppGridItem>

              <AppGridItem span={fieldColumns.half}>
                <FormSelect
                  key={category}
                  control={control}
                  name="subCategory"
                  label="Sub Category"
                  options={subCategories.data ?? []}
                  disabled={
                    isEdit ||
                    !category ||
                    isSubmitting
                  }
                  required
                />
              </AppGridItem>

              <AppGridItem span={fieldColumns.half}>
                <FormTextField
                  control={control}
                  name="name"
                  inputType="text"
                  label="Asset Name"
                  helperText={
                    isEdit
                      ? "System-generated asset name."
                      : canPreview && namePreview.isFetching
                        ? "Generating asset name..."
                        : "Preview only. Final name is generated on save."
                  }
                  disabled
                />
              </AppGridItem>

              <AppGridItem span={fieldColumns.half}>
                <FormTextField
                  control={control}
                  name="tag"
                  inputType="text"
                  label="Asset Tag"
                  required
                />
              </AppGridItem>

              <AppGridItem span={fieldColumns.half}>
                <FormSelect
                  control={control}
                  name="manufacturer"
                  label="Manufacturer"
                  options={manufacturers.data ?? []}
                  required
                />
              </AppGridItem>

              <AppGridItem span={fieldColumns.half}>
                <FormTextField
                  control={control}
                  name="model"
                  inputType="text"
                  label="Model"
                />
              </AppGridItem>

              <AppGridItem span={fieldColumns.half}>
                <FormTextField
                  control={control}
                  name="serialNumber"
                  inputType="text"
                  label="Serial Number / Service Tag"
                />
              </AppGridItem>

              <AppGridItem span={fieldColumns.half}>
                <FormNumberField
                  control={control}
                  name="cost"
                  label="Asset Cost (INR)"
                  min={0.01}
                  step={0.01}
                  required
                />
              </AppGridItem>

              <AppGridItem span={fieldColumns.half}>
                <FormSelect
                  control={control}
                  name="supplier"
                  label="Supplier"
                  options={suppliers.data ?? []}
                  required
                />
              </AppGridItem>

              <AppGridItem span={fieldColumns.half}>
                <FormSelect
                  control={control}
                  name="location"
                  label="Location"
                  options={locationOptions}
                />
              </AppGridItem>

              <AppGridItem span={fieldColumns.half}>
                <FormSelect
                  control={control}
                  name="procurementCondition"
                  label="Procurement Condition"
                  options={procurementOptions}
                  required
                />
              </AppGridItem>

              <AppGridItem span={fieldColumns.half}>
                <FormDateField
                  control={control}
                  name="purchasedOn"
                  label="Date Of Purchase"
                  max={today()}
                  required
                />
              </AppGridItem>

            </AppGrid>
          </AppPanel>

          {/* Image Upload */}

          <AppPanel title="Asset Image">
            <AppStack gap="md">

              {imageError && (
                <AppAlert tone="error" live>
                  {imageError}
                </AppAlert>
              )}

              <AppFileInput
                name="assetImage"
                id="asset-image"
                label="Upload Image"
                multiple={false}
                accept="image/jpeg,image/png"
                maxSize={5 * 1024 * 1024}
                disabled={isSubmitting}
                helperText="JPG, JPEG or PNG. Maximum size 5 MB."
                value={
                  selectedImage ??
                  (!removeImage && initialValues?.imageName
                    ? { name: initialValues.imageName }
                    : null)
                }
                onValueChange={(file) => {
                  if (file) {
                    handleImageSelection(file);
                  } else {
                    handleRemoveImage();
                  }
                }}
              />

              {displayedImage && (
                <AppStack direction="row" gap="sm" align="center">
                  <button
                    type="button"
                    aria-label="Open full-size asset image"
                    disabled={!canViewImage}
                    onClick={() => setViewerUrl(displayedImage)}
                  >
                    <img
                      key={displayedImage}
                      src={displayedImage}
                      alt="Asset preview"
                      width={180}
                      onLoad={(event) => {
                        setImageSize({
                          src: displayedImage,
                          width: event.currentTarget.naturalWidth,
                          height: event.currentTarget.naturalHeight,
                        });
                      }}
                      onError={() => setImageSize(null)}
                    />
                  </button>

                  <AppButton
                    type="button"
                    variant="outline"
                    disabled={!canViewImage}
                    onClick={() => setViewerUrl(displayedImage)}
                    aria-label="View Image"
                  >
                    <Eye size={18} />
                  </AppButton>

                  <AppButton
                    type="button"
                    variant="outline"
                    disabled={isSubmitting}
                    onClick={() => setShowRemoveImageDialog(true)}
                    aria-label="Remove Image"
                  >
                    <Trash2 size={18} />
                  </AppButton>
                </AppStack>
              )}

            </AppStack>
          </AppPanel>
          <AppDialog
            open={showRemoveImageDialog}
            onOpenChange={setShowRemoveImageDialog}
            title="Remove Image"
            footer={
              <AppStack direction="row" gap="sm">
                <AppButton
                  type="button"
                  variant="outline"
                  onClick={() => setShowRemoveImageDialog(false)}
                >
                  Cancel
                </AppButton>

                <AppButton
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => {
                    handleRemoveImage();
                    setShowRemoveImageDialog(false);
                  }}
                >
                  Remove
                </AppButton>
              </AppStack>
            }
          >
            <p>Are you sure you want to remove this asset image?</p>
          </AppDialog>

          {/* Warranty Details */}

          <AppPanel title="Warranty Details">
            <AppStack gap="lg">

              {fields.length === 0 && (
                <p>No warranty details added.</p>
              )}

              {fields.map((field, index) => (
                <AppPanel
                  key={field.id}
                  title={`Warranty ${index + 1}`}
                >
                  <AppStack gap="md">
                    <AppGrid columns={12}>

                      <AppGridItem
                        span={fieldColumns.full}
                      >
                        <FormSelect
                          control={control}
                          name={`warranties.${index}.warrantyType`}
                          label="Warranty Type"
                          options={
                            warrantyTypes.data ?? []
                          }
                          required
                        />
                      </AppGridItem>

                      <AppGridItem
                        span={fieldColumns.half}
                      >
                        <FormDateField
                          control={control}
                          name={`warranties.${index}.warrantyFrom`}
                          label="Warranty From"
                          min={
                            purchasedOn ?? undefined
                          }
                          required
                        />
                      </AppGridItem>

                      <AppGridItem
                        span={fieldColumns.half}
                      >
                        <FormDateField
                          control={control}
                          name={`warranties.${index}.warrantyTo`}
                          label="Warranty To"
                          min={
                            watch(
                              `warranties.${index}.warrantyFrom`
                            ) ?? undefined
                          }
                          required
                        />
                      </AppGridItem>

                    </AppGrid>

                    <AppStack
                      direction="row"
                      justify="end"
                    >
                      <AppButton
                        type="button"
                        variant="outline"
                        disabled={isSubmitting}
                        onClick={() => remove(index)}
                      >
                        Remove Warranty
                      </AppButton>
                    </AppStack>

                  </AppStack>
                </AppPanel>
              ))}

              <AppStack direction="row">
                <AppButton
                  type="button"
                  variant="outline"
                  disabled={isSubmitting}
                  onClick={() =>
                    append({
                      warrantyType: "",
                      warrantyFrom: null,
                      warrantyTo: null,
                    })
                  }
                >
                  + Add Warranty
                </AppButton>
              </AppStack>

            </AppStack>
          </AppPanel>

        </AppStack>
      </form>

      {displayedImage && imageSize && canViewImage && (
        <AppImageViewer
          label="Asset Image Preview"
          items={[{
            id: "asset-image",
            src: displayedImage,
            alt: "Asset image",
            width: imageSize.width,
            height: imageSize.height,
          }]}
          open={viewerUrl === displayedImage}
          onOpenChange={(open) => setViewerUrl(open ? displayedImage : null)}
          index={0}
          onIndexChange={() => { }}
          fit="contain"
          size="xl"
          zoom={true}
        />
      )}

      {/* Form Actions */}

      <AppStack
        direction="row"
        gap="md"
        justify="end"
      >
        <AppButton
          variant="outline"
          href={LIST_PATH}
        >
          Cancel
        </AppButton>

        <AppButton
          type="submit"
          form={FORM_ID}
          loading={isSubmitting}
          disabled={
            mastersLoading ||
            mastersError ||
            Boolean(imageError) ||
            (!isEdit && !previewReady)
          }
        >
          {isEdit ? "Update" : "Save"}
        </AppButton>
      </AppStack>
    </AppStack>
  );
}
