import { AppAvatar, AppBadge, AppButton, AppLink, AppPageContainer, AppPageHeader, AppSearchInput, AppStack, AppText, type AppTableColumn } from "@techraq/ui-react";
import { DataTable, getCandidateslist, RequirePermission, useHasPermission, type usePagedQuery } from "@techraq-platform/platform";
import { CirclePlus, FileUp, Filter, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { BulkUploadDialog } from "./BulkUploadDialog";
import { activeFilterCount, CandidateFilters, emptyFilters, type CandidateFilterValues } from "./CandidateFilters";
import { CvUploadStatusDialog } from "./CvUploadStatusDialog";
import type { CandidateApiRow, CandidateListRow } from "../model";
import { formatExperience } from "../utils";

/** Two lines in one cell: the main value, then a muted detail under it. */
function TwoLines({ main, detail }: { main: string; detail: string }) {
  return (
    <AppStack gap="sm">
      <AppText variant="strong">{main || "—"}</AppText>
      <AppText variant="muted">{detail}</AppText>
    </AppStack>
  );
}

const days = (value: number | null | undefined) => (value ? `${value} days` : "Immediate");

const columns: AppTableColumn<CandidateListRow>[] = [
  {
    id: "name",
    header: "Candidate",
    accessorKey: "name",
    minSize: 260,
    cell: ({ row }) => (
      <AppStack direction="row" gap="sm" align="center">
        <AppAvatar name={row.original.name} decorative />
        <AppStack gap="sm">
          <AppLink href={`/hyrio/candidates/${row.original.id}/edit`} variant="quiet">
            {row.original.name}
          </AppLink>
          <AppText variant="muted">{row.original.email}</AppText>
        </AppStack>
      </AppStack>
    ),
  },
  {
    id: "skillset",
    header: "Skills & Experience",
    accessorKey: "skillset",
    minSize: 220,
    cell: ({ row }) => {
      const skills = row.original.skillset.split(",").map((s) => s.trim()).filter(Boolean);
      const more = skills.length > 2 ? ` +${skills.length - 2}` : "";
      return <TwoLines main={`${skills.slice(0, 2).join(", ")}${more}`} detail={`${formatExperience(row.original.experience)} experience`} />;
    },
  },
  { id: "location", header: "Location", accessorKey: "location", minSize: 140 },
  { id: "currentCompany", header: "Company", accessorKey: "currentCompany", minSize: 150 },
  { id: "noticePeriod", header: "Notice", accessorKey: "noticePeriod", minSize: 110, cell: ({ row }) => days(row.original.noticePeriod) },
  { id: "candidateSource", header: "Source", accessorKey: "candidateSource", minSize: 150 },
  { id: "lastActionOn", header: "Last Actioned", accessorKey: "lastActionOn", minSize: 160, cell: ({ row }) => <TwoLines main={row.original.lastActionOn.slice(0, 10)} detail={row.original.lastActionBy} /> },
  {
    id: "status",
    header: "Status",
    enableSorting: false,
    minSize: 130,
    cell: ({ row }) => (
      <AppStack gap="sm" align="start">
        {row.original.status ? <AppBadge tone={row.original.status === "Rejected" ? "bad" : row.original.status === "On hold" ? "warn" : "info"}>{row.original.status}</AppBadge> : null}
        <AppBadge tone={row.original.profileStatus === "Submitted" ? "ok" : "warn"} dot>
          {row.original.profileStatus}
        </AppBadge>
      </AppStack>
    ),
  },
];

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
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sort, setSort] = useState<{ id: string; desc: boolean } | undefined>({ id: "lastActionOn", desc: true });

  // The list comes from getCandidateslist (axios, through the platform's apiconfig).
  const [data, setData] = useState<CandidateListRow[]>();
  const [error, setError] = useState<Error | null>(null);
  const load = useCallback(async () => {
    setError(null);
    try {
      const res:any = await getCandidateslist<CandidateApiRow>();
    
      const list: CandidateApiRow[] = Array.isArray(res) ? res : res.result ?? [];
      setData(list.map<CandidateListRow>(({ candidateId, skillset, status, ...rest }) => ({ ...rest, id: String(candidateId), skillset: skillset ?? "", status: status ?? "" })));
    } catch (err) {
      setError(err instanceof Error ? err : new Error("The candidates could not be loaded."));
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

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

  const applyFilters = (next: CandidateFilterValues) => {
    const search = new URLSearchParams(params);
    for (const key of filterKeys) {
      const value = next[key];
      if (value === null || value === "") search.delete(key);
      else search.set(key, String(value));
    }
    search.delete("page");
    setParams(search, { replace: true });
  };

  // The endpoint takes no paging arguments, so search, filters, sorting and paging are applied here on the rows it returns.
  const rows = useMemo(() => {
    const text = filters.search.trim().toLowerCase();
    const has = (value: string, part: string) => !part.trim() || value.toLowerCase().includes(part.trim().toLowerCase());
    const found = (data ?? []).filter(
      (r) =>
        (!text || [r.name, r.email, r.mobileNumber].some((v) => v.toLowerCase().includes(text))) &&
        has(r.location, filters.location) &&
        has(r.currentCompany, filters.currentCompany) &&
        (filters.experienceFrom === null || r.experience >= filters.experienceFrom) &&
        (filters.experienceTo === null || r.experience <= filters.experienceTo),
    );
    if (!sort) return found;
    const key = sort.id as keyof CandidateListRow;
    return [...found].sort((x, y) => (x[key] < y[key] ? -1 : x[key] > y[key] ? 1 : 0) * (sort.desc ? -1 : 1));
  }, [data, filters.search, filters.location, filters.currentCompany, filters.experienceFrom, filters.experienceTo, sort]);

  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const paged = {
    state: { page: currentPage, pageSize, sort, search: filters.search },
    update: (patch: { search?: string }) => applyFilters({ ...filters, search: patch.search ?? filters.search }),
    query: { data: { items: rows.slice((currentPage - 1) * pageSize, currentPage * pageSize), totalCount: rows.length, page: currentPage, pageSize }, isPending: data === undefined && !error, error, refetch: load } as unknown as ReturnType<typeof usePagedQuery<CandidateListRow>>["query"],
    server: {
      totalCount: rows.length,
      page: currentPage,
      pageSize,
      sort,
      stale: false,
      onPageChange: setPage,
      onPageSizeChange: (size: number) => {
        setPageSize(size);
        setPage(1);
      },
      onSortChange: (next: { id: string; desc: boolean } | undefined) => {
        setSort(next);
        setPage(1);
      },
    },
  };
  // The search box has its own field above the table, so the Filters button counts only the other filters.
  const count = activeFilterCount({ ...filters, search: "" });
  const total = data?.length;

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
            actions={canWrite ? (r) => [{ id: "edit", label: `Edit ${r.name}`, kind: "edit", href: `/hyrio/candidates/${r.id}/edit` }] : undefined}
            emptyState={{ title: "No candidates found", description: "Try another search or clear the filters." }}
          />
        </AppStack>
      </RequirePermission>
      <CandidateFilters open={filtersOpen} onOpenChange={setFiltersOpen} values={filters} onApply={applyFilters} />
      <BulkUploadDialog open={uploadOpen} onOpenChange={setUploadOpen} />
      <CvUploadStatusDialog open={statusOpen} onOpenChange={setStatusOpen} />
    </AppPageContainer>
  );
}
