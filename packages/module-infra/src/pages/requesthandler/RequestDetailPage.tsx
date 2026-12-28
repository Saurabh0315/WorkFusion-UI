import {
  AppBadge,
  AppButton,
  AppDialog,
  AppEmptyState,
  AppErrorState,
  AppGrid,
  AppGridItem,
  AppLoadingState,
  AppPageContainer,
  AppPageHeader,
  AppPanel,
  AppStack,
  AppText,
} from "@techraq/ui-react";
import { ApiError, appToast } from "@techraq-platform/platform";
import { Clock3, X } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useNavigate, useParams } from "react-router";
import {
  displayRequestStatus,
  formatRaisedDate,
  formatRequestDate,
  statusTone,
} from "./requestData";
import { cancelRequest, getMyRequests, MY_REQUESTS_QUERY_KEY } from "./requestApi";
import { ApprovalFlow } from "./ApprovalFlow";

const LIST_PATH = "/infra/requests";
const cancellableStatuses = new Set(["draft", "pending", "submitted"]);

export function RequestDetailPage() {
  const { id } = useParams();
  if (id === "REQ-2041") return <RequestDetailPreview />;
  return <LiveRequestDetailPage id={id} />;
}

function RequestDetailPreview() {
  const [withdrawing, setWithdrawing] = useState(false);
  const details = [
    { label: "Request type", value: "Azure Access" },
    { label: "Resource", value: "Azure subscription · tr-prod / rg-kantar-insights" },
    { label: "Access level", value: "Contributor" },
    { label: "Needed by", value: "02 Dec 2026" },
    { label: "Access until", value: "31 Mar 2027 (auto-revoke)" },
    { label: "Project", value: "Kantar Insights Portal" },
    { label: "Justification", value: "Deploy release 2.4 hot-fix pipelines and review App Service logs for the Kantar Insights Portal." },
  ];
  const activity = [
    { text: "Request submitted", by: "Sneha Reddy · 30 Nov, 10:12" },
    { text: "Assigned to Delivery Manager for approval", by: "System · 30 Nov, 10:12" },
    { text: "Reminder sent to Arjun Mehta", by: "System · 30 Nov, 16:00" },
  ];

  return (
    <AppPageContainer width="wide">
      <AppPageHeader
        title="REQ-2041 · Azure Access"
        subtitle="Sample preview · Raised by Sneha Reddy · 30 Nov 2026, 10:12 · Priority: High"
        backHref={LIST_PATH}
        backLabel="Back to my requests"
        actions={
          <AppStack direction="row" gap="md" align="center">
            <AppBadge tone="warn" dot>Step 2 of 5 · Delivery Manager</AppBadge>
            <AppButton variant="outline" startIcon={<X aria-hidden />} onClick={() => setWithdrawing(true)}>
              Withdraw
            </AppButton>
          </AppStack>
        }
      />
      <AppGrid columns={{ base: 1, xl: 3 }}>
        <AppGridItem span={{ base: 1, xl: 2 }}>
          <AppStack gap="lg">
            <AppPanel title="Request details">
              <div className="space-y-2">
                {details.map((detail) => (
                  <div key={detail.label} className="grid grid-cols-1 gap-1 md:grid-cols-[150px_minmax(0,1fr)] md:gap-4">
                    <AppText variant="muted">{detail.label}</AppText>
                    <AppText>{detail.value}</AppText>
                  </div>
                ))}
              </div>
            </AppPanel>
            <AppPanel title="Activity">
              <AppStack gap="md">
                {activity.map((item) => (
                  <div key={item.text} className="flex items-start gap-3">
                    <Clock3 className="mt-1 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                    <div>
                      <div><AppText>{item.text}</AppText></div>
                      <AppText variant="muted">{item.by}</AppText>
                    </div>
                  </div>
                ))}
              </AppStack>
            </AppPanel>
          </AppStack>
        </AppGridItem>
        <AppGridItem span={{ base: 1, xl: 1 }}>
          <AppPanel title="Approval flow">
            <ApprovalFlow currentStep={1} requesterDetail="You · submitted 30 Nov, 10:12" />
          </AppPanel>
        </AppGridItem>
      </AppGrid>
      <AppDialog
        open={withdrawing}
        onOpenChange={setWithdrawing}
        size="md"
        title="Withdraw REQ-2041?"
        description="This is a sample preview; no real request will be withdrawn."
        footer={
          <AppButton variant="outline" onClick={() => setWithdrawing(false)}>
            Close
          </AppButton>
        }
      />
    </AppPageContainer>
  );
}

function LiveRequestDetailPage({ id }: { id: string | undefined }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [withdrawing, setWithdrawing] = useState(false);
  const requestsQuery = useQuery({
    queryKey: MY_REQUESTS_QUERY_KEY,
    queryFn: ({ signal }) => getMyRequests(signal),
  });
  const request = requestsQuery.data?.find(
    (item) => String(item.requestId) === id || item.requestNumber === id,
  );
  const withdrawMutation = useMutation({
    mutationFn: cancelRequest,
    onSuccess: async (withdrawn) => {
      await queryClient.invalidateQueries({ queryKey: MY_REQUESTS_QUERY_KEY });
      appToast.success("Request withdrawn", {
        description: `${withdrawn.requestNumber} was cancelled.`,
      });
      void navigate(LIST_PATH);
    },
    onError: (error) => {
      appToast.error(
        error instanceof ApiError && error.detail
          ? error.detail
          : error instanceof Error
            ? error.message
            : "Could not withdraw the request.",
      );
    },
  });

  const canWithdraw = request && cancellableStatuses.has(request.status.toLowerCase());
  const formatDateTime = (value?: string | null) => {
    if (!value) return undefined;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
  };
  const details = request
    ? [
      { label: "Request category ID", value: request.requestCategoryId?.toString() ?? "Not available" },
        { label: "Request type", value: request.requestType },
        { label: "Resource", value: request.resourceEnvironment },
        { label: "Access level", value: request.accessLevel ?? "Not available" },
        { label: "Needed by", value: request.neededBy ? formatRequestDate(request.neededBy) : "Not available" },
        { label: "Access until", value: request.accessUntil ? formatRequestDate(request.accessUntil) : request.accessUntil === null ? "—" : "Not available" },
        { label: "Project ID", value: request.projectId?.toString() ?? "Not available" },
        { label: "Priority", value: request.priority ?? "Not available" },
        { label: "Justification", value: request.businessJustification ?? "Not available" },
      ]
    : [];
  const subtitle = request
    ? [
        request.requesterId ? `Requester #${request.requesterId}` : undefined,
        formatDateTime(request.createdDate),
        request.priority ? `Priority: ${request.priority}` : undefined,
      ].filter(Boolean).join(" · ")
    : "";

  return (
    <AppPageContainer width="wide">
      {requestsQuery.isPending ? (
        <AppLoadingState label="Loading request..." />
      ) : requestsQuery.isError ? (
        <>
          <AppPageHeader title="Request" backHref={LIST_PATH} backLabel="Back to my requests" />
          <AppErrorState
            error={requestsQuery.error}
            title="Could not load the request"
            onRetry={() => void requestsQuery.refetch()}
          />
        </>
      ) : !request ? (
        <>
          <AppPageHeader title="Request" backHref={LIST_PATH} backLabel="Back to my requests" />
          <AppEmptyState
            title="Request not found"
            description="It may have been removed, or the link is wrong."
            action={<AppButton href={LIST_PATH}>Back to my requests</AppButton>}
          />
        </>
      ) : (
        <>
          <AppPageHeader
            title={`${request.requestNumber} · ${request.requestType}`}
            subtitle={subtitle || `Raised ${formatRaisedDate(request.raisedDate)}`}
            backHref={LIST_PATH}
            backLabel="Back to my requests"
            actions={
              <AppStack direction="row" gap="md" align="center">
                <AppBadge tone={statusTone(request.status)} dot>
                  {displayRequestStatus(request.status)}
                </AppBadge>
                {canWithdraw ? (
                  <AppButton
                    variant="outline"
                    startIcon={<X aria-hidden />}
                    onClick={() => setWithdrawing(true)}
                  >
                    Withdraw
                  </AppButton>
                ) : null}
              </AppStack>
            }
          />
          <AppGrid columns={{ base: 1, xl: 3 }}>
            <AppGridItem span={{ base: 1, xl: 2 }}>
              <AppStack gap="lg">
                <AppPanel title="Request details">
                  <div className="space-y-2">
                    {details.map((detail) => (
                      <div key={detail.label} className="grid grid-cols-1 gap-1 md:grid-cols-[150px_minmax(0,1fr)] md:gap-4">
                        <AppText variant="muted">{detail.label}</AppText>
                        <AppText>{detail.value}</AppText>
                      </div>
                    ))}
                  </div>
                </AppPanel>

                <AppPanel title="Activity">
                  <AppStack gap="md">
                    <div className="flex items-start gap-3">
                      <Clock3 className="mt-1 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                      <div>
                        <AppText>Request created</AppText>
                        <div><AppText variant="muted">
                          {request.createdBy ? `User #${request.createdBy} · ` : ""}
                          {formatDateTime(request.createdDate ?? request.raisedDate)}
                        </AppText></div>
                      </div>
                    </div>
                    {request.modifiedDate ? (
                      <div className="flex items-start gap-3">
                        <Clock3 className="mt-1 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                        <div>
                          <AppText>Request updated</AppText>
                          <div><AppText variant="muted">
                            {request.modifiedBy ? `User #${request.modifiedBy} · ` : ""}
                            {formatDateTime(request.modifiedDate)}
                          </AppText></div>
                        </div>
                      </div>
                    ) : null}
                  </AppStack>
                </AppPanel>
              </AppStack>
            </AppGridItem>
            <AppGridItem span={{ base: 1, xl: 1 }}>
              <AppPanel title="Approval flow">
                <AppStack gap="md">
                  <AppText variant="muted">
                    Example flow only. The API does not provide this request&apos;s approval steps or approvers.
                  </AppText>
                  <ApprovalFlow currentStep={1} requesterDetail="You · submitted 30 Nov, 10:12" />
                </AppStack>
              </AppPanel>
            </AppGridItem>
          </AppGrid>

          <AppDialog
            open={withdrawing}
            onOpenChange={setWithdrawing}
            size="md"
            title={`Withdraw ${request.requestNumber}?`}
            description="This will cancel the request."
            footer={
              <>
                <AppButton variant="outline" onClick={() => setWithdrawing(false)}>
                  Keep request
                </AppButton>
                <AppButton
                  loading={withdrawMutation.isPending}
                  onClick={() => withdrawMutation.mutate(request.requestId)}
                >
                  Withdraw
                </AppButton>
              </>
            }
          />
        </>
      )}
    </AppPageContainer>
  );
}
