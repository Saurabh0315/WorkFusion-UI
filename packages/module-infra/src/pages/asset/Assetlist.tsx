import { Plus, Pencil, Trash2 } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router";
import {
  AppButton,
  AppPageContainer,
  AppPageHeader,
  AppStack,
  AppBadge,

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
} from "@techraq-platform/platform";
import { ApiError, useHasPermission, RequirePermission } from "@techraq-platform/platform";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getAllAssetsSearched, deleteAsset, type AssetListSearchDTO } from "@techraq-platform/platform";
import type { AssetListItem } from "../../model";
import { statusMeta, categoryLabel, categories } from "../../model";

/** Asset Management: the register, who holds what, and returning an asset to stock. */
export function AssetsPage() {
  const [params, setParams] = useSearchParams();
  const status = params.get("status") ?? "";
  const category = params.get("category") ?? "";
  const page = Number(params.get("page") ?? 1);
  const pageSize = Number(params.get("pageSize") ?? 10);
  const search = params.get("search") ?? "";

  const canWrite = useHasPermission("infra.assets.write");
  const toast = useUiToast();
  const confirm = useConfirm();
  const queryClient = useQueryClient();

  const searchDto: AssetListSearchDTO = {
    pageNumber: page,
    pageSize,
    searchText: search,
    entity: "",
    assetCategory: category,
    subCategory: "",
    manufacturer: "",
    status,
    isExport: false,
  };

  const query = useQuery({
    queryKey: ["infra-assets", page, pageSize, search, status, category],
    queryFn: ({ signal }) => getAllAssetsSearched<AssetListItem>(searchDto, signal),
    placeholderData: keepPreviousData,
  });

  const updateParams = (updates: Record<string, string | undefined>) => {
    const next = new URLSearchParams(params);
    Object.entries(updates).forEach(([key, value]) => {
      if (value) next.set(key, value);
      else next.delete(key);
    });
    setParams(next, { replace: true });
  };

  const deleteAssetMutation = useMutation({
    mutationFn: (assetId: string) => deleteAsset(assetId),
    onSuccess: () => {
      toast.success("Asset deleted successfully");
      void queryClient.invalidateQueries({ queryKey: ["infra-assets"] });
    },
    onError: (error) =>
      toast.error(
        error instanceof ApiError && error.detail
          ? error.detail
          : "Couldn't delete the asset."
      ),
  });

  const columns: AppTableColumn<AssetListItem>[] = [
    { id: "assetNumber", header: "Asset #", accessorKey: "assetNumber", size: 140, minSize: 100 },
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
        "—",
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
          ? new Date(row.original.dateOfPurchase).toLocaleDateString()
          : "—",
    },
    {
      id: "status",
      header: "Status",
      enableSorting: false,
      size: 120,
      minSize: 100,
      cell: ({ row }) => (
        <AppBadge tone={statusMeta[row.original.status].tone} dot>
          {statusMeta[row.original.status].label}
        </AppBadge>
      ),
    },
    // Keep this column LAST in the array so it renders at the far right.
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
                ariaLabel={`Edit asset ${row.original.assetNumber}`}
              >
                <Pencil aria-hidden="true" />
              </AppButton>
            </AppTooltip>
            <AppTooltip content="Delete">
              <AppButton
                size="sm"
                variant="ghost"
                ariaLabel={`Delete asset ${row.original.assetNumber}`}
                loading={
                  deleteAssetMutation.isPending &&
                  deleteAssetMutation.variables === row.original.assetId
                }
                onClick={async () => {
                  const ok = await confirm({
                    title: `Delete ${row.original.assetNumber}?`,
                    message: "This action cannot be undone.",
                    confirmLabel: "Delete",
                  });
                  if (ok) deleteAssetMutation.mutate(row.original.assetId);
                }}
              >
                <Trash2 aria-hidden="true" />
              </AppButton>
            </AppTooltip>
          </AppStack>
        ) : null,
    },
  ];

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
      ReturnType<typeof usePagedQuery<AssetListItem>>["query"],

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
  return (
    <AppPageContainer width="wide">
      <AppPageHeader
        title="Assets"
        subtitle="Company equipment and licences, and who holds them."
        actions={
          canWrite ? (
            <AppButton startIcon={<Plus aria-hidden="true" />} href="/infra/assets/new">
              Add asset
            </AppButton>
          ) : null
        }
      />
      <RequirePermission permission="infra.assets.read">
        <AppStack gap="lg">
          <AppStack direction="row" gap="md">
            <AppSearchInput
              label="Search assets"
              value={search}
              onValueChange={(value: string) =>
                updateParams({ search: value, page: undefined })
              }
            />
            <AppSelect
              label="Status"
              value={status}
              onValueChange={(value: string | null) =>
                updateParams({
                  status: value ?? undefined,
                  page: undefined,
                })
              }
              options={[
                { value: "", label: "All statuses" },
                { value: "InStock", label: "In stock" },
                { value: "Assigned", label: "Assigned" },
                { value: "InRepair", label: "In repair" },
                { value: "Retired", label: "Retired" },
              ]}
            />
            <AppSelect
              label="Category"
              value={category}
              onValueChange={(value: string | null) =>
                updateParams({
                  category: value ?? undefined,
                  page: undefined,
                })
              }
              options={[
                { value: "", label: "All categories" },
                ...categories.map((cat) => ({
                  value: cat,
                  label: categoryLabel[cat],
                })),
              ]}
            />
          </AppStack>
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
