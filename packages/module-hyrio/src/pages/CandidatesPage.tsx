import { AppBadge, AppPageContainer, AppPageHeader, AppSearchInput, AppSelect, AppStack, FormatDataType, type AppTableColumn } from "@techraq/ui-react";
import { DataTable, RequirePermission, usePagedQuery } from "@techraq-platform/platform";
import { useSearchParams } from "react-router";
import { candidateStage, type CandidateRow, type CandidateStage } from "../model";

const columns: AppTableColumn<CandidateRow>[] = [
  { id: "fullName", header: "Candidate", accessorKey: "fullName", minSize: 200 },
  { id: "role", header: "Applied for", accessorKey: "role" },
  { id: "email", header: "Email", accessorKey: "email", enableSorting: false },
  { id: "phone", header: "Phone", accessorKey: "phone", enableSorting: false },
  {
    id: "stage",
    header: "Stage",
    enableSorting: false,
    cell: ({ row }) => <AppBadge tone={candidateStage[row.original.stage].tone} dot>{candidateStage[row.original.stage].label}</AppBadge>,
  },
  { id: "appliedOn", header: "Applied", accessorKey: "appliedOn", format: FormatDataType.Date },
];

const filterOptions = (Object.keys(candidateStage) as CandidateStage[]).map((s) => ({ value: s, label: candidateStage[s].label }));

export function CandidatesPage() {
  const [params, setParams] = useSearchParams();
  const filter = params.get("stage") ?? undefined;
  const paged = usePagedQuery<CandidateRow>("hyrio-candidates", "/hyrio/candidates", { sort: { id: "appliedOn", desc: true } }, { stage: filter });
  const { state, update } = paged;

  return (
    <AppPageContainer width="wide">
      <AppPageHeader title="Candidates" subtitle="Everyone who has applied and where they are in the process." />
      <RequirePermission permission="hyrio.candidates.read">
        <AppStack gap="md">
          <AppStack direction="row" gap="md" align="end" wrap>
            <AppSearchInput label="Search candidates" placeholder="Name, role or email" defaultValue={state.search} onSearch={(search) => update({ search, page: 1 })} width="md" />
            <AppSelect
              label="Stage"
              options={filterOptions}
              value={filter ?? null}
              placeholder="All"
              clearable
              width="sm"
              onValueChange={(value) => {
                const next = new URLSearchParams(params);
                if (value) next.set("stage", value);
                else next.delete("stage");
                next.delete("page");
                setParams(next, { replace: true });
              }}
            />
          </AppStack>
          <DataTable<CandidateRow>
            id="hyrio-candidates"
            label="Candidates"
            itemName="candidates"
            columns={columns}
            paged={paged}
            getRowId={(r) => r.id}
            getRowLabel={(r) => r.fullName}
            emptyState={{ title: "No candidates match", description: "Try another search or filter." }}
          />
        </AppStack>
      </RequirePermission>
    </AppPageContainer>
  );
}
