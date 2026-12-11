import { useUiTime, AppPageContainer } from "@techraq/ui-react";
import { RequirePermission } from "@techraq-platform/platform";
import { emptyProfile } from "../model";
import { ProfileEditor } from "../steps/ProfileEditor";

/** Route /hyrio/candidates/new: an empty profile. */
export function CandidateAddPage() {
  const { today } = useUiTime();
  return (
    <AppPageContainer width="wide">
      <RequirePermission permission="hyrio.candidates.write">
        <ProfileEditor initial={emptyProfile(today())} />
      </RequirePermission>
    </AppPageContainer>
  );
}
