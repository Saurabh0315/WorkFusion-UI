import { AppBadge, AppButton, AppLink, AppPageContainer, AppPageHeader, AppText, type AppTableColumn } from "@techraq/ui-react";
import { DataTable } from "@techraq-platform/platform";
import { Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { requests, statusTone, whereItIsNow, type RequestItem } from "./requestData";

/** My requests: every request the user raised and where it is in the approval flow (static data for now). */
export function MyRequestsPage() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sort, setSort] = useState<{ id: string; desc: boolean } | undefined>();

  const rows = useMemo(() => {
    const sorted = [...requests];
    if (sort) {
      const key = sort.id as keyof RequestItem;
      sorted.sort((a, b) => String(a[key]).localeCompare(String(b[key])) * (sort.desc ? -1 : 1));
    }
    return sorted.slice((page - 1) * pageSize, page * pageSize);
  }, [page, pageSize, sort]);

  // Same shape as `usePagedQuery`, backed by the static list.
  const paged = {
    state: { page, pageSize, sort, search: "" },
    update: () => undefined,
    query: { data: { items: rows, totalCount: requests.length }, error: null, isPending: false, refetch: async () => undefined },
    server: {
      totalCount: requests.length,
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
  } as unknown as Parameters<typeof DataTable<RequestItem>>[0]["paged"];

  // Not resizable, so `size` is only a minimum width: the columns share the panel width and nothing scrolls sideways.
  const columns: AppTableColumn<RequestItem>[] = [
    { id: "id", header: "ID", accessorKey: "id", size: 120, cell: ({ row }) => <AppLink href={`/infra/requests/${row.original.id}`}>{row.original.id}</AppLink> },
    {
      id: "title",
      header: "Request",
      accessorKey: "title",
      size: 280,
      cell: ({ row }) => (
        <div>
          <div>
            <AppLink href={`/infra/requests/${row.original.id}`}>{row.original.title}</AppLink>
          </div>
          <div>
            <AppText variant="muted">{row.original.subtitle}</AppText>
          </div>
        </div>
      ),
    },
    { id: "where", header: "Where it is now", enableSorting: false, size: 220, cell: ({ row }) => whereItIsNow(row.original) },
    { id: "raised", header: "Raised", accessorKey: "raised", size: 100 },
    {
      id: "status",
      header: "Status",
      accessorKey: "status",
      size: 140,
      cell: ({ row }) => (
        <AppBadge tone={statusTone[row.original.status]} dot>
          {row.original.status}
        </AppBadge>
      ),
    },
  ];

  return (
    <AppPageContainer width="wide">
      <AppPageHeader
        title="My requests"
        subtitle="Track every request you've raised and where it is in the approval flow."
        actions={
          <AppButton startIcon={<Plus aria-hidden />} href="/infra/requests/new">
            New request
          </AppButton>
        }
      />
      <DataTable<RequestItem>
        id="my-requests"
        label="My requests"
        itemName="requests"
        resizable={false}
        columns={columns}
        paged={paged}
        getRowId={(r) => r.id}
        getRowLabel={(r) => `${r.id} ${r.title}`}
        getRowTone={(r) => statusTone[r.status]}
        emptyState={{ title: "No requests yet", description: "Use New request to raise one." }}
      />
    </AppPageContainer>
  );
}
