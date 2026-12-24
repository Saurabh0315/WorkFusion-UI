import { AppBadge, AppLink, AppButton, AppPageContainer, AppPageHeader, AppSearchInput, AppStack, type AppTableColumn } from "@techraq/ui-react";
import { ApiError, appToast, ConfirmDialog, DataTable, deleteCandidate, getCandidateslist, RequirePermission, useHasPermission, type usePagedQuery } from "@techraq-platform/platform";
import { CirclePlus, FileUp, Filter, RefreshCw } from "lucide-react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useSearchParams } from "react-router";
import { BulkUploadDialog } from "./BulkUploadDialog";
import { activeFilterCount, CandidateFilters, emptyFilters, type CandidateFilterValues } from "./CandidateFilters";
import { CvUploadStatusDialog } from "./CvUploadStatusDialog";
import type { CandidateApiRow, CandidateListRow } from "../model";
import { formatExperience } from "../utils";
import { CandidateViewDialog } from "../view/CandidateViewDialog";

const days = (value: number | null | undefined) => (value ? `${value} days` : "Immediate");

const columnList: AppTableColumn<CandidateListRow>[] = [
  {
    id: "name",
    header: "Candidate",
    accessorKey: "name",
    minSize: 220,
    cell: ({ row }) => (
      <AppLink href={`/hyrio/candidates?view=${row.original.id}`} variant="quiet">
        {row.original.name}
      </AppLink>
    ),
  },
  { id: "email", header: "Email", accessorKey: "email", minSize: 220 },
  {
    id: "skillset",
    header: "Skills",
    accessorKey: "skillset",
    minSize: 200,
    cell: ({ row }) => {
      const skills = row.original.skillset.split(",").map((s) => s.trim()).filter(Boolean);
      const more = skills.length > 2 ? ` +${skills.length - 2}` : "";
      return skills.length ? `${skills.slice(0, 2).join(", ")}${more}` : "—";
    },
  },
  { id: "experience", header: "Experience", accessorKey: "experience", minSize: 120, cell: ({ row }) => formatExperience(row.original.experience) },
  { id: "location", header: "Location", accessorKey: "location", minSize: 140 },
  { id: "currentCompany", header: "Company", accessorKey: "currentCompany", minSize: 150 },
  { id: "noticePeriod", header: "Notice", accessorKey: "noticePeriod", minSize: 110, cell: ({ row }) => days(row.original.noticePeriod) },
  { id: "candidateSource", header: "Source", accessorKey: "candidateSource", minSize: 130 },
  { id: "lastActionOn", header: "Last Actioned", accessorKey: "lastActionOn", minSize: 140, cell: ({ row }) => row.original.lastActionOn.slice(0, 10) },
  {
    id: "status",
    header: "Status",
    minSize: 150,
    cell: ({ row }) => {
      const { status, profileStatus } = row.original;
      if (status) return <AppBadge tone={status === "Rejected" ? "bad" : status === "On hold" ? "warn" : "info"}>{status}</AppBadge>;
      return (
        <AppBadge tone={profileStatus === "Submitted" ? "ok" : "warn"} dot>
          {profileStatus}
        </AppBadge>
      );
    },
  },
];

// The API returns the newest first and takes no sort, so the headers do not sort (sorting one page would mislead).
const columns: AppTableColumn<CandidateListRow>[] = columnList.map((column) => ({ ...column, enableSorting: false }));

/** An API row as a list row (string id, no nulls where the cells expect text). */
const toRow = ({ candidateId, skillset, status, ...rest }: CandidateApiRow): CandidateListRow => ({ ...rest, id: String(candidateId), skillset: skillset ?? "", status: status ?? "" });

/** `search` is read by usePagedQuery itself; the others are extra query values. */
const extraKeys = ["qualification", "experienceFrom", "experienceTo", "location", "currentCompany", "noticePeriod", "availability"] as const;
const filterKeys = ["search", ...extraKeys] as const;

/** Candidates: the list with search, filters, bulk CV upload and adding a candidate. */
export function CandidatesPage() {
  const [params, setParams] = useSearchParams();
  const canWrite = useHasPermission("hyrio.candidates.write");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);
  const [deleting, setDeleting] = useState<CandidateListRow | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const numberParam = (name: string) => (params.get(name) === null ? null : Number(params.get(name)));
  const filters: CandidateFilterValues = {
    search: params.get("search") ?? "",
    qualification: params.get("qualification"),
    experienceFrom: numberParam("experienceFrom"),
    experienceTo: numberParam("experienceTo"),
    location: params.get("location") ?? "",
    currentCompany: params.get("currentCompany") ?? "",
    noticePeriod: numberParam("noticePeriod"),
    availability: numberParam("availability"),
  };

  // One page from the API, filtered there. A new page, page size or filter loads again; the old rows stay (dimmed) meanwhile.
  const query = useQuery({
    queryKey: ["hyrio-candidates", page, pageSize, filters],
    queryFn: async () => {
      const result:any = await getCandidateslist<CandidateApiRow>({
        pageNumber: page,
        pageSize :pageSize,
        globalsearchtext: filters.search.trim(),
        qualification: filters.qualification,
        experienceFrom: filters.experienceFrom,
        experienceTo: filters.experienceTo,
        location: filters.location.trim(),
        currentCompany: filters.currentCompany.trim(),
        noticePeriod: filters.noticePeriod,
        availability: filters.availability,
      });
      return { ...result, items: result.items.map(toRow) };
    },
    placeholderData: keepPreviousData,
  });

  const applyFilters = (next: CandidateFilterValues) => {
    setPage(1);
    const search = new URLSearchParams(params);
    for (const key of filterKeys) {
      const value = next[key];
      if (value === null || value === "") search.delete(key);
      else search.set(key, String(value));
    }
    search.delete("page");
    setParams(search, { replace: true });
  };

  const totalCount = query.data?.totalCount ?? 0;
  const paged = {
    state: { page, pageSize, sort: undefined, search: filters.search },
    update: (patch: { search?: string }) => applyFilters({ ...filters, search: patch.search ?? filters.search }),
    query: query as unknown as ReturnType<typeof usePagedQuery<CandidateListRow>>["query"],
    server: {
      totalCount,
      page,
      pageSize,
      sort: undefined,
      stale: query.isPlaceholderData,
      onPageChange: setPage,
      onPageSizeChange: (size: number) => {
        setPageSize(size);
        setPage(1);
      },
      onSortChange: () => {},
    },
  };
  // The search box has its own field above the table, so the Filters button counts only the other filters.
  const count = activeFilterCount({ ...filters, search: "" });
  const total = query.data?.totalCount;

  return (
    <AppPageContainer width="wide">
      <AppPageHeader
        title="Candidates"
        subtitle={total === undefined ? undefined : `${total} candidates`}
        actions={
          canWrite ? (
            <>
              <AppButton variant="outline" startIcon={<FileUp aria-hidden="true" />} onClick={() => setUploadOpen(true)}>
                Bulk Upload CVs
              </AppButton>
              <AppButton variant="outline" startIcon={<RefreshCw aria-hidden="true" />} onClick={() => setStatusOpen(true)}>
                View CV Upload Status
              </AppButton>
              <AppButton startIcon={<CirclePlus aria-hidden="true" />} href="/hyrio/candidates/new">
                Add Candidate
              </AppButton>
            </>
          ) : undefined
        }
      />
      <RequirePermission permission="hyrio.candidates.read">
        <AppStack gap="md">
          <AppStack direction="row" gap="sm" align="center" wrap>
            <AppSearchInput
              label="Search candidates"
              hideLabel
              placeholder="Search by name, email or contact"
              defaultValue={filters.search}
              onSearch={(search) => {
                setPage(1);
                paged.update({ search });
              }}
              width="md"
            />
            <AppButton variant="outline" startIcon={<Filter aria-hidden="true" />} badgeCount={count || undefined} onClick={() => setFiltersOpen(true)}>
              {count ? `Filters · ${count}` : "Filters"}
            </AppButton>
            {count ? (
              <AppButton variant="ghost" onClick={() => applyFilters({ ...emptyFilters, search: filters.search })}>
                Clear all
              </AppButton>
            ) : null}
          </AppStack>
          <DataTable<CandidateListRow>
            id="hyrio-candidates"
            label="Candidates"
            itemName="candidates"
            columns={columns}
            paged={paged}
            getRowId={(r) => r.id}
            density="comfortable"
            getRowLabel={(r) => r.name}
            actions={
              canWrite
                ? (r) => [
                    { id: "edit", label: `Edit ${r.name}`, kind: "edit", href: `/hyrio/candidates/${r.id}/edit` },
                    { id: "delete", label: `Deactivate ${r.name}`, kind: "delete", onSelect: () => setDeleting(r) },
                  ]
                : undefined
            }
            emptyState={{ title: "No candidates found", description: "Try another search or clear the filters." }}
          />
        </AppStack>
      </RequirePermission>
      <CandidateFilters open={filtersOpen} onOpenChange={setFiltersOpen} values={filters} onApply={applyFilters} />
      <CandidateViewDialog
        candidateId={params.get("view")}
        onClose={() => {
          const next = new URLSearchParams(params);
          next.delete("view");
          setParams(next, { replace: true });
        }}
      />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Deactivate ${deleting?.name ?? ""}?`}
        message="This deactivates the candidate."
        tone="danger"
        confirmLabel="Deactivate"
        onConfirm={async () => {
          if (!deleting) return;
          try {
            await deleteCandidate(deleting.id);
            appToast.success("Candidate deactivated", { description: deleting.name });
            setDeleting(null);
            await query.refetch();
          } catch (error) {
            const errorMsg = error instanceof ApiError ? (error.detail ?? error.message) : error instanceof Error ? error.message : "Try again.";
            appToast.error("Failed to deactivate candidate", { description: errorMsg });
          }
        }}
      />
      <BulkUploadDialog open={uploadOpen} onOpenChange={setUploadOpen} />
      <CvUploadStatusDialog open={statusOpen} onOpenChange={setStatusOpen} />
    </AppPageContainer>
  );
}
