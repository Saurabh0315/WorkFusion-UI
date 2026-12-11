import { AppEmptyState, AppPageContainer, AppPageHeader } from "@techraq/ui-react";
import { RequirePermission } from "@techraq-platform/platform";

/** One requisition and its candidates. Its endpoints (details, hire) are not connected yet. */
export function RequisitionDetailPage() {
  return (
    <RequirePermission permission="hyrio.candidates.read">
      <AppPageContainer width="wide">
        <AppPageHeader title="Requisition" backHref="/hyrio/requisitions" backLabel="Requisitions" />
        <AppEmptyState title="Requisition details are not available yet" description="This page will show the requisition and its candidates once its endpoint is connected." />
      </AppPageContainer>
    </RequirePermission>
  );
}
