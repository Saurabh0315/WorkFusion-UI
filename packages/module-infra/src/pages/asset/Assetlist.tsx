import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AppBadge,
  AppButton,
  AppGrid,
  AppPageContainer,
  AppPageHeader,
  AppSearchInput,
  AppSelect,
  AppStack,
  AppStatTile,
  AppText,
  FormatDataType,
  useConfirm,
  useUiToast,
  type AppTableColumn,
} from "@techraq/ui-react";
import { api, ApiError, DataTable, RequirePermission, useHasPermission, usePagedQuery } from "@techraq-platform/platform";
import { Plus } from "lucide-react";
import { useSearchParams } from "react-router";
import { categoryLabel, inr, statusMeta, type AssetCategory, type AssetListItem, type AssetStatus, type AssetSummary } from "../../model";

/** Asset Management: the register, who holds what, and returning an asset to stock. */
export function AssetsPage() {
  const [params, setParams] = useSearchParams();
  const status = params.get("status") ?? undefined;
  const category = params.get("category") ?? undefined;
  const canWrite = useHasPermission("infra.assets.write");
  const toast = useUiToast();
  const confirm = useConfirm();
  const queryClient = useQueryClient();
  const summary = useQuery({ queryKey: ["infra-assets-summary"], queryFn: ({ signal }) => api.get<AssetSummary>("/infra/assets/summary", signal) });
  const paged = usePagedQuery<AssetListItem>("infra-assets", "/infra/assets", { sort: { id: "tag", desc: false } }, { status, category });

  const { state, update } = paged;

  const returnAsset = useMutation({
    mutationFn: (asset: AssetListItem) => api.post<void>(`/infra/assets/${asset.id}/return`, {}),
    onSuccess: (_, asset) => {
      toast.success(`${asset.tag} is back in stock`);
      void queryClient.invalidateQueries({ queryKey: ["infra-assets"] });
      void queryClient.invalidateQueries({ queryKey: ["infra-assets-summary"] });
    },
    onError: (error) => toast.error(error instanceof ApiError && error.detail ? error.detail : "Couldn't return the asset."),
  });

  const setFilter = (name: string, value: string | null) => {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value);
    else next.delete(name);
    next.delete("page");
    setParams(next, { replace: true });
  };

  const columns: AppTableColumn<AssetListItem>[] = [
    { id: "tag", header: "Tag", accessorKey: "tag" },
    { id: "name", header: "Asset", accessorKey: "name", minSize: 180, cell: ({ row }) => <AppText variant="strong">{row.original.name}</AppText> },
    { id: "category", header: "Category", enableSorting: false, cell: ({ row }) => categoryLabel[row.original.category] },
    { id: "status", header: "Status", enableSorting: false, cell: ({ row }) => <AppBadge tone={statusMeta[row.original.status].tone} dot>{statusMeta[row.original.status].label}</AppBadge> },
    { id: "assignedTo", header: "Assigned to", accessorKey: "assignedTo" },
    { id: "purchasedOn", header: "Purchased", accessorKey: "purchasedOn", format: FormatDataType.Date },
    { id: "cost", header: "Cost", enableSorting: false, align: "right", cell: ({ row }) => inr(row.original.cost) },
    {
      id: "actions",
      header: "Actions",
      enableSorting: false,
      cell: ({ row }) =>
        canWrite && row.original.status === "Assigned" ? (
          <AppButton
            size="sm"
            variant="ghost"
            loading={returnAsset.isPending && returnAsset.variables?.id === row.original.id}
            onClick={async () => {
              const ok = await confirm({ title: `Return ${row.original.tag} to stock?`, message: `${row.original.assignedTo ?? "The holder"} will no longer have it assigned.`, confirmLabel: "Return" });
              if (ok) returnAsset.mutate(row.original);
            }}
          >
            Return
          </AppButton>
        ) : null,
    },
  ];

  return (
    <AppPageContainer width="wide">
      <AppPageHeader
        title="Assets"
        subtitle="Company equipment and licences, and who holds them."
        actions={
          canWrite ? (
            <AppButton startIcon={<Plus aria-hidden />} href="/infra/assets/new">
              Add asset
            </AppButton>
          ) : null
        }
      />
      <RequirePermission permission="infra.assets.read">
        <AppStack gap="lg">
          <AppGrid columns={{ base: 1, md: 2, xl: 4 }}>
            <AppStatTile label="Assets in use" value={summary.data?.total ?? 0} loading={summary.isPending} error={summary.error} onRetry={() => void summary.refetch()} density="compact" />
            <AppStatTile label="In stock" value={summary.data?.inStock ?? 0} loading={summary.isPending} density="compact" />
            <AppStatTile label="Assigned" value={summary.data?.assigned ?? 0} loading={summary.isPending} density="compact" />
            <AppStatTile label="Total value" value={summary.data ? inr(summary.data.totalCost) : "–"} loading={summary.isPending} density="compact" />
          </AppGrid>
          <AppStack direction="row" gap="md" align="end" wrap>
            <AppSearchInput label="Search assets" placeholder="Tag, name or holder" defaultValue={state.search} onSearch={(search) => update({ search, page: 1 })} width="md" />
            <AppSelect label="Status" width="sm" clearable placeholder="All statuses" value={status ?? null} options={(Object.keys(statusMeta) as AssetStatus[]).map((s) => ({ value: s, label: statusMeta[s].label }))} onValueChange={(v) => setFilter("status", v)} />
            <AppSelect label="Category" width="sm" clearable placeholder="All categories" value={category ?? null} options={(Object.keys(categoryLabel) as AssetCategory[]).map((c) => ({ value: c, label: categoryLabel[c] }))} onValueChange={(v) => setFilter("category", v)} />
          </AppStack>
          <DataTable<AssetListItem>
            id="assets"
            label="Assets"
            itemName="assets"
            columns={columns}
            paged={paged}
            getRowId={(a) => a.id}
            getRowLabel={(a) => `${a.tag} ${a.name}`}
            emptyState={{ title: "No assets match", description: "Try another search or filter." }}
          />
        </AppStack>
      </RequirePermission>
    </AppPageContainer>
  );
}
