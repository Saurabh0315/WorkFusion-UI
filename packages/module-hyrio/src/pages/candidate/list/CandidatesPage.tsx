import { AppAvatar, AppBadge, AppButton, AppLink, AppPageContainer, AppPageHeader, AppSearchInput, AppStack, AppText, type AppTableColumn } from "@techraq/ui-react";
import { DataTable, getCandidateslist, RequirePermission, useHasPermission, usePagedQuery } from "@techraq-platform/platform";
import { CirclePlus, FileUp, Filter, RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { BulkUploadDialog } from "./BulkUploadDialog";
import { activeFilterCount, CandidateFilters, emptyFilters, type CandidateFilterValues } from "./CandidateFilters";
import { CvUploadStatusDialog } from "./CvUploadStatusDialog";
import type { CandidateListRow } from "../model";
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
          <AppText variant="muted">{row.original.mobileNumber}</AppText>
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
  { id: "location", header: "Location", accessorKey: "location", minSize: 170, cell: ({ row }) => <TwoLines main={row.original.location} detail={`Pref. ${row.original.preferredLocation || "—"}`} /> },
  { id: "currentCompany", header: "Company", accessorKey: "currentCompany", minSize: 170, cell: ({ row }) => <TwoLines main={row.original.currentCompany} detail={row.original.qualification || "—"} /> },
  { id: "noticePeriod", header: "Notice", accessorKey: "noticePeriod", minSize: 150, cell: ({ row }) => <TwoLines main={days(row.original.noticePeriod)} detail={`Avail. ${days(row.original.availability)}`} /> },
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
  const getCandidateListDetails = async () => {
    try {
      const res = await getCandidateslist();
      console.log("res", res);
    } catch (err) {
      console.log("err", err);
    }
  };
  useEffect(() => {
    void getCandidateListDetails();
  }, []);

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

  const paged = usePagedQuery<CandidateListRow>("hyrio-candidates", "/hyrio/candidates", { sort: { id: "lastActionOn", desc: true } }, Object.fromEntries(extraKeys.map((key) => [key, params.get(key) ?? undefined])));
  // The search box has its own field above the table, so the Filters button counts only the other filters.
  const count = activeFilterCount({ ...filters, search: "" });
  const total = paged.query.data?.totalCount;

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
              onSearch={(search) => paged.update({ search, page: 1 })}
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
