import { AppBadge, AppButton, AppPageContainer, AppPageHeader, AppSearchInput, AppStack, FormatDataType, useConfirm, useUiToast, type AppTableColumn } from "@techraq/ui-react";
import { apiDelete, apiPost, DataTable, RequirePermission, useHasPermission, type PagedResult } from "@techraq-platform/platform";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useSearchParams } from "react-router";
import type { EmployeeSummary } from "../model";
import { EmployeeForm } from "./EmployeeForm";

interface CommandResult<T> {
  isSuccess: boolean;
  message: string | null;
  result: T | null;
}

/** EmployeeListResultDto: the search and "all" endpoints return every match without paging. */
interface EmployeeListResponse {
  employees: EmployeeSummary[];
  totalCount: number;
}

/** EmployeePaginationResultDto: one page from GetEmployeesPage. */
interface EmployeePageResponse extends EmployeeListResponse {
  pageNumber: number;
  pageSize: number;
}

const DEFAULT_PAGE_SIZE = 25;

const columns: AppTableColumn<EmployeeSummary>[] = [
  { id: "code", header: "Code", accessorKey: "employeeId" },
  { id: "name", header: "Name", accessorKey: "name" },
  { id: "email", header: "Email", accessorKey: "email" },
  { id: "department", header: "Department", accessorKey: "departmentName" },
  { id: "designation", header: "Designation", accessorKey: "designationName" },
  { id: "role", header: "Role", accessorKey: "roleName" },
  { id: "joinedon", header: "Joined On", accessorKey: "joinedOn", format: FormatDataType.Date },
  {
    id: "status",
    header: "Status",
    accessorKey: "isActive",
    cell: ({ row }) => (row.original.isActive ? <AppBadge tone="ok" dot>Active</AppBadge> : <AppBadge tone="mute" dot>Inactive</AppBadge>),
  },
];

function unwrapEmployeeResult<T>(response: CommandResult<T>): T {
  if (!response.isSuccess || response.result === null || response.result === undefined) {
    throw new Error(response.message || "The employee request failed.");
  }
  return response.result;
}

async function fetchEmployees(search: string, page: number, pageSize: number, sort: { id: string; desc: boolean } | undefined): Promise<PagedResult<EmployeeSummary>> {
  if (sort) {
    const res = unwrapEmployeeResult(await apiPost<CommandResult<EmployeePageResponse>>("/hyrio/Employees/SortEmployees", {
      pageNumber: page,
      pageSize,
      sortBy: sort.id,
      sortDirection: sort.desc ? "desc" : "asc",
      globalSearchText: search || null,
    }));
    return { items: res.employees, totalCount: res.totalCount, page: res.pageNumber, pageSize: res.pageSize };
  }
  if (!search) {
    const res = unwrapEmployeeResult(await apiPost<CommandResult<EmployeePageResponse>>("/hyrio/Employees/GetEmployeesPage", { pageNumber: page, pageSize }));
    return { items: res.employees, totalCount: res.totalCount, page, pageSize };
  }
  const res = unwrapEmployeeResult(await apiPost<CommandResult<EmployeeListResponse>>("/hyrio/Employees/SearchEmployees", { globalSearchText: search }));
  const matches = [...res.employees].sort((a, b) => a.name.localeCompare(b.name));
  return { items: matches.slice((page - 1) * pageSize, page * pageSize), totalCount: res.totalCount, page, pageSize };
}

export function EmployeesPage() {
  const [params, setParams] = useSearchParams();
  const [editor, setEditor] = useState<{ employee: EmployeeSummary | null } | null>(null);
  const canViewSettings = useHasPermission("config.settings.read");
  const canReadEmployees = useHasPermission("hyrio.employees.read");
  const canWrite = useHasPermission("hyrio.employees.write");
  const confirm = useConfirm();
  const toast = useUiToast();
  const queryClient = useQueryClient();
  const search = (params.get("search") ?? "").trim();
  const searchTooShort = search.length > 0 && search.length < 3;
  const page = Math.max(1, Number(params.get("page") ?? 1));
  const pageSize = Number(params.get("pageSize") ?? DEFAULT_PAGE_SIZE);
  const sortId = params.get("sort");
  const sort = sortId ? { id: sortId, desc: params.get("desc") === "true" } : undefined;

  // Same URL state as usePagedQuery (shareable, back button works); null removes the parameter.
  const setQuery = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    setParams(next, { replace: true });
  };

  const query = useQuery({
    queryKey: ["hyrio-employees", search, page, pageSize, sort],
    queryFn: () => fetchEmployees(search, page, pageSize, sort),
    placeholderData: keepPreviousData,
    enabled: canViewSettings && canReadEmployees && !searchTooShort,
  });

  const deleteEmployee = useMutation({
    mutationFn: async (employee: EmployeeSummary) => {
      const response = await apiDelete<CommandResult<never>>(`/hyrio/Employees/DeleteEmployee/${employee.entityId}`);
      if (!response.isSuccess) throw new Error(response.message || "The employee could not be deactivated.");
    },
    onSuccess: async (_, employee) => {
      if (!query.isPlaceholderData && page > 1 && query.data?.items.length === 1) {
        setQuery({ page: String(page - 1) });
      }
      await queryClient.invalidateQueries({ queryKey: ["hyrio-employees"] });
      toast.success(`${employee.name} was deactivated.`);
    },
  });

  // The shape DataTable expects from usePagedQuery.
  const paged = {
    state: { page, pageSize, search, sort },
    update: (patch: { search?: string }) => setQuery({ search: patch.search?.trim() ?? search, page: null }),
    query: searchTooShort ? { ...query, error: null, isPending: false } : query,
    server: {
      totalCount: query.data?.totalCount ?? 0,
      page: query.isPlaceholderData ? query.data?.page ?? page : page,
      pageSize: query.isPlaceholderData ? query.data?.pageSize ?? pageSize : pageSize,
      sort,
      stale: searchTooShort || query.isPlaceholderData,
      onPageChange: (next: number) => setQuery({ page: String(next) }),
      onPageSizeChange: (next: number) => setQuery({ pageSize: String(next), page: null }),
      onSortChange: (next: { id: string; desc: boolean } | undefined) =>
        setQuery({ sort: next?.id ?? null, desc: next?.desc ? "true" : null, page: null }),
    },
  };

  return (
    <AppPageContainer width="wide">
      <AppPageHeader title="User Management" subtitle="HRMS: every module links to these records (project allocations, user accounts, assets)." backHref="/config/settings" backLabel="Back to settings" />
      <RequirePermission permission="config.settings.read">
        <RequirePermission permission="hyrio.employees.read">
          <AppStack gap="md">
            <AppStack direction="row" justify="between" align="center" wrap>
              <AppSearchInput label="Search employees" hideLabel placeholder="Search by name, email, code or role" defaultValue={search} onSearch={(text) => paged.update({ search: text })} width="md" />
              <AppButton disabledReason={canWrite ? undefined : "You do not have permission to add users."} onClick={() => setEditor({ employee: null })}>Add user</AppButton>
            </AppStack>
            <DataTable<EmployeeSummary>
              id="employees"
              label="User Management"
              itemName="employees"
              columns={columns}
              paged={paged}
              getRowId={(e) => e.id}
              getRowLabel={(e) => e.name}
              actions={(e) => [
                { id: "edit", label: `Edit ${e.name}`, kind: "edit", disabledReason: canWrite ? undefined : "You do not have permission to edit users.", onSelect: () => setEditor({ employee: e }) },
                {
                  id: "delete",
                  label: `Delete ${e.name}`,
                  kind: "delete",
                  disabledReason: canWrite ? undefined : "You do not have permission to delete employees.",
                  onSelect: () => {
                    void confirm({
                      title: "Delete employee?",
                      message: `Are you sure you want to delete ${e.name}? This will deactivate the employee.`,
                      tone: "danger",
                      confirmLabel: "OK",
                      cancelLabel: "Cancel",
                      action: () => deleteEmployee.mutateAsync(e),
                    });
                  },
                },
              ]}
              emptyState={searchTooShort ? null : { title: "No employees match", description: "Try another search." }}
            />
            {editor && <EmployeeForm employee={editor.employee} onClose={() => setEditor(null)} />}
          </AppStack>
        </RequirePermission>
      </RequirePermission>
    </AppPageContainer>
  );
}
