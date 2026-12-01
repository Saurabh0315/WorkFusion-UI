import { AppBadge, AppPageContainer, AppPageHeader, AppPanel, AppSearchInput, AppStack, AppTable, AppTagGroup, type AppTableColumn } from "@techraq/ui-react";
import { RequirePermission, usePagedQuery } from "@techraq-platform/platform";

interface UserListItem {
  id: string;
  displayName: string;
  email: string;
  isActive: boolean;
  signedIn: boolean;
  roles: string[];
}

const columns: AppTableColumn<UserListItem>[] = [
  { id: "displayName", header: "Name", accessorKey: "displayName" },
  { id: "email", header: "Email", accessorKey: "email" },
  {
    id: "roles",
    header: "Roles",
    enableSorting: false,
    cell: ({ row }) => <AppTagGroup label={`Roles of ${row.original.displayName}`} size="sm" items={row.original.roles.map((r) => ({ value: r, label: r }))} />,
  },
  {
    id: "signedIn",
    header: "Sign-in",
    enableSorting: false,
    cell: ({ row }) => (row.original.signedIn ? <AppBadge tone="ok" dot>Linked to Entra ID</AppBadge> : <AppBadge tone="mute" dot>Not signed in yet</AppBadge>),
  },
];

export function UsersPage() {
  const { state, update, query, server } = usePagedQuery<UserListItem>("infra-users", "/infra/users", { sort: { id: "displayName", desc: false } });

  return (
    <AppPageContainer width="wide">
      <AppPageHeader title="Users" subtitle="Every employee gets a user automatically; their Entra ID account links on first sign-in." />
      <RequirePermission permission="infra.users.read">
        <AppStack gap="md">
          <AppSearchInput label="Search users" hideLabel placeholder="Search by name or email" defaultValue={state.search} onSearch={(search) => update({ search, page: 1 })} width="md" />
          <AppPanel flush>
            <AppTable<UserListItem>
              id="users"
              label="Users"
              hideCaption
              columns={columns}
              data={query.data?.items ?? []}
              getRowId={(u) => u.id}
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
