import { AppBadge, FormatDataType, AppPageContainer, AppPageHeader, AppPanel, AppSearchInput, AppStack, AppTable, type AppTableColumn } from "@techraq/ui-react";
import { RequirePermission, usePagedQuery } from "@techraq-platform/platform";

interface EmployeeSummary {
  id: string;
  employeeCode: string;
  fullName: string;
  email: string;
  department: string | null;
  designation: string | null;
  location: string | null;
  joinedOn: string; // yyyy-MM-dd
  isActive: boolean;
}

const columns: AppTableColumn<EmployeeSummary>[] = [
  { id: "employeeCode", header: "Code", accessorKey: "employeeCode" },
  { id: "fullName", header: "Name", accessorKey: "fullName" },
  { id: "email", header: "Email", accessorKey: "email", enableSorting: false },
  { id: "department", header: "Department", accessorKey: "department" },
  { id: "designation", header: "Designation", accessorKey: "designation", enableSorting: false },
  { id: "joinedOn", header: "Joined", accessorKey: "joinedOn", format: FormatDataType.Date },
  {
    id: "isActive",
    header: "Status",
    enableSorting: false,
    cell: ({ row }) => (row.original.isActive ? <AppBadge tone="ok" dot>Active</AppBadge> : <AppBadge tone="mute" dot>Inactive</AppBadge>),
  },
];

export function EmployeesPage() {
  const { state, update, query, server } = usePagedQuery<EmployeeSummary>("hyrio-employees", "/hyrio/employees", { sort: { id: "fullName", desc: false } });

  return (
    <AppPageContainer width="wide">
      <AppPageHeader title="Employees" subtitle="HRMS: every module links to these records (project allocations, user accounts, assets)." />
      <RequirePermission permission="hyrio.employees.read">
        <AppStack gap="md">
          <AppSearchInput label="Search employees" hideLabel placeholder="Search by name, email or code" defaultValue={state.search} onSearch={(search) => update({ search, page: 1 })} width="md" />
          <AppPanel flush>
            <AppTable<EmployeeSummary>
              id="employees"
              label="Employees"
              hideCaption
              columns={columns}
              data={query.data?.items ?? []}
              getRowId={(e) => e.id}
              loading={query.isPending}
              error={query.error}
              onRetry={() => void query.refetch()}
              emptyState={{ title: "No employees match", description: "Try another search." }}
              server={server}
            />
          </AppPanel>
        </AppStack>
      </RequirePermission>
    </AppPageContainer>
  );
}
