import { AppBadge, AppPageContainer, AppPageHeader, AppSearchInput, AppStack, AppTagGroup, type AppTableColumn } from "@techraq/ui-react";
import { RequirePermission, DataTable, usePagedQuery } from "@techraq-platform/platform";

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
  const paged = usePagedQuery<UserListItem>("infra-users", "/infra/users", { sort: { id: "displayName", desc: false } });
  const { state, update } = paged;

  return (
    <AppPageContainer width="wide">
      <AppPageHeader title="Users" subtitle="Every employee gets a user automatically; their Entra ID account links on first sign-in." />
      <RequirePermission permission="infra.users.read">
        <AppStack gap="md">
          <AppSearchInput label="Search users" hideLabel placeholder="Search by name or email" defaultValue={state.search} onSearch={(search) => update({ search, page: 1 })} width="md" />
          <DataTable<UserListItem>
            id="users"
            label="Users"
            itemName="users"
            columns={columns}
            paged={paged}
            getRowId={(u) => u.id}
          />
        </AppStack>
      </RequirePermission>
    </AppPageContainer>
  );
}
