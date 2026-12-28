import { AppBadge, AppButton, AppLink, AppPageContainer, AppPageHeader, AppSearchInput, AppStack, AppTagGroup, FormatDataType, type AppTableColumn } from "@techraq/ui-react";
import { DataTable, getAssetMasterDropdowns, getProjects, RequirePermission, useHasPermission, type ProjectDto, type usePagedQuery } from "@techraq-platform/platform";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { CirclePlus, Filter } from "lucide-react";
import { useState } from "react";
import { statusTone, type ProjectStatus } from "./model";
import { activeProjectFilterCount, emptyProjectFilters, ProjectFilters, type ProjectFilterValues } from "./ProjectFilters";
import { ProjectRowActions } from "./ProjectRowActions";

const columns: AppTableColumn<ProjectDto>[] = [
  { id: "code", header: "Code", accessorKey: "code", enableSorting: false, minSize: 100 },
  { id: "name", header: "Project name", accessorKey: "name", enableSorting: false, minSize: 240, cell: ({ row }) => <AppLink href={`/pm/projects/PREVIEW-${row.original.projectId}?${new URLSearchParams({ name: row.original.name, code: row.original.code })}`} variant="quiet">{row.original.name}</AppLink> },
  { id: "entityName", header: "Entity name", accessorKey: "entityName", enableSorting: false, minSize: 140 },
  { id: "clientName", header: "Client name", accessorKey: "clientName", enableSorting: false, minSize: 160 },
  { id: "status", header: "Status", accessorKey: "status", enableSorting: false, minSize: 130, cell: ({ row }) => <AppBadge tone={statusTone[row.original.status as ProjectStatus] ?? "mute"} dot>{row.original.status}</AppBadge> },
  { id: "priority", header: "Priority", accessorKey: "priority", enableSorting: false, minSize: 120 },
  { id: "startDate", header: "Start date", accessorKey: "startDate", format: FormatDataType.Date, enableSorting: false, minSize: 120 },
  { id: "dueDate", header: "Due date", accessorKey: "dueDate", format: FormatDataType.Date, enableSorting: false, minSize: 120 },
  // Restore when the API fills teams.
  // { id: "team", header: "Team", enableSorting: false, minSize: 90, cell: ({ row }) => row.original.teams?.length ?? 0 },
  { id: "action", header: "Action", enableSorting: false, minSize: 110, cell: ({ row }) => <ProjectRowActions project={row.original} /> },
];

const filterLabels = { status: "Status" } as const;
const defaultSort = { id: "name", desc: false };

export function ProjectsPage() {
  const canWrite = useHasPermission("pm.projects.write");
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<ProjectFilterValues>(emptyProjectFilters);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Names follow ProjectSearchRequest; pageNumber and pageSize come from PageQueryModel.
  const query = useQuery({
    queryKey: ["pm-projects", search, filters, page, pageSize],
    queryFn: ({ signal }) => getProjects(pageSize, page, search, filters.status, signal),
    placeholderData: keepPreviousData,
  });

  // The API returns entityId, so the name comes from the EntityName master list.
  const entities = useQuery({ queryKey: ["pm-entity-names"], queryFn: ({ signal }) => getAssetMasterDropdowns("EntityName", 0, signal) });
  const tableColumns: AppTableColumn<ProjectDto>[] = columns.map((c) =>
    c.id === "entityName" ? { ...c, cell: ({ row }) => entities.data?.find((e) => Number(e.id) === row.original.entityId)?.name ?? "—" } : c,
  );

  const applyFilters = (next: ProjectFilterValues) => {
    setPage(1);
    setFilters(next);
  };

  const paged = {
    state: { page, pageSize, sort: defaultSort, search },
    update: (patch: { search?: string }) => {
      setPage(1);
      setSearch(patch.search ?? search);
    },
    query: query as unknown as ReturnType<typeof usePagedQuery<ProjectDto>>["query"],
    server: {
      totalCount: query.data?.totalCount ?? 0,
      page,
      pageSize,
      sort: defaultSort,
      stale: query.isPlaceholderData,
      onPageChange: setPage,
      onPageSizeChange: (size: number) => {
        setPageSize(size);
        setPage(1);
      },
      onSortChange: () => {},
    },
  };

  const count = activeProjectFilterCount(filters);
  const chips = (Object.keys(filterLabels) as (keyof ProjectFilterValues)[]).filter((k) => filters[k]).map((k) => ({ value: k, label: `${filterLabels[k]}: ${filters[k]}` }));

  return (
    <AppPageContainer width="wide">
      <AppPageHeader
        title="Projects"
        subtitle="Projects you can see within your access scope."
        actions={canWrite ? <AppButton startIcon={<CirclePlus aria-hidden="true" />} href="/pm/projects/new">Create project</AppButton> : undefined}
      />
      <RequirePermission permission="pm.projects.read">
        <AppStack gap="md">
          <AppStack direction="row" gap="sm" align="center" wrap>
            <AppSearchInput label="Search projects" hideLabel placeholder="Search by name or code" defaultValue={search} onSearch={(text) => paged.update({ search: text })} width="md" />
            <AppButton variant="outline" startIcon={<Filter aria-hidden="true" />} badgeCount={count || undefined} onClick={() => setFiltersOpen(true)}>Filters</AppButton>
            {chips.length ? <AppTagGroup label="Applied filters" items={chips} onRemove={(key) => applyFilters({ ...filters, [key]: null })} /> : null}
          </AppStack>
          <DataTable<ProjectDto>
            id="pm-projects"
            label="Projects"
            itemName="projects"
            columns={tableColumns}
            paged={paged}
            getRowId={(p) => String(p.projectId)}
            getRowLabel={(p) => p.name}
            density="comfortable"
            emptyState={{ title: "No projects found", description: "Try another search or clear the filters." }}
          />
        </AppStack>
      </RequirePermission>
      <ProjectFilters open={filtersOpen} onOpenChange={setFiltersOpen} values={filters} onApply={applyFilters} />
    </AppPageContainer>
  );
}