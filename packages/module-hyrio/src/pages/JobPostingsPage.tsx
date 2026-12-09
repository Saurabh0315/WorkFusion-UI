import { AppBadge, AppPageContainer, AppPageHeader, AppSearchInput, AppSelect, AppStack, FormatDataType, type AppTableColumn } from "@techraq/ui-react";
import { DataTable, RequirePermission, usePagedQuery } from "@techraq-platform/platform";
import { useSearchParams } from "react-router";
import { jobPostingStatus, type JobPostingListItem, type JobPostingStatus } from "../model";

const columns: AppTableColumn<JobPostingListItem>[] = [
  { id: "title", header: "Position", accessorKey: "title", minSize: 200 },
  { id: "code", header: "Code", accessorKey: "code", enableSorting: false },
  { id: "department", header: "Department", accessorKey: "department" },
  { id: "location", header: "Location", accessorKey: "location", enableSorting: false },
  { id: "employmentType", header: "Type", accessorKey: "employmentType", enableSorting: false },
  { id: "applicants", header: "Applicants", accessorKey: "applicants", align: "right", format: FormatDataType.Number },
  {
    id: "status",
    header: "Status",
    enableSorting: false,
    cell: ({ row }) => <AppBadge tone={jobPostingStatus[row.original.status].tone} dot>{jobPostingStatus[row.original.status].label}</AppBadge>,
  },
  { id: "postedOn", header: "Posted", accessorKey: "postedOn", format: FormatDataType.Date },
];

const filterOptions = (Object.keys(jobPostingStatus) as JobPostingStatus[]).map((s) => ({ value: s, label: jobPostingStatus[s].label }));

export function JobPostingsPage() {
  const [params, setParams] = useSearchParams();
  const filter = params.get("status") ?? undefined;
  const paged = usePagedQuery<JobPostingListItem>("hyrio-job-postings", "/hyrio/job-postings", { sort: { id: "postedOn", desc: true } }, { status: filter });
  const { state, update } = paged;

  return (
    <AppPageContainer width="wide">
      <AppPageHeader title="Job postings" subtitle="Openings advertised to candidates." />
      <RequirePermission permission="hyrio.jobpostings.read">
        <AppStack gap="md">
          <AppStack direction="row" gap="md" align="end" wrap>
            <AppSearchInput label="Search job postings" placeholder="Position, code or department" defaultValue={state.search} onSearch={(search) => update({ search, page: 1 })} width="md" />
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
          <DataTable<JobPostingListItem>
            id="hyrio-job-postings"
            label="Job postings"
            itemName="job postings"
            columns={columns}
            paged={paged}
            getRowId={(r) => r.id}
            getRowLabel={(r) => r.title}
            emptyState={{ title: "No job postings match", description: "Try another search or filter." }}
          />
        </AppStack>
      </RequirePermission>
    </AppPageContainer>
  );
}
