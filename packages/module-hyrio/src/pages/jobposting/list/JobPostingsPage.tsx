import { AppBadge, AppButton, AppPageContainer, AppPageHeader, AppPagination, AppPanel, AppSearchInput, AppStack, AppTable, AppText, FormatDataType, type AppTableColumn, type AppTableExpandedState } from "@techraq/ui-react";
import { tableColumns, tableExpansion } from "@techraq/ui-react/table-features";
import { appToast, ConfirmDialog, deleteJobPosting, emptyJobPostingSearch, getJobPostingsList, RequirePermission, useHasPermission, type SearchJobPostingDto } from "@techraq-platform/platform";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Copy, Eye, Filter, SquarePen, Trash2 } from "lucide-react";
import { useState } from "react";
import { jobPostingStatus, type JobPostingListItem, type JobPostingStatus } from "../../../model";
import { activeJobFilterCount, JobPostingFilters } from "./JobPostingFilters";

const rowId = (r: JobPostingListItem) => String(r.entityId ?? r.jobCode ?? r.jobTitle);

/** The API sends the status name from the database; unknown names get a neutral badge. */
function StatusBadge({ status }: { status?: string | null }) {
  if (!status) return null;
  const known = jobPostingStatus[status as JobPostingStatus];
  return (
    <AppBadge tone={known?.tone ?? "mute"} dot>
      {known?.label ?? status}
    </AppBadge>
  );
}

/** The sub row under an expanded job: its interview pipeline counts. */
function PipelineDetail({ job }: { job: JobPostingListItem }) {
  const p = job.pipelineSummary;
  if (!p) return <AppText variant="muted">No interview pipeline for this job yet.</AppText>;
  return (
    <AppStack direction="row" gap="sm" align="center" wrap>
      <AppText variant="strong">Interview Pipeline</AppText>
      <AppBadge tone="info">Shortlisted {p.shortlisted}</AppBadge>
      <AppBadge tone="accent">In progress {p.inProgress}</AppBadge>
      <AppBadge tone="warn">On hold {p.onHold}</AppBadge>
      <AppBadge tone="ok">Selected {p.selected}</AppBadge>
      <AppBadge tone="bad">Rejected {p.rejected}</AppBadge>
      <AppButton iconOnly size="sm" variant="ghost" ariaLabel={`View interview pipeline for ${job.jobTitle}`} href={`/hyrio/job-postings/${job.entityId}/interview-pipeline`}>
        <Eye aria-hidden="true" />
      </AppButton>
    </AppStack>
  );
}

const features = { columns: tableColumns({ resizing: true }), expansion: tableExpansion<JobPostingListItem>({ renderDetail: (job) => <PipelineDetail job={job} />, expandAll: false }) };

/** Job postings: filters, the list with an expandable interview pipeline per job, and clone / edit / delete / add. */
export function JobPostingsPage() {
  const canWrite = useHasPermission("hyrio.jobpostings.write");
  const queryClient = useQueryClient();
  const [search, setSearch] = useState<SearchJobPostingDto>(emptyJobPostingSearch);
  const [expanded, setExpanded] = useState<AppTableExpandedState>({});
  const [deleting, setDeleting] = useState<JobPostingListItem | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const jobs = useQuery({
    queryKey: ["hyrio-job-postings", search],
    queryFn: () => getJobPostingsList<JobPostingListItem>(search),
  });

  // The search box has its own field above the table, so the Filters button counts only the other filters.
  const count = activeJobFilterCount(search);
  const applyFilters = (next: SearchJobPostingDto) => {
    setPage(1);
    setSearch({ ...next, pageNumber: 1 });
  };

  // The API returns every match, so the page is cut here; the footer reads and works like the one in the candidate list.
  const all = jobs.data ?? [];
  const total = all.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.min(page, pageCount);
  const from = total === 0 ? 0 : (current - 1) * pageSize + 1;
  const to = Math.min(current * pageSize, total);
  const rows = all.slice(from - 1 < 0 ? 0 : from - 1, to);

  // A click anywhere on a row opens or closes its sub row (the expand arrow does the same, also by keyboard).
  const toggleRow = (job: JobPostingListItem) =>
    setExpanded((current) => {
      const open = current === true ? Object.fromEntries((jobs.data ?? []).map((j) => [rowId(j), true])) : { ...current };
      const id = rowId(job);
      open[id] = !open[id];
      return open;
    });

  const columns: AppTableColumn<JobPostingListItem>[] = [
    { id: "jobCode", header: "Job Code", accessorKey: "jobCode", minSize: 130 },
    { id: "jobTitle", header: "Job Title", accessorKey: "jobTitle", minSize: 180 },
    { id: "projectName", header: "Project Name", accessorKey: "projectName", minSize: 160 },
    { id: "clientName", header: "Client Name", accessorKey: "clientName", minSize: 160 },
    { id: "primarySkillName", header: "Primary Skills", accessorKey: "primarySkillName", minSize: 200, enableSorting: false },
    { id: "requiredExperience", header: "Exp (yrs)", accessorKey: "requiredExperience", align: "right", format: FormatDataType.Number },
    { id: "numberOfPositions", header: "No. of Positions", accessorKey: "numberOfPositions", align: "right", format: FormatDataType.Number },
    { id: "status", header: "Job Post Status", enableSorting: false, minSize: 140, cell: ({ row }) => <StatusBadge status={row.original.jobPostWfStatusType} /> },
    ...(canWrite
      ? [
          {
            id: "actions",
            header: "Actions",
            enableSorting: false,
            align: "center",
            size: 140,
            minSize: 140,
            maxSize: 140,
            cell: ({ row }) => (
              <div className="flex items-center justify-center gap-0.5 [--tr-button-height:2rem]">
                <AppButton iconOnly size="sm" variant="ghost" ariaLabel={`Clone ${row.original.jobTitle}`} href={`/hyrio/job-postings/new?clone=${row.original.entityId}`}>
                  <Copy aria-hidden="true" />
                </AppButton>
                <AppButton iconOnly size="sm" variant="ghost" ariaLabel={`Edit ${row.original.jobTitle}`} href={`/hyrio/job-postings/${row.original.entityId}/edit`}>
                  <SquarePen aria-hidden="true" />
                </AppButton>
                <AppButton iconOnly size="sm" variant="ghost" ariaLabel={`View suitable candidates for ${row.original.jobTitle}`} href={`/hyrio/job-postings/${row.original.entityId}/candidates`}>
                  <Eye aria-hidden="true" />
                </AppButton>
                <AppButton iconOnly size="sm" variant="ghost" ariaLabel={`Delete ${row.original.jobTitle}`} onClick={() => setDeleting(row.original)}>
                  <Trash2 aria-hidden="true" />
                </AppButton>
              </div>
            ),
          } satisfies AppTableColumn<JobPostingListItem>,
        ]
      : []),
  ];

  return (
    <AppPageContainer width="wide">
      <AppPageHeader
        title="Job Postings"
        subtitle={jobs.data ? `${jobs.data.length} job postings` : undefined}
        actions={
          canWrite ? (
            <AppButton href="/hyrio/job-postings/new" startIcon={<span aria-hidden="true">+</span>}>
              Add Job Post
            </AppButton>
          ) : undefined
        }
      />
      <RequirePermission permission="hyrio.jobpostings.read">
        <AppStack gap="md">
          <AppStack direction="row" gap="sm" align="center" wrap>
            <AppSearchInput label="Search job postings" hideLabel placeholder="Search by job title, code or client" defaultValue={search.searchField} onSearch={(searchField) => applyFilters({ ...search, searchField })} width="md" />
            <AppButton variant="outline" startIcon={<Filter aria-hidden="true" />} badgeCount={count || undefined} onClick={() => setFiltersOpen(true)}>
              {count ? `Filters · ${count}` : "Filters"}
            </AppButton>
            {count ? (
              <AppButton variant="ghost" onClick={() => applyFilters({ ...emptyJobPostingSearch, searchField: search.searchField })}>
                Clear all
              </AppButton>
            ) : null}
          </AppStack>
          <AppPanel flush>
            <AppTable<JobPostingListItem>
              id="hyrio-job-postings"
              label="Job postings"
              hideCaption
              columns={columns}
              data={rows}
              enablePagination={false}
              getRowId={rowId}
              getRowLabel={(r) => r.jobTitle}
              density="comfortable"
              loading={jobs.isPending}
              error={jobs.error}
              onRetry={() => void jobs.refetch()}
              emptyState={{ title: "No job postings match", description: "Try another search or clear the filters." }}
              features={features}
              initialState={{ columnPinning: { right: ["actions"] } }}
              state={{ expanded }}
              onStateChange={(s) => setExpanded(s.expanded)}
              onRowClick={toggleRow}
              rowKeyboardPathProvided
            />
            {total > 0 ? (
              <div className="border-t border-border bg-(--tr-surface-muted) px-4 py-2.5 [--tr-button-height:2rem] [--tr-control-height:2rem] [--tr-control-padding-x:0.625rem]">
                <AppStack direction="row" justify="between" align="center" wrap gap="md">
                  <AppText variant="muted">
                    Showing {from}–{to} of {total.toLocaleString()} job postings
                  </AppText>
                  <AppPagination
                    id="hyrio-job-postings-pager"
                    label="Job postings pages"
                    page={current}
                    pageCount={pageCount}
                    onPageChange={setPage}
                    pageSize={pageSize}
                    pageSizeOptions={[10, 25, 50]}
                    onPageSizeChange={(size) => {
                      setPageSize(size);
                      setPage(1);
                    }}
                    pageSizeLabel="Rows per page"
                    siblingCount={1}
                    boundaryCount={1}
                  />
                </AppStack>
              </div>
            ) : null}
          </AppPanel>
        </AppStack>
      </RequirePermission>
      <JobPostingFilters open={filtersOpen} onOpenChange={setFiltersOpen} values={search} onApply={applyFilters} />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Delete ${deleting?.jobTitle ?? "this job post"}?`}
        message="This job post will be removed. This cannot be undone."
        tone="danger"
        confirmLabel="Delete"
        onConfirm={async () => {
          if (!deleting?.entityId) return;
          await deleteJobPosting(deleting.entityId);
          appToast.success("Job post deleted");
          await queryClient.invalidateQueries({ queryKey: ["hyrio-job-postings"] });
        }}
      />
    </AppPageContainer>
  );
}
