import { AppBadge, AppButton, AppGrid, AppPageContainer, AppPageHeader, AppPanel, AppSearchInput, AppStack, AppText, AppTooltip, type AppTableColumn } from "@techraq/ui-react";
import { DataTable, RequirePermission } from "@techraq-platform/platform";
import { ArrowLeft, Eye } from "lucide-react";
import { useState } from "react";
import { useParams } from "react-router";
import { formatDate, interviewTone, pipelineCandidates, pipelineJob, pipelineTabs, type PipelineCandidate, type PipelineFilter } from "./pipelineData";

const Field = ({ label, value }: { label: string; value?: string | null }) => (
  <div>
    <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</div>
    <div className="text-sm font-medium">{value || "—"}</div>
  </div>
);

/** Text cut off with an ellipsis, the full value in a tooltip. */
const Clip = ({ value, width }: { value: string | null; width: string }) =>
  value ? (
    <AppTooltip content={value}>
      <span className={`block truncate ${width}`}>{value}</span>
    </AppTooltip>
  ) : (
    <span>—</span>
  );

/** Route /hyrio/job-postings/:id/interview-pipeline: the candidates in the interview process for a job (static data for now). */
export function InterviewPipelinePage() {
  const { id } = useParams();
  const [filter, setFilter] = useState<PipelineFilter>("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const countOf = (key: PipelineFilter) => (key === "all" ? pipelineCandidates.length : pipelineCandidates.filter((c) => c.interviewStatus === key).length);

  const term = search.trim().toLowerCase();
  const filtered = pipelineCandidates.filter((c) => {
    if (filter !== "all" && c.interviewStatus !== filter) return false;
    if (!term) return true;
    return c.candidateName.toLowerCase().includes(term) || c.candidateEmail.toLowerCase().includes(term) || c.mobileNumber.toLowerCase().includes(term);
  });
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, pageCount);
  const rows = filtered.slice((current - 1) * pageSize, current * pageSize);
  const activeLabel = pipelineTabs.find((t) => t.key === filter)?.label;

  const paged = {
    state: { page: current, pageSize, sort: undefined, search },
    update: () => undefined,
    query: { data: { items: rows, totalCount: filtered.length }, error: null, isPending: false, refetch: async () => undefined },
    server: {
      totalCount: filtered.length,
      page: current,
      pageSize,
      sort: undefined,
      stale: false,
      onPageChange: setPage,
      onPageSizeChange: (size: number) => {
        setPageSize(size);
        setPage(1);
      },
      onSortChange: () => undefined,
    },
  } as unknown as Parameters<typeof DataTable<PipelineCandidate>>[0]["paged"];

  const columns: AppTableColumn<PipelineCandidate>[] = [
    { id: "sno", header: "S.No", enableSorting: false, size: 70, cell: ({ row }) => (current - 1) * pageSize + row.index + 1 },
    { id: "name", header: "Candidate Name", enableSorting: false, size: 170, cell: ({ row }) => <Clip value={row.original.candidateName} width="max-w-40" /> },
    { id: "email", header: "Candidate Email", enableSorting: false, size: 220, cell: ({ row }) => <Clip value={row.original.candidateEmail} width="max-w-52" /> },
    { id: "mobile", header: "Mobile Number", enableSorting: false, size: 140, accessorKey: "mobileNumber" },
    { id: "jobStatus", header: "Candidate Job Status", enableSorting: false, size: 180, cell: ({ row }) => <AppBadge tone="info">{row.original.jobStatus}</AppBadge> },
    { id: "round", header: "Interview Round", enableSorting: false, size: 160, cell: ({ row }) => row.original.interviewRound ?? "—" },
    { id: "date", header: "Interview Date", enableSorting: false, size: 130, cell: ({ row }) => formatDate(row.original.interviewDate) },
    { id: "time", header: "Interview Time", enableSorting: false, size: 190, cell: ({ row }) => row.original.interviewTime ?? "—" },
    {
      id: "status",
      header: "Interview Status",
      enableSorting: false,
      size: 150,
      cell: ({ row }) => (
        <AppBadge tone={interviewTone[row.original.interviewStatus]} dot>
          {row.original.interviewStatus}
        </AppBadge>
      ),
    },
    { id: "remarks", header: "Remarks", enableSorting: false, size: 220, cell: ({ row }) => <Clip value={row.original.remarks} width="max-w-52" /> },
    {
      id: "actions",
      header: "Action",
      enableSorting: false,
      align: "center",
      size: 90,
      cell: ({ row }) => (
        <div className="[--tr-button-height:2rem]">
          <AppButton iconOnly size="sm" variant="ghost" ariaLabel={`Add or view interview feedback for ${row.original.candidateName}`} href={`/hyrio/job-postings/${id}/interview-pipeline/${row.original.id}/feedback`}>
            <Eye aria-hidden="true" />
          </AppButton>
        </div>
      ),
    },
  ];

  return (
    <AppPageContainer width="wide">
      <AppPageHeader title="Interview Pipeline" subtitle={`${pipelineJob.jobTitle} · ${pipelineJob.jobCode}`} actions={<AppButton variant="outline" startIcon={<ArrowLeft aria-hidden />} href="/hyrio/job-postings">Back to job postings</AppButton>} />
      <RequirePermission permission="hyrio.jobpostings.read">
        <AppStack gap="lg">
          <AppPanel>
            <AppGrid columns={{ base: 2, md: 3, xl: 5 }}>
              <Field label="Job Code" value={pipelineJob.jobCode} />
              <Field label="Job Title" value={pipelineJob.jobTitle} />
              <Field label="Project Name" value={pipelineJob.projectName} />
              <Field label="Client Name" value={pipelineJob.clientName} />
              <Field label="Job Post Status" value={pipelineJob.status} />
            </AppGrid>
          </AppPanel>

          {/* Status summary: each card filters the table below. */}
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
            {pipelineTabs.map((t) => {
              const active = filter === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setFilter(t.key);
                    setPage(1);
                  }}
                  className={`flex flex-col items-start gap-2 rounded-xl border bg-(--tr-surface) p-4 text-left transition-all hover:shadow-md focus-visible:outline-2 focus-visible:outline-primary ${active ? "border-primary ring-1 ring-primary/40 shadow-sm" : "border-border"}`}
                >
                  <AppBadge tone={t.tone} dot>
                    {t.label}
                  </AppBadge>
                  <span className="text-2xl font-semibold">{countOf(t.key)}</span>
                </button>
              );
            })}
          </div>

          <AppStack direction="row" gap="sm" justify="between" align="center" wrap>
            <AppText variant="strong">
              Candidates{filter !== "all" ? ` – ${activeLabel}` : ""} ({filtered.length})
            </AppText>
            <AppStack direction="row" gap="sm" align="center" wrap>
              <AppSearchInput
                label="Search candidates"
                hideLabel
                placeholder="Search by name, email or mobile"
                defaultValue={search}
                onSearch={(v) => {
                  setSearch(v);
                  setPage(1);
                }}
                width="md"
              />
              {filter !== "all" || search ? (
                <AppButton
                  variant="ghost"
                  onClick={() => {
                    setFilter("all");
                    setSearch("");
                    setPage(1);
                  }}
                >
                  Clear
                </AppButton>
              ) : null}
            </AppStack>
          </AppStack>

          <DataTable<PipelineCandidate>
            id="hyrio-interview-pipeline"
            label="Interview pipeline candidates"
            itemName="candidates"
            resizable={false}
            columns={columns}
            paged={paged}
            getRowId={(r) => String(r.id)}
            getRowLabel={(r) => r.candidateName}
            emptyState={{ title: pipelineCandidates.length === 0 ? "No candidates in the interview process yet" : "No candidates match the selected filter", description: "Try another status or clear the search." }}
          />
        </AppStack>
      </RequirePermission>
    </AppPageContainer>
  );
}
