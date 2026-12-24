import { useEffect } from "react";
import { useForm } from "react-hook-form";

import {
  Plus,
  Pencil,
  Trash2,
  Download,
  Search,
  RotateCcw,
} from "lucide-react";

import {
  useMutation,
  useQueryClient,
  keepPreviousData,
  useQuery,
} from "@tanstack/react-query";

import { useSearchParams } from "react-router";

import {
  AppButton,
  AppPageContainer,
  AppPageHeader,
  AppStack,
  AppBadge,
  AppGrid,
  AppGridItem,
  AppAlert,
  type AppTableColumn,
  AppSearchInput,
  AppSelect,
  useConfirm,
  useUiToast,
  AppTooltip,
} from "@techraq/ui-react";

import {
  DataTable,
  type usePagedQuery,
  ApiError,
  useHasPermission,
  RequirePermission,
  getAllAssetsSearched,
  deleteAsset,
  exportAssets,
  getAssetMasterDropdowns,
  getEmployeesForAssetFilter,
  FormTextField,
  FormDateField,
  type AssetListSearchDTO,
} from "@techraq-platform/platform";

import type { AssetListItem } from "../../model";
import { statusMeta, categoryLabel } from "../../model";

// --------------------------------------------------
// Types
// --------------------------------------------------



interface AssetFilterValues {
  search: string;
  entity: string;
  categoryId: string;
  subCategoryId: string;
  status: string;
  employeeId: string;
  serviceTag: string;
  fromDate: string | null;
  toDate: string | null;
}

const emptyFilters: AssetFilterValues = {
  search: "",
  entity: "",
  categoryId: "",
  subCategoryId: "",
  status: "",
  employeeId: "",
  serviceTag: "",
  fromDate: null,
  toDate: null,
};

// --------------------------------------------------
// GlobalMaster dropdown
// --------------------------------------------------

function useMasterDropdown(
  type: string,
  parentId = 0,
  enabled = true
) {
  return useQuery({
    queryKey: ["infra-master-dropdown", type, parentId],

    queryFn: async ({ signal }) => {

      const items = await getAssetMasterDropdowns(
        type,
        parentId,
        signal
      );

      return items.map((item) => ({
        value: String(item.id),
        label: item.name,
      }));
    },

    enabled,
  });
}

// --------------------------------------------------
// Assets Page
// --------------------------------------------------

export function AssetsPage() {
  const [params, setParams] = useSearchParams();

  const search = params.get("search") ?? "";
  const entity = params.get("entity") ?? "";
  const categoryId = params.get("categoryId") ?? "";
  const subCategoryId = params.get("subCategoryId") ?? "";
  const status = params.get("status") ?? "";
  const employeeId = params.get("employeeId") ?? "";
  const serviceTag = params.get("serviceTag") ?? "";
  const fromDate = params.get("fromDate");
  const toDate = params.get("toDate");

  const page = Number(params.get("page") ?? 1);
  const pageSize = Number(params.get("pageSize") ?? 10);

  const canRead = useHasPermission("infra.assets.read");
  const canWrite = useHasPermission("infra.assets.write");

  const toast = useUiToast();
  const confirm = useConfirm();
  const queryClient = useQueryClient();

  // --------------------------------------------------
  // Search filter form
  // --------------------------------------------------

  const {
    control,
    watch,
    reset,
    setValue,
    handleSubmit,
  } = useForm<AssetFilterValues>({
    defaultValues: {
      search,
      entity,
      categoryId,
      subCategoryId,
      status,
      employeeId,
      serviceTag,
      fromDate,
      toDate,
    },
  });

  useEffect(() => {
    reset({
      search,
      entity,
      categoryId,
      subCategoryId,
      status,
      employeeId,
      serviceTag,
      fromDate,
      toDate,
    });
  }, [
    search,
    entity,
    categoryId,
    subCategoryId,
    status,
    employeeId,
    serviceTag,
    fromDate,
    toDate,
    reset,
  ]);

  const selectedCategory = watch("categoryId");

  // --------------------------------------------------
  // Load GlobalMaster values
  // --------------------------------------------------

  const entities = useMasterDropdown(
    "EntityName",
    0,
    canRead
  );

  const categories = useMasterDropdown(
    "Category",
    0,
    canRead
  );

  const subCategories = useMasterDropdown(
    "SubCategory",
    Number(selectedCategory) || 0,
    canRead
  );
  const employees = useQuery({
    queryKey: ["asset-employee-options"],
    queryFn: getEmployeesForAssetFilter,
    enabled: canRead,
  });

  const employeeOptions = (employees.data ?? []).map(
    (employee) => ({
      value: employee.id,
      label: `${employee.name} (${employee.employeeId})`,
    })
  );

  const entityOptions = (entities.data ?? []).map(
    (item) => ({
      value: item.label,
      label: item.label,
    })
  );

  // --------------------------------------------------
  // Search request DTO
  // --------------------------------------------------

  const searchDto: AssetListSearchDTO = {
    pageNumber: page,
    pageSize,
    searchText: search,
    entity,
    assetCategory: "",
    categoryId: categoryId
      ? Number(categoryId)
      : null,
    subCategory: "",
    subCategoryId: subCategoryId
      ? Number(subCategoryId)
      : null,
    manufacturer: "",
    status,
    employeeId: employeeId || null,
    serviceTag,
    fromDate,
    toDate,
    isExport: false,
  };

  // --------------------------------------------------
  // Get assets
  // --------------------------------------------------

  const query = useQuery({
    queryKey: ["infra-assets", searchDto],

    queryFn: ({ signal }) =>
      getAllAssetsSearched<AssetListItem>(
        searchDto,
        signal
      ),

    placeholderData: keepPreviousData,
    enabled: canRead,
  });

  // --------------------------------------------------
  // Update URL parameters
  // --------------------------------------------------

  const updateParams = (
    updates: Record<string, string | undefined>
  ) => {
    const next = new URLSearchParams(params);

    Object.entries(updates).forEach(
      ([key, value]) => {
        if (value) {
          next.set(key, value);
        } else {
          next.delete(key);
        }
      }
    );

    setParams(next, { replace: true });
  };

  // --------------------------------------------------
  // Apply search filters
  // --------------------------------------------------

  const applyFilters = handleSubmit((values) => {
    if (
      values.fromDate &&
      values.toDate &&
      values.fromDate > values.toDate
    ) {
      toast.error(
        "From Date cannot be greater than To Date."
      );

      return;
    }

    updateParams({
      search: values.search.trim(),
      entity: values.entity,
      category: undefined,
      categoryId: values.categoryId,
      subCategoryId: values.subCategoryId,
      status: values.status,
      employeeId: values.employeeId,
      serviceTag: values.serviceTag.trim(),
      fromDate: values.fromDate ?? undefined,
      toDate: values.toDate ?? undefined,
      page: undefined,
    });
  });

  // --------------------------------------------------
  // Reset filters
  // --------------------------------------------------

  const resetFilters = () => {
    reset(emptyFilters);

    updateParams({
      search: undefined,
      entity: undefined,
      category: undefined,
      categoryId: undefined,
      subCategoryId: undefined,
      status: undefined,
      employeeId: undefined,
      serviceTag: undefined,
      fromDate: undefined,
      toDate: undefined,
      page: undefined,
    });
  };

  // --------------------------------------------------
  // Delete asset
  // --------------------------------------------------

  const deleteAssetMutation = useMutation({
    mutationFn: (assetId: string) =>
      deleteAsset(assetId),

    onSuccess: () => {
      toast.success("Asset deleted successfully");

      void queryClient.invalidateQueries({
        queryKey: ["infra-assets"],
      });
    },

    onError: (error) =>
      toast.error(
        error instanceof ApiError && error.detail
          ? error.detail
          : "Couldn't delete the asset."
      ),
  });

  // --------------------------------------------------
  // Export assets
  // --------------------------------------------------

  const exportMutation = useMutation({
    mutationFn: (filters: AssetListSearchDTO) =>
      exportAssets(filters),

    onSuccess: (blob) => {
      const url = window.URL.createObjectURL(blob);

      const link = document.createElement("a");

      link.href = url;

      link.download = `Assets_${new Date().toISOString().slice(0, 10)
        }.xlsx`;

      document.body.appendChild(link);

      link.click();

      link.remove();

      setTimeout(() => {
        window.URL.revokeObjectURL(url);
      }, 1000);

      toast.success("Excel download started.");
    },

    onError: () => {
      toast.error("Failed to export assets.");
    },
  });

  // --------------------------------------------------
  // Table columns
  // --------------------------------------------------

  const columns: AppTableColumn<AssetListItem>[] = [
    {
      id: "assetNumber",
      header: "Asset #",
      accessorKey: "assetNumber",
      size: 140,
      minSize: 100,
    },
    {
      id: "entity",
      header: "Entity",
      accessorKey: "entity",
      size: 140,
      minSize: 100,
    },
    {
      id: "assetCategory",
      header: "Asset Category",
      enableSorting: false,
      size: 160,
      minSize: 120,

      cell: ({ row }) =>
        categoryLabel[row.original.assetCategory] ||
        row.original.assetCategory ||
        "â€”",
    },
    {
      id: "subCategory",
      header: "Sub Category",
      accessorKey: "subCategory",
      size: 140,
      minSize: 100,
    },
    {
      id: "manufacturer",
      header: "Manufacture",
      accessorKey: "manufacturer",
      size: 140,
      minSize: 100,
    },
    {
      id: "dateOfPurchase",
      header: "DOP",
      accessorKey: "dateOfPurchase",
      size: 110,
      minSize: 90,

      cell: ({ row }) =>
        row.original.dateOfPurchase
          ? new Date(
            row.original.dateOfPurchase
          ).toLocaleDateString("en-IN")
          : "â€”",
    },
    {
      id: "status",
      header: "Status",
      enableSorting: false,
      size: 120,
      minSize: 100,

      cell: ({ row }) => (
        <AppBadge
          tone={statusMeta[row.original.status].tone}
          dot
        >
          {statusMeta[row.original.status].label}
        </AppBadge>
      ),
    },
    {
      id: "actions",
      header: "Action",
      enableSorting: false,
      enableHiding: false,
      size: 110,
      minSize: 110,

      cell: ({ row }) =>
        canWrite ? (
          <AppStack direction="row" gap="sm">
            <AppTooltip content="Edit">
              <AppButton
                size="sm"
                variant="ghost"
                href={`/infra/assets/${row.original.assetId}/edit`}
                ariaLabel={
                  `Edit asset ${row.original.assetNumber}`
                }
              >
                <Pencil aria-hidden="true" />
              </AppButton>
            </AppTooltip>

            <AppTooltip content="Delete">
              <AppButton
                size="sm"
                variant="ghost"
                ariaLabel={
                  `Delete asset ${row.original.assetNumber}`
                }
                loading={
                  deleteAssetMutation.isPending &&
                  deleteAssetMutation.variables ===
                  row.original.assetId
                }
                onClick={async () => {
                  const ok = await confirm({
                    title:
                      `Delete ${row.original.assetNumber}?`,
                    message:
                      "This action cannot be undone.",
                    confirmLabel: "Delete",
                  });

                  if (ok) {
                    deleteAssetMutation.mutate(
                      row.original.assetId
                    );
                  }
                }}
              >
                <Trash2 aria-hidden="true" />
              </AppButton>
            </AppTooltip>
          </AppStack>
        ) : null,
    },
  ];

  // --------------------------------------------------
  // Existing server-side pagination
  // --------------------------------------------------

  const totalCount = query.data?.totalCount ?? 0;

  const paged = {
    state: {
      page,
      pageSize,
      sort: undefined,
      search,
    },

    update: (patch: { search?: string }) =>
      updateParams({
        search: patch.search ?? search,
        page: undefined,
      }),

    query: query as unknown as
      ReturnType<
        typeof usePagedQuery<AssetListItem>
      >["query"],

    server: {
      totalCount,
      page,
      pageSize,
      sort: undefined,
      stale: query.isPlaceholderData,

      onPageChange: (newPage: number) =>
        updateParams({
          page: String(newPage),
        }),

      onPageSizeChange: (newPageSize: number) =>
        updateParams({
          pageSize: String(newPageSize),
          page: undefined,
        }),

      onSortChange: () => { },
    },
  };

  // --------------------------------------------------
  // UI
  // --------------------------------------------------

  return (
    <AppPageContainer width="wide">
      <AppPageHeader
        title="Assets"
        subtitle="Company equipment and licences, and who holds them."
        actions={
          <>
            {canRead && (
              <AppButton
                variant="outline"
                startIcon={<Download aria-hidden="true" />}
                loading={exportMutation.isPending}
                onClick={() =>
                  exportMutation.mutate(searchDto)
                }
              >
                Export to Excel
              </AppButton>
            )}

            {canWrite && (
              <AppButton
                startIcon={<Plus aria-hidden="true" />}
                href="/infra/assets/new"
              >
                Add asset
              </AppButton>
            )}
          </>
        }
      />

      <RequirePermission permission="infra.assets.read">
        <AppStack gap="lg">

          {(entities.isError ||
            categories.isError ||
            subCategories.isError) && (
              <AppAlert tone="error" live>
                Unable to load master dropdown values.
                Please refresh and try again.
              </AppAlert>
            )}

          {employees.isError && (
            <AppAlert tone="error" live>
              Unable to load employee dropdown values.
              Please refresh and try again.
            </AppAlert>
          )}

          {/* Search Filters */}

          <form onSubmit={applyFilters} noValidate>
            <AppStack gap="md">
              <AppGrid columns={12}>

                {/* General Search */}
                <AppGridItem span={3}>
                  <AppSearchInput
                    label="Search assets"
                    value={watch("search")}
                    onValueChange={(value: string) =>
                      setValue("search", value)
                    }
                  />
                </AppGridItem>

                {/* Entity */}
                <AppGridItem span={3}>
                  <AppSelect
                    label="Entity"
                    value={watch("entity")}
                    onValueChange={(value) =>
                      setValue("entity", value ?? "")
                    }
                    options={[
                      {
                        value: "",
                        label: "All entities",
                      },
                      ...entityOptions,
                    ]}
                  />
                </AppGridItem>

                {/* Category */}
                <AppGridItem span={3}>
                  <AppSelect
                    label="Category"
                    value={selectedCategory || "all"}
                    onValueChange={(value) => {
                      setValue("categoryId", value === "all" ? "" : value ?? "");

                      setValue("subCategoryId", "");
                    }}
                    options={[
                      {
                        value: "all",
                        label: "All categories",
                      },
                      ...(categories.data ?? []),
                    ]}
                  />
                </AppGridItem>

                {/* Subcategory */}
                <AppGridItem span={3}>
                  <AppSelect
                    label="Sub Category"
                    value={watch("subCategoryId") || "all"}
                    disabled={subCategories.isLoading}
                    onValueChange={(value) =>
                      setValue("subCategoryId", value === "all" ? "" : value ?? "")
                    }
                    options={[
                      {
                        value: "all",
                        label: "All subcategories",
                      },
                      ...(subCategories.data ?? []),
                    ]}
                  />
                </AppGridItem>

                {/* Status */}
                <AppGridItem span={3}>
                  <AppSelect
                    label="Status"
                    value={watch("status")}
                    onValueChange={(value) =>
                      setValue("status", value ?? "")
                    }
                    options={[
                      { value: "", label: "All statuses" },
                      { value: "InStock", label: "In stock" },
                      { value: "Assigned", label: "Assigned" },
                      { value: "InRepair", label: "In repair" },
                      { value: "Retired", label: "Retired" },
                    ]}
                  />
                </AppGridItem>

                {/* Employee Name */}
                <AppGridItem span={3}>
                  <AppSelect
                    label="Employee Name"
                    value={watch("employeeId")}
                    onValueChange={(value) =>
                      setValue("employeeId", value ?? "")
                    }
                    options={[
                      { value: "", label: "All employees" },
                      ...employeeOptions,
                    ]}
                  />
                </AppGridItem>

                {/* Service Tag */}
                <AppGridItem span={3}>
                  <FormTextField
                    control={control}
                    name="serviceTag"
                    inputType="text"
                    label="Service Tag"
                  />
                </AppGridItem>

                {/* From Date */}
                <AppGridItem span={3}>
                  <FormDateField
                    control={control}
                    name="fromDate"
                    label="From Date"
                    max={watch("toDate") ?? undefined}
                  />
                </AppGridItem>

                {/* To Date */}
                <AppGridItem span={3}>
                  <FormDateField
                    control={control}
                    name="toDate"
                    label="To Date"
                    min={watch("fromDate") ?? undefined}
                  />
                </AppGridItem>

              </AppGrid>

              {/* Search and Reset Buttons */}

              <AppStack
                direction="row"
                justify="end"
                gap="sm"
              >
                <AppButton
                  type="button"
                  variant="outline"
                  startIcon={<RotateCcw aria-hidden="true" />}
                  onClick={resetFilters}
                >
                  Reset
                </AppButton>

                <AppButton
                  type="submit"
                  startIcon={<Search aria-hidden="true" />}
                >
                  Search
                </AppButton>
              </AppStack>
            </AppStack>
          </form>

          {/* Asset Listing */}

          <DataTable<AssetListItem>
            id="infra-assets"
            label="Assets"
            itemName="assets"
            columns={columns.map((column) => ({
              ...column,
              enableSorting: false,
            }))}
            paged={paged}
            getRowId={(row) => row.assetId}
            getRowLabel={(row) => row.assetNumber}
            density="comfortable"
            emptyState={{
              title: "No assets match",
              description: "Try another search or filter.",
            }}
          />
        </AppStack>
      </RequirePermission>
    </AppPageContainer>
  );
}




