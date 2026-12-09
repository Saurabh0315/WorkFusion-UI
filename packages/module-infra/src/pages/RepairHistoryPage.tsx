import { AppBadge, AppPageContainer, AppPageHeader, AppSearchInput, AppSelect, AppStack, FormatDataType, type AppTableColumn } from "@techraq/ui-react";
import { DataTable, RequirePermission, usePagedQuery } from "@techraq-platform/platform";
import { useSearchParams } from "react-router";
import { inr, repairStatus, type RepairListItem, type RepairStatus } from "../model";

const columns: AppTableColumn<RepairListItem>[] = [
  { id: "assetTag", header: "Asset", accessorKey: "assetTag", minSize: 130 },
  { id: "assetName", header: "Name", accessorKey: "assetName", minSize: 180 },
  { id: "issue", header: "Issue", accessorKey: "issue", enableSorting: false, minSize: 180 },
  { id: "vendor", header: "Vendor", accessorKey: "vendor", enableSorting: false },
  { id: "sentOn", header: "Sent", accessorKey: "sentOn", format: FormatDataType.Date },
  { id: "returnedOn", header: "Returned", accessorKey: "returnedOn", format: FormatDataType.Date },
  { id: "cost", header: "Cost", accessorKey: "cost", align: "right", cell: ({ row }) => inr(row.original.cost) },
  {
    id: "status",
    header: "Status",
    enableSorting: false,
    cell: ({ row }) => <AppBadge tone={repairStatus[row.original.status].tone} dot>{repairStatus[row.original.status].label}</AppBadge>,
  },
];

const filterOptions = (Object.keys(repairStatus) as RepairStatus[]).map((s) => ({ value: s, label: repairStatus[s].label }));

export function RepairHistoryPage() {
  const [params, setParams] = useSearchParams();
  const filter = params.get("status") ?? undefined;
  const paged = usePagedQuery<RepairListItem>("infra-repairs", "/infra/repairs", { sort: { id: "sentOn", desc: true } }, { status: filter });
  const { state, update } = paged;

  return (
    <AppPageContainer width="wide">
      <AppPageHeader title="Repair history" subtitle="Every asset sent for repair, with the vendor and the cost." />
      <RequirePermission permission="infra.repairs.read">
        <AppStack gap="md">
          <AppStack direction="row" gap="md" align="end" wrap>
            <AppSearchInput label="Search repairs" placeholder="Tag, name, issue or vendor" defaultValue={state.search} onSearch={(search) => update({ search, page: 1 })} width="md" />
            <AppSelect
              label="Status"
              options={filterOptions}
              value={filter ?? null}
              placeholder="All"
              clearable
              width="sm"
              onValueChange={(value) => {
                const next = new URLSearchParams(params);
                if (value) next.set("status", value);
                else next.delete("status");
                next.delete("page");
                setParams(next, { replace: true });
              }}
            />
          </AppStack>
          <DataTable<RepairListItem>
            id="infra-repairs"
            label="Repair history"
            itemName="repairs"
            columns={columns}
            paged={paged}
            getRowId={(r) => r.id}
            getRowLabel={(r) => `${r.assetTag}, ${r.issue}`}
            emptyState={{ title: "No repairs match", description: "Try another search or filter." }}
          />
        </AppStack>
      </RequirePermission>
    </AppPageContainer>
  );
}
