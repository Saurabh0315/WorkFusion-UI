import { AppAvatar, AppBadge, AppButton, AppLink, AppPageContainer, AppPageHeader, AppSearchInput, AppStack, AppTabs, AppTagGroup, AppText, FormatDataType, type AppTableColumn } from "@techraq/ui-react";
import { DataTable, RequirePermission, useHasPermission, type usePagedQuery } from "@techraq-platform/platform";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, CirclePlus, Filter } from "lucide-react";
import { useState } from "react";
import { healthTone, statusTone, type Project, type ProjectHealth, type ProjectPriority, type ProjectScope, type ProjectStatus } from "./model";
import { activeProjectFilterCount, emptyProjectFilters, ProjectFilters, type ProjectFilterValues } from "./ProjectFilters";
import { staticProjectCount, staticProjects, type ProjectQuery } from "./staticData";

const priorityTone = { Low: "mute", Medium: "info", High: "warn", Critical: "bad" } as const;

const columns: AppTableColumn<Project>[] = [
  {
    id: "name",
    header: "Project",
    accessorKey: "name",
    minSize: 260,
    cell: ({ row }) => (
      <AppStack direction="row" gap="sm" align="center">
        <AppBadge tone="info">{row.original.id}</AppBadge>
        <div className="flex flex-col leading-tight">
          <AppLink href={`/pm/projects/${row.original.id}`} variant="quiet">
            {row.original.name}
          </AppLink>
          <AppText variant="muted">{row.original.tags.join(" · ") || "—"}</AppText>
        </div>
      </AppStack>
    ),
  },
  {
    id: "manager",
    header: "Manager",
    accessorKey: "manager",
    minSize: 190,
    enableSorting: false,
    cell: ({ row }) => (
      <AppStack direction="row" gap="sm" align="center">
        <AppAvatar name={row.original.manager} size="sm" decorative />
        <AppText>{row.original.manager}</AppText>
      </AppStack>
    ),
  },
  { id: "department", header: "Department", accessorKey: "department", minSize: 160, enableSorting: false },
  { id: "status", header: "Status", accessorKey: "status", minSize: 130, enableSorting: false, cell: ({ row }) => <AppBadge tone={statusTone[row.original.status]} dot>{row.original.status}</AppBadge> },
  {
    id: "priority",
    header: "Priority",
    accessorKey: "priority",
    minSize: 120,
    cell: ({ row }) => (
      <AppBadge tone={priorityTone[row.original.priority]} icon={row.original.priority === "Low" ? <ArrowDown aria-hidden="true" /> : <ArrowUp aria-hidden="true" />}>
        {row.original.priority}
      </AppBadge>
    ),
  },
  { id: "health", header: "Health", accessorKey: "health", minSize: 130, enableSorting: false, cell: ({ row }) => <AppBadge tone={healthTone[row.original.health]} dot>{row.original.health}</AppBadge> },
  { id: "startDate", header: "Start", accessorKey: "startDate", format: FormatDataType.Date, minSize: 120 },
  { id: "endDate", header: "Target end", accessorKey: "endDate", format: FormatDataType.Date, minSize: 120 },
];

const tabs: { id: ProjectScope; label: string }[] = [
  { id: "all", label: "All I can see" },
  { id: "mine", label: "Managed by me" },
  { id: "member", label: "I’m a member" },
];

const filterLabels = { status: "Status", priority: "Priority", health: "Health" } as const;

/** Projects: the list with tabs for what the user can see, search, filters, sorting and paging (static data for now). */
export function ProjectsPage() {
  const canWrite = useHasPermission("pm.projects.write");
  const [scope, setScope] = useState<ProjectScope>("all");
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<ProjectFilterValues>(emptyProjectFilters);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [sort, setSort] = useState<ProjectQuery["sort"]>({ id: "name", desc: false });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const query = useQuery({
    queryKey: ["pm-projects", scope, search, filters, sort, page, pageSize],
    queryFn: () => {
      const all = staticProjects({ scope, search, status: filters.status as ProjectStatus | null, priority: filters.priority as ProjectPriority | null, health: filters.health as ProjectHealth | null, sort });
      return Promise.resolve({ items: all.slice((page - 1) * pageSize, page * pageSize), totalCount: all.length, page, pageSize });
    },
    placeholderData: keepPreviousData,
  });

  const reset = () => setPage(1);
  const applyFilters = (next: ProjectFilterValues) => {
    reset();
    setFilters(next);
  };

  const totalCount = query.data?.totalCount ?? 0;
  const paged = {
    state: { page, pageSize, sort, search },
    update: (patch: { search?: string }) => {
      reset();
      setSearch(patch.search ?? search);
    },
    query: query as unknown as ReturnType<typeof usePagedQuery<Project>>["query"],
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
        reset();
        setSort(next ? { id: next.id as ProjectQuery["sort"]["id"], desc: next.desc } : { id: "name", desc: false });
      },
    },
  };

  const count = activeProjectFilterCount(filters);
  const chips = (Object.keys(filterLabels) as (keyof ProjectFilterValues)[]).filter((k) => filters[k]).map((k) => ({ value: k, label: `${filterLabels[k]}: ${filters[k]}` }));

  const list = (
    <AppStack gap="md">
      <AppStack direction="row" gap="sm" align="center" wrap>
        <AppSearchInput label="Search projects" hideLabel placeholder="Search by name or ID" defaultValue={search} onSearch={(text) => paged.update({ search: text })} width="md" />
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
      <DataTable<Project>
        id="pm-projects"
        label="Projects"
        itemName="projects"
        columns={columns}
        paged={paged}
        getRowId={(p) => p.id}
        getRowLabel={(p) => p.name}
        density="comfortable"
        emptyState={{ title: "No projects match these filters", description: "Try another search or clear the filters." }}
      />
    </AppStack>
  );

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
        <AppTabs
          id="pm-project-scope"
          label="Which projects"
          variant="underline"
          value={scope}
          onValueChange={(id) => {
            setScope(id as ProjectScope);
            reset();
          }}
          tabs={tabs.map((t) => ({ id: t.id, label: t.label, badge: staticProjectCount(t.id), content: list }))}
        />
      </RequirePermission>
      <ProjectFilters open={filtersOpen} onOpenChange={setFiltersOpen} values={filters} onApply={applyFilters} />
    </AppPageContainer>
  );
}
