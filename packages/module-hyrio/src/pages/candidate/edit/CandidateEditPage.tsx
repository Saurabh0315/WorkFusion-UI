import { AppPageContainer, useUiTime } from "@techraq/ui-react";
import { RequirePermission } from "@techraq-platform/platform";
import { useParams } from "react-router";
import { emptyProfile } from "../model";
import { ProfileEditor } from "../steps/ProfileEditor";

/** Route /hyrio/candidates/:id/edit: the shared form (the saved profile is not loaded until its endpoint is connected). */
export function CandidateEditPage() {
  const { id } = useParams();
  const { today } = useUiTime();

  return (
    <AppPageContainer width="wide">
      <RequirePermission permission="hyrio.candidates.write">
        <ProfileEditor key={id} initial={emptyProfile(today())} initialId={id} />
      </RequirePermission>
    </AppPageContainer>
  );
}
