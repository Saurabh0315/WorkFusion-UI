import { AppBadge, AppButton, AppLink, AppNote, AppPageContainer, AppPageHeader, AppSearchInput, AppStack, AppTagGroup, AppText, FormatDataType, type AppTableColumn } from "@techraq/ui-react";
import { appToast, DataTable, getProjects, RequirePermission, useHasPermission } from "@techraq-platform/platform";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, CirclePlus, Filter } from "lucide-react";
import { useState } from "react";
import { PROJECT_PRIORITIES, PROJECT_STATUSES, statusTone, type ProjectListItem, type ProjectPriority } from "./model";
import { activeProjectFilterCount, emptyProjectFilters, ProjectFilters, type ProjectFilterValues } from "./ProjectFilters";

const priorityTone = { Low: "mute", Medium: "info", High: "warn", Critical: "bad" } as const;
const isPriority = (value: string): value is ProjectPriority => PROJECT_PRIORITIES.some((priority) => priority === value);
const projectStatusTone = (value: string) => {
  const known = PROJECT_STATUSES.find((status) => status === value);
  return known ? statusTone[known] : "info";
};

const columns: AppTableColumn<ProjectListItem>[] = [
  {
    id: "name",
    header: "Project",
    accessorKey: "name",
    minSize: 260,
    cell: ({ row }) => (
      <AppStack direction="row" gap="sm" align="center">
        <AppBadge tone="info">{row.original.code}</AppBadge>
        <div className="flex flex-col leading-tight">
          <AppLink href={`/pm/projects/PREVIEW-${row.original.projectId}?${new URLSearchParams({ name: row.original.name, code: row.original.code })}`} variant="quiet">
            {row.original.name}
          </AppLink>
          <AppText variant="muted">{row.original.tags || "—"}</AppText>
        </div>
      </AppStack>
    ),
  },
  {
    id: "manager",
    header: "Manager",
    minSize: 190,
    enableSorting: false,
    cell: () => "—",
  },
  { id: "department", header: "Department", minSize: 160, enableSorting: false, cell: () => "—" },
  { id: "status", header: "Status", accessorKey: "status", minSize: 130, enableSorting: false, cell: ({ row }) => <AppBadge tone={projectStatusTone(row.original.status)} dot>{row.original.status}</AppBadge> },
  {
    id: "priority",
    header: "Priority",
    accessorKey: "priority",
    minSize: 120,
    cell: ({ row }) => (
      <AppBadge tone={isPriority(row.original.priority) ? priorityTone[row.original.priority] : "mute"} icon={row.original.priority === "Low" ? <ArrowDown aria-hidden="true" /> : <ArrowUp aria-hidden="true" />}>
        {row.original.priority}
      </AppBadge>
    ),
  },
  { id: "health", header: "Health", minSize: 130, enableSorting: false, cell: () => "—" },
  { id: "startDate", header: "Start", accessorKey: "startDate", format: FormatDataType.Date, minSize: 120 },
  { id: "dueDate", header: "Target end", accessorKey: "dueDate", format: FormatDataType.Date, minSize: 120 },
];

const filterLabels = { status: "Status", priority: "Priority", health: "Health" } as const;
type ProjectSort = { id: "name" | "priority" | "startDate" | "dueDate"; desc: boolean };
const isSortId = (id: string): id is ProjectSort["id"] => ["name", "priority", "startDate", "dueDate"].includes(id);

/** Projects: the server-paged list with search and status filtering. */
export function ProjectsPage() {
  const canWrite = useHasPermission("pm.projects.write");
  const canRead = useHasPermission("pm.projects.read");
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<ProjectFilterValues>(emptyProjectFilters);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sort, setSort] = useState<ProjectSort>();

  const query = useQuery({
    queryKey: ["pm-projects", search, filters.status, page, pageSize],
    queryFn: ({ signal }) => getProjects<ProjectListItem>(page, pageSize, search, filters.status, signal),
    placeholderData: keepPreviousData,
    enabled: canRead,
  });

  const reset = () => setPage(1);
  const applyFilters = (next: ProjectFilterValues) => {
    if (next.health) {
      appToast.warning("Health filtering is unavailable", { description: "The project list API does not provide health." });
      return false;
    }
    reset();
    setFilters(next);
    return true;
  };

  const totalCount = query.data?.totalCount ?? 0;
  const visibleItems = query.data?.items.filter((project) => !filters.priority || project.priority === filters.priority);
  if (visibleItems && sort) {
    visibleItems.sort((a, b) => {
      const comparison = sort.id === "priority" && isPriority(a.priority) && isPriority(b.priority)
        ? PROJECT_PRIORITIES.indexOf(a.priority) - PROJECT_PRIORITIES.indexOf(b.priority)
        : String(a[sort.id] ?? "").localeCompare(String(b[sort.id] ?? ""));
      return sort.desc ? -comparison : comparison;
    });
  }
  const visibleQuery = { ...query, data: query.data && visibleItems ? { ...query.data, items: visibleItems } : undefined };
  const paged = {
    state: { page, pageSize, search, sort },
    update: (patch: { search?: string }) => {
      reset();
      setSearch(patch.search ?? search);
    },
    query: visibleQuery,
    server: {
      totalCount,
      page,
      pageSize,
      sort,
      stale: query.isPlaceholderData,
      onPageChange: setPage,
      onPageSizeChange: (size: number) => {
        setPageSize(size);
        setPage(1);
      },
      onSortChange: (next: { id: string; desc: boolean } | undefined) => {
        if (next && !isSortId(next.id)) {
          appToast.warning("Sorting is unavailable for this column");
          return;
        }
        setSort(next && isSortId(next.id) ? { id: next.id, desc: next.desc } : undefined);
      },
    },
  };

  const count = activeProjectFilterCount(filters);
  const chips = (Object.keys(filterLabels) as (keyof ProjectFilterValues)[]).filter((k) => filters[k]).map((k) => ({ value: k, label: `${filterLabels[k]}: ${filters[k]}` }));

  return (
    <AppPageContainer width="wide">
      <AppPageHeader
        title="Projects"
        subtitle="Projects you can see within your access scope."
        actions={
          canWrite ? (
            <AppButton startIcon={<CirclePlus aria-hidden="true" />} href="/pm/projects/new">
              Create project
            </AppButton>
          ) : undefined
        }
      />
      <RequirePermission permission="pm.projects.read">
        <AppStack gap="md">
          <AppNote variant="amber">Project creation and most workspace sections are previews; milestones are connected to the API. Manager, department and health are not provided by the project list API. Sorting and priority filtering apply to the current page only; the total and pagination reflect the server results.</AppNote>
          <AppStack direction="row" gap="sm" align="center" wrap>
            <AppSearchInput label="Search projects" hideLabel placeholder="Search by name, code or description" defaultValue={search} onSearch={(text) => paged.update({ search: text })} width="md" />
            <AppButton variant="outline" startIcon={<Filter aria-hidden="true" />} badgeCount={count || undefined} onClick={() => setFiltersOpen(true)}>
              {count ? `Filters · ${count}` : "Filters"}
            </AppButton>
            {chips.length ? <AppTagGroup label="Applied filters" items={chips} onRemove={(key) => applyFilters({ ...filters, [key]: null })} /> : null}
            {chips.length ? (
              <AppButton variant="ghost" onClick={() => applyFilters(emptyProjectFilters)}>
                Clear all
              </AppButton>
            ) : null}
          </AppStack>
          <DataTable<ProjectListItem>
            id="pm-projects"
            label="Projects"
            itemName={filters.priority ? "server results before page-only priority filtering" : "projects"}
            columns={columns}
            paged={paged}
            getRowId={(p) => String(p.projectId)}
            getRowLabel={(p) => p.name}
            density="comfortable"
            emptyState={filters.priority
              ? { title: "No matching projects on this page", description: "Try another page or clear the priority filter." }
              : { title: "No projects match these filters", description: "Try another search or clear the filters." }}
          />
        </AppStack>
      </RequirePermission>
      <ProjectFilters open={filtersOpen} onOpenChange={setFiltersOpen} values={filters} onApply={applyFilters} />
    </AppPageContainer>
  );
}
