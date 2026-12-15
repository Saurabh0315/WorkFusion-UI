import { AppBadge, AppPageContainer, AppPageHeader, AppPanel, AppSearchInput, AppStack, AppTable, AppText, FormatDataType, type AppTableColumn, type AppTableExpandedState } from "@techraq/ui-react";
import { tableExpansion } from "@techraq/ui-react/table-features";
import { RequirePermission, emptyJobPostingSearch, getJobPostingsList, type SearchJobPostingDto } from "@techraq-platform/platform";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { jobPostingStatus, type JobPostingListItem, type JobPostingStatus } from "../model";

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

const columns: AppTableColumn<JobPostingListItem>[] = [
  { id: "jobCode", header: "Job Code", accessorKey: "jobCode", minSize: 140 },
  { id: "jobTitle", header: "Job Title", accessorKey: "jobTitle", minSize: 200 },
  { id: "projectName", header: "Project Name", accessorKey: "projectName" },
  { id: "clientName", header: "Client Name", accessorKey: "clientName" },
  { id: "departmentName", header: "Department", accessorKey: "departmentName" },
  { id: "workMode", header: "Work Mode", accessorKey: "workMode", enableSorting: false },
  { id: "requiredExperience", header: "Experience (yrs)", accessorKey: "requiredExperience", align: "right", format: FormatDataType.Number },
  { id: "requiredQualification", header: "Qualification", accessorKey: "requiredQualification", enableSorting: false },
  { id: "primarySkillName", header: "Primary Skills", accessorKey: "primarySkillName", enableSorting: false },
  { id: "secondarySkillName", header: "Secondary Skills", accessorKey: "secondarySkillName", enableSorting: false },
  { id: "workLocation", header: "Location", accessorKey: "workLocation", enableSorting: false },
  { id: "jobType", header: "Type", accessorKey: "jobType", enableSorting: false },
  { id: "numberOfPositions", header: "Number of Positions", accessorKey: "numberOfPositions", align: "right", format: FormatDataType.Number },
  { id: "status", header: "Status", enableSorting: false, cell: ({ row }) => <StatusBadge status={row.original.jobPostWfStatusType} /> },
  { id: "age", header: "Posted", accessorKey: "age", enableSorting: false },
];

/** The sub row under an expanded job: its interview pipeline counts. */
function PipelineDetail({ job }: { job: JobPostingListItem }) {
  const p = job.pipelineSummary;
  if (!p) return <AppText variant="muted">No interview pipeline for this job yet.</AppText>;
  return (
    <AppStack direction="row" gap="sm" align="center" wrap>
      <AppText variant="muted">Interview pipeline:</AppText>
      <AppBadge tone="info">Shortlisted {p.shortlisted}</AppBadge>
      <AppBadge tone="accent">In progress {p.inProgress}</AppBadge>
      <AppBadge tone="warn">On hold {p.onHold}</AppBadge>
      <AppBadge tone="ok">Selected {p.selected}</AppBadge>
      <AppBadge tone="bad">Rejected {p.rejected}</AppBadge>
    </AppStack>
  );
}

const features = { expansion: tableExpansion<JobPostingListItem>({ renderDetail: (job) => <PipelineDetail job={job} />, expandAll: false }) };

export function JobPostingsPage() {
  const [search, setSearch] = useState<SearchJobPostingDto>(emptyJobPostingSearch);
  const [expanded, setExpanded] = useState<AppTableExpandedState>({});

  const jobs = useQuery({
    queryKey: ["hyrio-job-postings", search],
    queryFn: () => getJobPostingsList<JobPostingListItem>(search),
  });

  // A click anywhere on a row opens or closes its sub row (the expand arrow does the same, also by keyboard).
  const toggleRow = (job: JobPostingListItem) =>
    setExpanded((current) => {
      const open = current === true ? Object.fromEntries((jobs.data ?? []).map((j) => [rowId(j), true])) : { ...current };
      const id = rowId(job);
      open[id] = !open[id];
      return open;
    });

  return (
    <AppPageContainer width="wide">
      <AppPageHeader title="Job postings" subtitle="Openings advertised to candidates." />
      <RequirePermission permission="hyrio.jobpostings.read">
        <AppStack gap="md">
          <AppStack direction="row" gap="md" align="end" wrap>
            <AppSearchInput
              label="Search job postings"
              placeholder="Job title, code or client"
              defaultValue={search.searchField}
              onSearch={(searchField) => setSearch((s) => ({ ...s, searchField, pageNumber: 1 }))}
              width="md"
            />
          </AppStack>
          <AppPanel flush>
            <AppTable<JobPostingListItem>
              id="hyrio-job-postings"
              label="Job postings"
              hideCaption
              columns={columns}
              data={jobs.data ?? []}
              getRowId={rowId}
              getRowLabel={(r) => r.jobTitle}
              density="spacious"
              loading={jobs.isPending}
              error={jobs.error}
              onRetry={() => void jobs.refetch()}
              emptyState={{ title: "No job postings match", description: "Try another search." }}
              features={features}
              state={{ expanded }}
              onStateChange={(s) => setExpanded(s.expanded)}
              onRowClick={toggleRow}
              rowKeyboardPathProvided
            />
          </AppPanel>
        </AppStack>
      </RequirePermission>
    </AppPageContainer>
  );
}
