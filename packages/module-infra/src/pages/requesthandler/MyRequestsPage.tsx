import {
  AppBadge,
  AppButton,
  AppEmptyState,
  AppErrorState,
  AppLink,
  AppLoadingState,
  AppPageContainer,
  AppPageHeader,
  AppPanel,
  AppStack,
  AppTable,
  AppText,
  type AppTableColumn,
} from "@techraq/ui-react";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight, Plus } from "lucide-react";
import { useNavigate } from "react-router";
import { displayRequestStatus, formatRaisedDate, getRequestTypeIcon, statusTone, type RequestItem } from "./requestData";
import { getMyRequests, MY_REQUESTS_QUERY_KEY } from "./requestApi";

export function MyRequestsPage() {
  const navigate = useNavigate();
  const requestsQuery = useQuery({
    queryKey: MY_REQUESTS_QUERY_KEY,
    queryFn: ({ signal }) => getMyRequests(signal),
  });

  const columns: AppTableColumn<RequestItem>[] = [
    {
      id: "requestNumber",
      header: "ID",
      accessorKey: "requestNumber",
      enableSorting: false,
      size: 120,
      cell: ({ row }) => <AppText>{row.original.requestNumber}</AppText>,
    },
    {
      id: "requestType",
      header: "Request",
      accessorKey: "requestType",
      enableSorting: false,
      size: 420,
      cell: ({ row }) => {
        const Icon = getRequestTypeIcon(row.original.requestType);

        return (
          <AppStack direction="row" gap="md" align="center">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary" aria-hidden="true">
              <Icon aria-hidden="true" className="size-5" />
            </span>
            <div>
              <AppText>{row.original.requestType}</AppText>
              <div><AppText variant="muted">{row.original.resourceEnvironment}</AppText></div>
            </div>
          </AppStack>
        );
      },
    },
    {
      id: "raised",
      header: "Raised",
      enableSorting: false,
      size: 140,
      cell: ({ row }) => formatRaisedDate(row.original.raisedDate),
    },
    {
      id: "status",
      header: "Status",
      accessorKey: "status",
      enableSorting: false,
      size: 160,
      cell: ({ row }) => (
        <AppBadge tone={statusTone(row.original.status)}>
          {displayRequestStatus(row.original.status)}
        </AppBadge>
      ),
    },
    {
      id: "open",
      header: "",
      enableSorting: false,
      size: 56,
      align: "center",
      cell: ({ row }) => (
        <AppLink href={`/infra/requests/${row.original.requestId}`} ariaLabel={`Open ${row.original.requestNumber}`} variant="quiet">
          <ChevronRight aria-hidden="true" className="size-4" />
        </AppLink>
      ),
    },
  ];

  return (
    <AppPageContainer width="wide">
      <AppPageHeader
        title="My requests"
        subtitle="Track the requests you've raised and their current status."
        actions={
          <AppButton startIcon={<Plus aria-hidden />} href="/infra/requests/new">
            New request
          </AppButton>
        }
      />
      {requestsQuery.isSuccess && requestsQuery.data.length > 0 ? (
        <AppPanel flush>
          <AppTable<RequestItem>
            id="my-requests"
            label="My requests"
            hideCaption
            columns={columns}
            data={requestsQuery.data}
            getRowId={(row) => String(row.requestId)}
            getRowLabel={(row) => `${row.requestNumber} ${row.requestType}`}
            onRowClick={(row) => navigate(`/infra/requests/${row.requestId}`)}
            rowKeyboardPathProvided
            density="spacious"
            enablePagination={false}
          />
        </AppPanel>
      ) : null}
      {requestsQuery.isPending ? <AppLoadingState label="Loading your requests..." /> : null}
      {requestsQuery.isError ? (
        <AppErrorState
          error={requestsQuery.error}
          title="Could not load your requests"
          onRetry={() => void requestsQuery.refetch()}
        />
      ) : null}
      {requestsQuery.isSuccess && requestsQuery.data.length === 0 ? (
        <AppEmptyState
          title="No requests yet"
          description="Requests you create will appear here."
          action={<AppButton href="/infra/requests/new">New request</AppButton>}
        />
      ) : null}
    </AppPageContainer>
  );
}
