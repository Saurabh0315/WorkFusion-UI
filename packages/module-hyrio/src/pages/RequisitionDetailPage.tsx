import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AppBadge,
  AppButton,
  AppErrorState,
  AppKeyValue,
  AppLoadingState,
  AppPageContainer,
  AppPageHeader,
  AppPanel,
  AppStack,
  AppTable,
  FormatDataType,
  useConfirm,
  useUiTime,
  useUiToast,
  type AppTableColumn,
} from "@techraq/ui-react";
import { api, ApiError, RequirePermission, useHasPermission } from "@techraq-platform/platform";
import { UserPlus } from "lucide-react";
import { useParams } from "react-router";
import { candidateStage, requisitionStatus, type CandidateListItem, type RequisitionDetail } from "../model";

/** One requisition and its candidates; a candidate at the Offer stage can be hired (creates the employee in HRMS). */
export function RequisitionDetailPage() {
  const { id = "" } = useParams();
  const time = useUiTime();
  const toast = useUiToast();
  const confirm = useConfirm();
  const queryClient = useQueryClient();
  const canHire = useHasPermission("hyrio.hire");
  const requisition = useQuery({ queryKey: ["hyrio-requisition", id], queryFn: ({ signal }) => api.get<RequisitionDetail>(`/hyrio/requisitions/${id}`, signal) });

  const hire = useMutation({
    mutationFn: (candidate: CandidateListItem) =>
      api.post<{ employeeId: string }>(`/hyrio/candidates/${candidate.id}/hire`, { joinedOn: time.today(), designation: requisition.data?.title ?? null, location: null }),
    onSuccess: (_, candidate) => {
      toast.success(`${candidate.fullName} is now an employee`, { description: "Infra will create their user account." });
      void queryClient.invalidateQueries({ queryKey: ["hyrio-requisition", id] });
      void queryClient.invalidateQueries({ queryKey: ["hyrio-employees"] });
    },
    onError: (error) => toast.error(error instanceof ApiError && error.detail ? error.detail : "Couldn't hire the candidate."),
  });

  const hireCandidate = async (candidate: CandidateListItem) => {
    const ok = await confirm({
      title: `Hire ${candidate.fullName}?`,
      message: "This creates their employee record (joining today) and starts their onboarding.",
      confirmLabel: "Hire",
    });
    if (ok) hire.mutate(candidate);
  };

  const columns: AppTableColumn<CandidateListItem>[] = [
    { id: "fullName", header: "Candidate", accessorKey: "fullName" },
    { id: "email", header: "Email", accessorKey: "email" },
    {
      id: "stage",
      header: "Stage",
      cell: ({ row }) => <AppBadge tone={candidateStage[row.original.stage].tone}>{candidateStage[row.original.stage].label}</AppBadge>,
    },
    {
      id: "actions",
      header: "Actions",
      enableSorting: false,
      cell: ({ row }) =>
        row.original.stage === "Offer" && canHire ? (
          <AppButton size="sm" variant="outline" startIcon={<UserPlus aria-hidden="true" />} loading={hire.isPending && hire.variables?.id === row.original.id} onClick={() => void hireCandidate(row.original)}>
            Hire
          </AppButton>
        ) : null,
    },
  ];

  return (
    <RequirePermission permission="hyrio.candidates.read">
      {requisition.isPending ? (
        <AppLoadingState label="Loading requisition" />
      ) : requisition.isError ? (
        <AppPageContainer>
          <AppErrorState error={requisition.error} onRetry={() => void requisition.refetch()} backHref="/hyrio/requisitions" backLabel="Back to requisitions" />
        </AppPageContainer>
      ) : (
        <AppPageContainer width="wide">
          <AppPageHeader
            title={requisition.data.title}
            backHref="/hyrio/requisitions"
            backLabel="Requisitions"
            subtitle={`${requisition.data.code} · ${requisition.data.department}`}
            status={<AppBadge tone={requisitionStatus[requisition.data.status].tone}>{requisitionStatus[requisition.data.status].label}</AppBadge>}
          />
          <AppStack gap="lg">
            <AppPanel title="Details">
              <AppKeyValue
                items={[
                  { label: "Hiring manager", value: requisition.data.hiringManager },
                  { label: "Openings", value: String(requisition.data.openings) },
                  { label: "Opened", value: time.formatData(FormatDataType.Date, requisition.data.openedOn) },
                ]}
              />
            </AppPanel>
            <AppPanel title="Candidates" flush>
              <AppTable<CandidateListItem>
                id="candidates"
                label="Candidates"
                hideCaption
                columns={columns}
                data={requisition.data.candidates}
                getRowId={(c) => c.id}
                getRowLabel={(c) => c.fullName}
                enablePagination={false}
                emptyState={{ title: "No candidates yet" }}
              />
            </AppPanel>
          </AppStack>
        </AppPageContainer>
      )}
    </RequirePermission>
  );
}
