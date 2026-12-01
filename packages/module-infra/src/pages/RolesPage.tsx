import { useQuery } from "@tanstack/react-query";
import { AppBadge, AppPageContainer, AppPageHeader, AppPanel, AppTable, FormatDataType, type AppTableColumn } from "@techraq/ui-react";
import { api, RequirePermission } from "@techraq-platform/platform";

interface RoleListItem {
  id: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  permissionCount: number;
  userCount: number;
}

const columns: AppTableColumn<RoleListItem>[] = [
  { id: "name", header: "Role", accessorKey: "name" },
  { id: "description", header: "Description", accessorKey: "description", enableSorting: false },
  { id: "permissionCount", header: "Permissions", accessorKey: "permissionCount", align: "right", format: FormatDataType.Number },
  { id: "userCount", header: "Users", accessorKey: "userCount", align: "right", format: FormatDataType.Number },
  {
    id: "isSystem",
    header: "Type",
    enableSorting: false,
    cell: ({ row }) => (row.original.isSystem ? <AppBadge tone="info">System</AppBadge> : <AppBadge>Custom</AppBadge>),
  },
];

export function RolesPage() {
  const roles = useQuery({ queryKey: ["infra-roles"], queryFn: ({ signal }) => api.get<RoleListItem[]>("/infra/roles", signal) });

  return (
    <AppPageContainer width="wide">
      <AppPageHeader title="Roles" subtitle="Administrator holds every permission of every module and is kept in sync at startup." />
      <RequirePermission permission="infra.roles.read">
        <AppPanel flush>
          <AppTable<RoleListItem>
            id="roles"
            label="Roles"
            hideCaption
            columns={columns}
            data={roles.data ?? []}
            getRowId={(r) => r.id}
            loading={roles.isPending}
            error={roles.error}
            onRetry={() => void roles.refetch()}
            enablePagination={false}
          />
        </AppPanel>
      </RequirePermission>
    </AppPageContainer>
  );
}
