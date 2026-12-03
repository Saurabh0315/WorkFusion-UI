import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AppBadge,
  AppButton,
  AppDatePicker,
  AppDialogForm,
  AppFormField,
  AppGrid,
  AppNumberInput,
  AppPageContainer,
  AppPageHeader,
  AppPanel,
  AppSearchInput,
  AppSelect,
  AppStack,
  AppStatTile,
  AppTable,
  AppTextBox,
  FormatDataType,
  useAppForm,
  useConfirm,
  useUiTime,
  useUiToast,
  type AppTableColumn,
} from "@techraq/ui-react";
import { api, ApiError, RequirePermission, useHasPermission, usePagedQuery } from "@techraq-platform/platform";
import { Plus } from "lucide-react";
import { useState } from "react";
import { useSearchParams } from "react-router";
import { z } from "zod";

type AssetStatus = "InStock" | "Assigned" | "InRepair" | "Retired";
type AssetCategory = "Laptop" | "Monitor" | "Phone" | "Accessory" | "SoftwareLicense" | "Server";

interface AssetListItem {
  id: string;
  tag: string;
  name: string;
  category: AssetCategory;
  serialNumber: string | null;
  status: AssetStatus;
  assignedEmployeeId: string | null;
  assignedTo: string | null;
  assignedOn: string | null;
  purchasedOn: string;
  cost: number;
}

interface AssetSummary {
  total: number;
  inStock: number;
  assigned: number;
  inRepair: number;
  totalCost: number;
}

const statusMeta: Record<AssetStatus, { label: string; tone: "ok" | "info" | "warn" | "mute" }> = {
  InStock: { label: "In stock", tone: "ok" },
  Assigned: { label: "Assigned", tone: "info" },
  InRepair: { label: "In repair", tone: "warn" },
  Retired: { label: "Retired", tone: "mute" },
};

const categoryLabel: Record<AssetCategory, string> = {
  Laptop: "Laptop",
  Monitor: "Monitor",
  Phone: "Phone",
  Accessory: "Accessory",
  SoftwareLicense: "Software licence",
  Server: "Server",
};

const inr = (value: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", notation: "compact", maximumFractionDigits: 1 }).format(value);

/** Asset Management: the register, who holds what, and returning an asset to stock. */
export function AssetsPage() {
  const [params, setParams] = useSearchParams();
  const status = params.get("status") ?? undefined;
  const category = params.get("category") ?? undefined;
  const canWrite = useHasPermission("infra.assets.write");
  const [adding, setAdding] = useState(false);
  const toast = useUiToast();
  const confirm = useConfirm();
  const queryClient = useQueryClient();
  const summary = useQuery({ queryKey: ["infra-assets-summary"], queryFn: ({ signal }) => api.get<AssetSummary>("/infra/assets/summary", signal) });
  const { state, update, query, server } = usePagedQuery<AssetListItem>("infra-assets", "/infra/assets", { sort: { id: "tag", desc: false } }, { status, category });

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
    { id: "name", header: "Asset", accessorKey: "name", minSize: 180 },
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
            <AppButton startIcon={<Plus aria-hidden />} onClick={() => setAdding(true)}>
              Add asset
            </AppButton>
          ) : null
        }
      />
      {canWrite ? <AddAssetDialog open={adding} onOpenChange={setAdding} /> : null}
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
          <AppPanel flush>
            <AppTable<AssetListItem>
              id="assets"
              label="Assets"
              hideCaption
              columns={columns}
              data={query.data?.items ?? []}
              getRowId={(a) => a.id}
              getRowLabel={(a) => `${a.tag} ${a.name}`}
              loading={query.isPending}
              error={query.error}
              onRetry={() => void query.refetch()}
              emptyState={{ title: "No assets match", description: "Try another search or filter." }}
              server={server}
            />
          </AppPanel>
        </AppStack>
      </RequirePermission>
    </AppPageContainer>
  );
}

const categories = ["Laptop", "Monitor", "Phone", "Accessory", "SoftwareLicense", "Server"] as const satisfies readonly AssetCategory[];

// The same rules as the API's AssetService.CreateAsync. These give instant feedback; the server is the gate.
const newAssetSchema = z.object({
  tag: z.string().trim().min(1, "Tag: enter a tag, for example LAP-0042.").max(30, "Tag: at most 30 characters."),
  name: z.string().trim().min(1, "Name: enter the asset's name.").max(200, "Name: at most 200 characters."),
  category: z.enum(categories, { error: "Category: choose one from the list." }),
  serialNumber: z.string().trim().max(100, "Serial number: at most 100 characters."),
  purchasedOn: z.string().nullable().refine((v) => Boolean(v), "Purchased on: choose a date."),
  cost: z.number().nullable().refine((v) => v !== null && v >= 0, "Cost: enter 0 or more."),
});
type NewAsset = z.infer<typeof newAssetSchema>;

/** "Add asset": a dialog form that registers a new asset in stock (POST /api/infra/assets). */
function AddAssetDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const toast = useUiToast();
  const queryClient = useQueryClient();
  const { today } = useUiTime();

  const form = useAppForm<NewAsset>({
    id: "new-asset",
    schema: newAssetSchema,
    defaultValues: { tag: "", name: "", category: "Laptop", serialNumber: "", purchasedOn: today(), cost: null },
    resetOnSuccess: "defaults",
    // A rejected promise (ApiError with status 400 and errors) puts the server's messages under the fields.
    onSubmit: async (values) => {
      await api.post<{ id: string }>("/infra/assets", { ...values, serialNumber: values.serialNumber || null });
      toast.success(`${values.tag.trim().toUpperCase()} added to the register`);
      void queryClient.invalidateQueries({ queryKey: ["infra-assets"] });
      void queryClient.invalidateQueries({ queryKey: ["infra-assets-summary"] });
    },
  });

  return (
    <AppDialogForm form={form} open={open} onOpenChange={onOpenChange} title="Add asset" description="The asset starts in stock, unassigned." submitLabel="Add asset">
      <AppFormField size={6}>
        <AppTextBox {...form.field.text("tag")} inputType="text" label="Tag" helperText="For example LAP-0042" required />
      </AppFormField>
      <AppFormField size={6}>
        <AppSelect {...form.field.select("category")} label="Category" options={categories.map((c) => ({ value: c, label: categoryLabel[c] }))} required />
      </AppFormField>
      <AppFormField size={12}>
        <AppTextBox {...form.field.text("name")} inputType="text" label="Name" required />
      </AppFormField>
      <AppFormField size={12}>
        <AppTextBox {...form.field.text("serialNumber")} inputType="text" label="Serial number" />
      </AppFormField>
      <AppFormField size={6}>
        <AppDatePicker {...form.field.date("purchasedOn")} label="Purchased on" max={today()} required />
      </AppFormField>
      <AppFormField size={6}>
        <AppNumberInput {...form.field.number("cost")} label="Cost (INR)" min={0} step={1} required />
      </AppFormField>
    </AppDialogForm>
  );
}
