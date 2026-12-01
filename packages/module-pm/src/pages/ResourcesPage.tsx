import { useQuery } from "@tanstack/react-query";
import { AppBarSeriesChart, AppPageContainer, AppPageHeader, AppPanel, AppSearchInput, AppStack, AppTable, FormatDataType, type AppTableColumn } from "@techraq/ui-react";
import { api, RequirePermission, usePagedQuery } from "@techraq-platform/platform";

interface AllocationItem {
  id: string;
  employeeId: string;
  employee: string;
  department: string | null;
  projectCode: string;
  project: string;
  role: string | null;
  startDate: string;
  endDate: string;
  percent: number;
}

interface UtilizationItem {
  employeeId: string;
  employee: string;
  department: string | null;
  allocatedPercent: number;
  projectCount: number;
}

const columns: AppTableColumn<AllocationItem>[] = [
  { id: "employee", header: "Employee", accessorKey: "employee" },
  { id: "department", header: "Department", accessorKey: "department", enableSorting: false },
  { id: "project", header: "Project", accessorKey: "project" },
  { id: "role", header: "Role", accessorKey: "role", enableSorting: false },
  { id: "percent", header: "Allocation", accessorKey: "percent", align: "right", cell: ({ row }) => `${row.original.percent}%` },
  { id: "startDate", header: "From", accessorKey: "startDate", format: FormatDataType.Date, enableSorting: false },
  { id: "endDate", header: "To", accessorKey: "endDate", format: FormatDataType.Date },
];

/** Resource Management: who is allocated where, and how full each person is today. */
export function ResourcesPage() {
  const utilization = useQuery({ queryKey: ["pm-utilization"], queryFn: ({ signal }) => api.get<UtilizationItem[]>("/pm/resources/utilization", signal) });
  const { state, update, query, server } = usePagedQuery<AllocationItem>("pm-allocations", "/pm/resources/allocations", { sort: { id: "employee", desc: false } });

  return (
    <AppPageContainer width="wide">
      <AppPageHeader title="Resources" subtitle="Allocations across projects and today's utilization per person." />
      <RequirePermission permission="pm.resources.read">
        <AppStack gap="lg">
          <AppPanel title="Utilization today" subtitle="Share of a full-time week allocated to projects">
            <AppBarSeriesChart
              title="Utilization today"
              hideTitle
              orientation="horizontal"
              loading={utilization.isPending}
              error={utilization.error}
              onRetry={() => void utilization.refetch()}
              valueLabel="Allocated (%)"
              categoryLabel="Employee"
              formatValue={(v) => `${v}%`}
              series={[
                {
                  id: "allocated",
                  label: "Allocated",
                  tone: "primary",
                  points: (utilization.data ?? []).map((u) => ({ x: u.employee, categoryId: u.employeeId, y: u.allocatedPercent })),
                },
              ]}
              hideLegend
            />
          </AppPanel>
          <AppSearchInput label="Search allocations" hideLabel placeholder="Employee or project" defaultValue={state.search} onSearch={(search) => update({ search, page: 1 })} width="md" />
          <AppPanel title="Allocations" flush>
            <AppTable<AllocationItem>
              id="allocations"
              label="Allocations"
              hideCaption
              columns={columns}
              data={query.data?.items ?? []}
              getRowId={(a) => a.id}
              loading={query.isPending}
              error={query.error}
              onRetry={() => void query.refetch()}
              server={server}
            />
          </AppPanel>
        </AppStack>
      </RequirePermission>
    </AppPageContainer>
  );
}
