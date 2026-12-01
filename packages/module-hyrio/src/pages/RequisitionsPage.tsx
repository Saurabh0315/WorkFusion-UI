import { AppBadge, AppPageContainer, AppPageHeader, AppPanel, AppSearchInput, AppSelect, AppStack, AppTable, FormatDataType, type AppTableColumn } from "@techraq/ui-react";
import { RequirePermission, usePagedQuery } from "@techraq-platform/platform";
import { useSearchParams } from "react-router";
import { requisitionStatus, type RequisitionListItem, type RequisitionStatus } from "../model";

const columns: AppTableColumn<RequisitionListItem>[] = [
  { id: "title", header: "Role", accessorKey: "title", minSize: 200, getHref: (r) => `/hyrio/requisitions/${r.id}` },
  { id: "code", header: "Code", accessorKey: "code", enableSorting: false },
  { id: "department", header: "Department", accessorKey: "department" },
  { id: "hiringManager", header: "Hiring manager", accessorKey: "hiringManager", enableSorting: false },
  { id: "openings", header: "Openings", accessorKey: "openings", align: "right", enableSorting: false },
  { id: "candidateCount", header: "Candidates", accessorKey: "candidateCount", align: "right", enableSorting: false },
  { id: "interviewCount", header: "In interview", accessorKey: "interviewCount", align: "right", enableSorting: false },
  {
    id: "status",
    header: "Status",
    enableSorting: false,
    cell: ({ row }) => <AppBadge tone={requisitionStatus[row.original.status].tone} dot>{requisitionStatus[row.original.status].label}</AppBadge>,
  },
  { id: "openedOn", header: "Opened", accessorKey: "openedOn", format: FormatDataType.Date },
];

const statusOptions = (Object.keys(requisitionStatus) as RequisitionStatus[]).map((s) => ({ value: s, label: requisitionStatus[s].label }));

export function RequisitionsPage() {
  const [params, setParams] = useSearchParams();
  const status = params.get("status") ?? undefined;
  const { state, update, query, server } = usePagedQuery<RequisitionListItem>("hyrio-requisitions", "/hyrio/requisitions", { sort: { id: "openedOn", desc: true } }, { status });

  return (
    <AppPageContainer width="wide">
      <AppPageHeader title="Requisitions" subtitle="Approved openings and how far each one has got." />
      <RequirePermission permission="hyrio.requisitions.read">
        <AppStack gap="md">
          <AppStack direction="row" gap="md" align="end" wrap>
            <AppSearchInput label="Search requisitions" placeholder="Role, code or department" defaultValue={state.search} onSearch={(search) => update({ search, page: 1 })} width="md" />
            <AppSelect
              label="Status"
              options={statusOptions}
              value={status ?? null}
              placeholder="All statuses"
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
          <AppPanel flush>
            <AppTable<RequisitionListItem>
              id="requisitions"
              label="Requisitions"
              hideCaption
              columns={columns}
              data={query.data?.items ?? []}
              getRowId={(r) => r.id}
              getRowLabel={(r) => r.title}
              loading={query.isPending}
              error={query.error}
              onRetry={() => void query.refetch()}
              emptyState={{ title: "No requisitions match", description: "Try another search or status." }}
              server={server}
            />
          </AppPanel>
        </AppStack>
      </RequirePermission>
    </AppPageContainer>
  );
}
