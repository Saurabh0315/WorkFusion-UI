import { AppBadge, AppButton, AppDialog, AppEmptyState, AppGrid, AppGridItem, AppPageContainer, AppPageHeader, AppPanel, AppStack, AppStepper, AppText, AppTextArea, AppTextBox } from "@techraq/ui-react";
import { appToast } from "@techraq-platform/platform";
import { Send, X } from "lucide-react";
import { useState } from "react";
import { useNavigate, useParams } from "react-router";
import { statusTone, whereItIsNow } from "./requestData";
import { flowSteps, requestDetail } from "./requestDetailData";

const LIST_PATH = "/infra/requests";

/** One request: its details, activity and where it is in the approval flow (static data for now). */
export function RequestDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const detail = requestDetail(id);
  const [comment, setComment] = useState("");
  const [posted, setPosted] = useState<{ text: string; by: string }[]>([]);
  const [withdrawing, setWithdrawing] = useState(false);
  const [reason, setReason] = useState("No longer needed.");

  if (!detail) {
    return (
      <AppPageContainer width="wide">
        <AppPageHeader title="Request" backHref={LIST_PATH} backLabel="Back to my requests" />
        <AppEmptyState title="Request not found" description="It may have been removed, or the link is wrong." action={<AppButton href={LIST_PATH}>Back to my requests</AppButton>} />
      </AppPageContainer>
    );
  }

  const { request } = detail;
  const live = request.status === "Pending" || request.status === "In progress";
  const rejected = request.status === "Rejected";
  const current = request.status === "Provisioned" ? 5 : request.step;
  const steps = flowSteps.map((s, i) => ({ id: String(i), label: `${s.label} · ${s.detail}`, error: rejected && i === 1 }));

  const post = () => {
    const text = comment.trim();
    if (!text) {
      appToast.error("Write a comment first");
      return;
    }
    setPosted((c) => [{ text, by: "Sneha Reddy · just now" }, ...c]);
    setComment("");
    appToast.success("Comment added", { description: "Visible to approvers." });
  };

  const withdraw = () => {
    setWithdrawing(false);
    appToast.success("Request withdrawn", { description: `${request.id} was cancelled.` });
    void navigate(LIST_PATH);
  };

  return (
    <AppPageContainer width="wide">
      <AppPageHeader
        title={`${request.id} · ${request.title}`}
        subtitle={`Raised by Sneha Reddy · ${detail.raisedOn} · Priority: ${detail.priority}`}
        backHref={LIST_PATH}
        backLabel="Back to my requests"
        actions={
          <AppStack direction="row" gap="md" align="center">
            <AppBadge tone={statusTone[request.status]} dot>
              {live ? whereItIsNow(request) : request.status}
            </AppBadge>
            {live ? (
              <AppButton variant="outline" startIcon={<X aria-hidden />} onClick={() => setWithdrawing(true)}>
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
              <div>
                {detail.details.map((d) => (
                  <div key={d.label} className="border-b border-border py-2.5 last:border-b-0">
                    <AppGrid columns={12}>
                      <AppGridItem span={{ base: 12, md: 4 }}>
                        <AppText variant="muted">{d.label}</AppText>
                      </AppGridItem>
                      <AppGridItem span={{ base: 12, md: 8 }}>
                        <AppText>{d.value}</AppText>
                      </AppGridItem>
                    </AppGrid>
                  </div>
                ))}
              </div>
            </AppPanel>

            <AppPanel title="Activity">
              <AppStack gap="md">
                {[...posted, ...detail.activity].map((a, i) => (
                  <div key={`${a.text}-${i}`}>
                    <div>
                      <AppText>{a.text}</AppText>
                    </div>
                    <div>
                      <AppText variant="muted">{a.by}</AppText>
                    </div>
                  </div>
                ))}
                <AppStack direction="row" gap="sm" align="end">
                  <AppTextBox label="Add a comment" hideLabel inputType="text" placeholder="Add a comment…" value={comment} onValueChange={(v) => setComment(v ?? "")} />
                  <AppButton startIcon={<Send aria-hidden />} onClick={post}>
                    Post
                  </AppButton>
                </AppStack>
              </AppStack>
            </AppPanel>
          </AppStack>
        </AppGridItem>

        <AppPanel title="Approval flow">
          <AppStack gap="md">
            <AppStepper label="Approval flow" orientation="vertical" currentIndex={current} steps={steps} />
            <AppText variant="muted">SLA: provisioned within 1 business day.</AppText>
          </AppStack>
        </AppPanel>
      </AppGrid>

      <AppDialog
        open={withdrawing}
        onOpenChange={setWithdrawing}
        size="md"
        title={`Withdraw ${request.id}?`}
        description="Approvers will be notified and the request closed."
        footer={
          <>
            <AppButton variant="outline" onClick={() => setWithdrawing(false)}>
              Keep request
            </AppButton>
            <AppButton onClick={withdraw}>Withdraw</AppButton>
          </>
        }
      >
        <AppTextArea label="Reason (optional)" rows={3} value={reason} onValueChange={(v) => setReason(v ?? "")} />
      </AppDialog>
    </AppPageContainer>
  );
}
