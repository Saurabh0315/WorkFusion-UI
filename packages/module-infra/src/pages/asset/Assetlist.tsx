import { Plus } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router";
import {
  AppButton,
  AppPageContainer,
  AppPageHeader,
  AppStack,
  AppBadge,
  AppText,
  AppTable,
  type AppTableColumn,
  AppSearchInput,
  AppSelect,
  useConfirm,
  useUiToast,
} from "@techraq/ui-react";
import { ApiError, returnAssetToStock, useHasPermission, RequirePermission } from "@techraq-platform/platform";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getAllAssetsSearched, type AssetListSearchDTO } from "@techraq-platform/platform";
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

  const returnAsset = useMutation({
    mutationFn: (asset: AssetListItem) => returnAssetToStock(asset.id),
    onSuccess: (_, asset) => {
      toast.success(`${asset.assetNumber} is back in stock`);
      void queryClient.invalidateQueries({ queryKey: ["infra-assets"] });
    },
    onError: (error) => toast.error(error instanceof ApiError && error.detail ? error.detail : "Couldn't return the asset."),
  });

  const columns: AppTableColumn<AssetListItem>[] = [
    { id: "assetNumber", header: "Asset #", accessorKey: "assetNumber" },
    { 
      id: "entity", 
      header: "Entity", 
      accessorKey: "entity" 
    },
    { 
      id: "assetCategory", 
      header: "Asset Category", 
      enableSorting: false, 
      cell: ({ row }) => categoryLabel[row.original.assetCategory] 
    },
    { 
      id: "subCategory", 
      header: "Sub Category", 
      accessorKey: "subCategory" 
    },
    { 
      id: "manufacturer", 
      header: "Manufacture", 
      accessorKey: "manufacturer" 
    },
    { 
      id: "dateOfPurchase", 
      header: "DOP", 
      accessorKey: "dateOfPurchase",
      cell: ({ row }) => new Date(row.original.dateOfPurchase).toLocaleDateString()
    },
    // { 
    //   id: "warranty", 
    //   header: "Warranty", 
    //   accessorKey: "warranty",
    //   cell: ({ row }) => row.original.warranty ? new Date(row.original.warranty).toLocaleDateString() : "—"
    // },
    { 
      id: "status", 
      header: "Status", 
      enableSorting: false, 
      cell: ({ row }) => (
        <AppBadge tone={statusMeta[row.original.status].tone} dot>
          {statusMeta[row.original.status].label}
        </AppBadge>
      ) 
    },
    // { 
    //   id: "aging", 
    //   header: "Ageing", 
    //   accessorKey: "aging",
    //   align: "right",
    //   cell: ({ row }) => row.original.aging ? `${row.original.aging} days` : "—"
    // },
    {
      id: "actions",
      header: "Actions",
      enableSorting: false,
      hideHeader: true,
      cell: ({ row }) =>
        canWrite && row.original.status === "Assigned" ? (
          <AppButton
            size="sm"
            variant="ghost"
            loading={returnAsset.isPending && returnAsset.variables?.id === row.original.id}
            onClick={async () => {
              const ok = await confirm({ 
                title: `Return ${row.original.assetNumber} to stock?`, 
                message: `This asset will no longer be assigned.`, 
                confirmLabel: "Return" 
              });
              if (ok) returnAsset.mutate(row.original);
            }}
          >
            Return
          </AppButton>
        ) : null,
    },
  ];

  const server = {
    totalCount: query.data?.totalCount ?? 0,
    page,
    pageSize,
    stale: query.isPlaceholderData,
    onPageChange: (newPage: number) => updateParams({ page: String(newPage) }),
    onPageSizeChange: (newPageSize: number) => updateParams({ pageSize: String(newPageSize), page: undefined }),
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
              onValueChange={(value: string) => updateParams({ search: value, page: undefined })}
            />
            <AppSelect
              label="Status"
              value={status}
              onValueChange={(value: string | null) => updateParams({ status: value ?? undefined, page: undefined })}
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
              onValueChange={(value: string | null) => updateParams({ category: value ?? undefined, page: undefined })}
              options={[
                { value: "", label: "All categories" },
                ...categories.map((cat) => ({ value: cat, label: categoryLabel[cat] })),
              ]}
            />
          </AppStack>
          <AppTable<AssetListItem>
            id="assets"
            label="Assets"
            columns={columns}
            server={server}
            data={query.data?.items ?? []}
            loading={query.isLoading}
            getRowId={(row) => row.id}
            emptyState={{ title: "No assets match", description: "Try another search or filter." }}
          />
        </AppStack>
      </RequirePermission>
    </AppPageContainer>
  );
}