import { AppBadge, AppPageContainer, AppPageHeader, AppSearchInput, AppSelect, AppStack, FormatDataType, type AppTableColumn } from "@techraq/ui-react";
import { DataTable, RequirePermission, usePagedQuery } from "@techraq-platform/platform";
import { useSearchParams } from "react-router";
import { interviewStatus, type InterviewListItem, type InterviewStatus } from "../model";

const columns: AppTableColumn<InterviewListItem>[] = [
  { id: "candidate", header: "Candidate", accessorKey: "candidate", minSize: 180 },
  { id: "role", header: "Role", accessorKey: "role" },
  { id: "round", header: "Round", accessorKey: "round", enableSorting: false },
  { id: "interviewer", header: "Interviewer", accessorKey: "interviewer", enableSorting: false },
  { id: "mode", header: "Mode", accessorKey: "mode", enableSorting: false },
  { id: "scheduledAt", header: "When", accessorKey: "scheduledAt", format: FormatDataType.DateTime },
  {
    id: "status",
    header: "Status",
    enableSorting: false,
    cell: ({ row }) => <AppBadge tone={interviewStatus[row.original.status].tone} dot>{interviewStatus[row.original.status].label}</AppBadge>,
  },
];

const filterOptions = (Object.keys(interviewStatus) as InterviewStatus[]).map((s) => ({ value: s, label: interviewStatus[s].label }));

export function InterviewsPage() {
  const [params, setParams] = useSearchParams();
  const filter = params.get("status") ?? undefined;
  const paged = usePagedQuery<InterviewListItem>("hyrio-interviews", "/hyrio/interviews", { sort: { id: "scheduledAt", desc: true } }, { status: filter });
  const { state, update } = paged;

  return (
    <AppPageContainer width="wide">
      <AppPageHeader title="Interviews" subtitle="Scheduled and past interviews." />
      <RequirePermission permission="hyrio.interviews.read">
        <AppStack gap="md">
          <AppStack direction="row" gap="md" align="end" wrap>
            <AppSearchInput label="Search interviews" placeholder="Candidate, role or interviewer" defaultValue={state.search} onSearch={(search) => update({ search, page: 1 })} width="md" />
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
          <DataTable<InterviewListItem>
            id="hyrio-interviews"
            label="Interviews"
            itemName="interviews"
            columns={columns}
            paged={paged}
            getRowId={(r) => r.id}
            getRowLabel={(r) => `${r.candidate}, ${r.round}`}
            emptyState={{ title: "No interviews match", description: "Try another search or filter." }}
          />
        </AppStack>
      </RequirePermission>
    </AppPageContainer>
  );
}
