import {
  AppBadge,
  AppButton,
  AppGrid,
  AppLink,
  AppPageContainer,
  AppPageHeader,
  AppSearchInput,
  AppSelect,
  AppStack,
  AppStatTile,
  AppText,
  type AppTableColumn,
} from "@techraq/ui-react";
import { appToast, DataTable } from "@techraq-platform/platform";
import { Download, Eye, Plus, UserPlus } from "lucide-react";
import { useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { AssignToProjectDialog } from "./AssignToProjectDialog";
import { ResourceDetailDialog } from "./ResourceDetailDialog";
import { availabilityOptions, availabilityTone, departmentOptions, projects, resourceRows, type ResourceRow } from "./resourceData";

const projectName = (code: string) => projects.find((p) => p.code === code)?.name ?? code;
/** A person's pop-up is a link (`?person=<id>`), so a row can be opened, shared and closed with the back button. */
const personHref = (id: string) => `/pm/resources?person=${id}`;

/** Resources: everyone across all projects, who is busy, who is free and who is over-allocated (static data for now). */
export function ResourcesPage() {
  const [search, setSearch] = useState("");
  const [availability, setAvailability] = useState<string | null>(null);
  const [department, setDepartment] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sort, setSort] = useState<{ id: string; desc: boolean } | undefined>({ id: "load", desc: true });
  const [assign, setAssign] = useState<{ open: boolean; personId?: string }>({ open: false });
  const [params, setParams] = useSearchParams();
  const selected = resourceRows.find((r) => r.id === params.get("person")) ?? null;
  const closeDetail = () => {
    const next = new URLSearchParams(params);
    next.delete("person");
    setParams(next, { replace: true });
  };

  const count = (a: string) => resourceRows.filter((r) => r.availability === a).length;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const rows = resourceRows.filter(
      (r) =>
        (!q || r.name.toLowerCase().includes(q) || r.assignments.some((a) => projectName(a.projectCode).toLowerCase().includes(q))) &&
        (!availability || r.availability === availability) &&
        (!department || r.department === department),
    );
    if (sort) {
      const key = sort.id as keyof ResourceRow;
      rows.sort((a, b) => {
        const x = a[key];
        const y = b[key];
        const cmp = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y));
        return cmp * (sort.desc ? -1 : 1);
      });
    }
    return rows;
  }, [search, availability, department, sort]);

  const pageRows = filtered.slice((page - 1) * pageSize, page * pageSize);

  // Same shape as `usePagedQuery`, backed by the static list.
  const paged = {
    state: { page, pageSize, sort, search },
    update: () => undefined,
    query: { data: { items: pageRows, totalCount: filtered.length }, error: null, isPending: false, refetch: async () => undefined },
    server: {
      totalCount: filtered.length,
      page,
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
  } as unknown as Parameters<typeof DataTable<ResourceRow>>[0]["paged"];

  const columns: AppTableColumn<ResourceRow>[] = [
    {
      id: "name",
      header: "Person",
      accessorKey: "name",
      size: 220,
      cell: ({ row }) => (
        <div>
          <div>
            <AppLink href={personHref(row.original.id)}>{row.original.name}</AppLink>
          </div>
          <div>
            <AppText variant="muted">{row.original.role}</AppText>
          </div>
        </div>
      ),
    },
    { id: "department", header: "Department", accessorKey: "department", size: 150 },
    {
      id: "load",
      header: "Allocation",
      accessorKey: "load",
      size: 120,
      cell: ({ row }) => (row.original.load > 100 ? <AppText variant="strong">{row.original.load}%</AppText> : `${row.original.load}%`),
    },
    {
      id: "projects",
      header: "Projects",
      enableSorting: false,
      size: 260,
      cell: ({ row }) =>
        row.original.assignments.length ? (
          <AppStack direction="row" gap="sm" wrap>
            {row.original.assignments.map((a) => (
              <AppBadge key={a.projectCode} tone="mute">
                {a.projectCode} · {a.alloc}%
              </AppBadge>
            ))}
          </AppStack>
        ) : (
          <AppText variant="muted">Not on a project</AppText>
        ),
    },
    {
      id: "openTasks",
      header: "Open tasks",
      accessorKey: "openTasks",
      size: 130,
      cell: ({ row }) => (row.original.openTasks ? `${row.original.openTasks} · ${row.original.points} pts` : "0"),
    },
    { id: "freeFrom", header: "Free from", accessorKey: "freeFrom", enableSorting: false, size: 140 },
    {
      id: "availability",
      header: "Status",
      accessorKey: "availability",
      size: 160,
      cell: ({ row }) => (
        <AppBadge tone={availabilityTone[row.original.availability]} dot>
          {row.original.availability}
        </AppBadge>
      ),
    },
    {
      id: "assign",
      header: "Action",
      enableSorting: false,
      align: "center",
      size: 110,
      cell: ({ row }) => (
        <AppStack direction="row" gap="sm" justify="center">
          <AppButton iconOnly size="sm" variant="ghost" ariaLabel={`View ${row.original.name}`} href={personHref(row.original.id)}>
            <Eye aria-hidden="true" />
          </AppButton>
          <AppButton iconOnly size="sm" variant="ghost" ariaLabel={`Assign ${row.original.name} to a project`} onClick={() => setAssign({ open: true, personId: row.original.id })}>
            <UserPlus aria-hidden="true" />
          </AppButton>
        </AppStack>
      ),
    },
  ];

  const resetPage = () => setPage(1);

  return (
    <AppPageContainer width="wide">
      <AppPageHeader
        title="Resources"
        subtitle="Everyone across all projects: who is busy, who is free and who is over-allocated."
        actions={
          <AppStack direction="row" gap="md">
            <AppButton variant="outline" startIcon={<Download aria-hidden />} onClick={() => appToast.success("Resources exported", { description: "resources.csv downloaded." })}>
              Export CSV
            </AppButton>
            <AppButton startIcon={<Plus aria-hidden />} onClick={() => setAssign({ open: true })}>
              Assign to project
            </AppButton>
          </AppStack>
        }
      />
      <AppStack gap="lg">
        <AppGrid columns={{ base: 1, md: 2, xl: 4 }}>
          <AppStatTile label="People" value={resourceRows.length} note={`${departmentOptions.length} departments`} density="compact" />
          <AppStatTile label="Available" value={count("Available")} note="On the bench, ready to assign" density="compact" />
          <AppStatTile label="Partially booked" value={count("Partially booked")} note="Have some free capacity" density="compact" />
          <AppStatTile label="Over-allocated" value={count("Over-allocated")} note={`${count("Fully booked")} more are fully booked`} density="compact" />
        </AppGrid>
        <AppStack direction="row" gap="md" align="end" wrap>
          <AppSearchInput
            label="Search people or projects"
            placeholder="Person or project"
            defaultValue={search}
            onSearch={(value) => {
              setSearch(value);
              resetPage();
            }}
            width="md"
          />
          <AppSelect
            label="Availability"
            width="sm"
            clearable
            placeholder="Any"
            value={availability}
            options={availabilityOptions}
            onValueChange={(v) => {
              setAvailability(v);
              resetPage();
            }}
          />
          <AppSelect
            label="Department"
            width="sm"
            clearable
            placeholder="Any"
            value={department}
            options={departmentOptions}
            onValueChange={(v) => {
              setDepartment(v);
              resetPage();
            }}
          />
        </AppStack>
        <DataTable<ResourceRow>
          id="resources"
          label="Resources"
          itemName="people"
          resizable={false}
          columns={columns}
          paged={paged}
          getRowId={(r) => r.id}
          getRowLabel={(r) => `${r.name}, ${r.availability}`}
          emptyState={{ title: "No one matches these filters", description: "Try another search or clear a filter." }}
        />
      </AppStack>
      <ResourceDetailDialog
        person={selected}
        onClose={closeDetail}
        onAssign={(personId) => {
          closeDetail();
          setAssign({ open: true, personId });
        }}
      />
      <AssignToProjectDialog open={assign.open} personId={assign.personId} onOpenChange={(open) => setAssign((s) => ({ ...s, open }))} />
    </AppPageContainer>
  );
}
