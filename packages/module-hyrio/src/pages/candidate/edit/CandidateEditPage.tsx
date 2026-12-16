import { AppErrorState, AppLoadingState, AppPageContainer, useUiTime } from "@techraq/ui-react";
import { getCandidateDetailsById, RequirePermission } from "@techraq-platform/platform";
import { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router";
import { fromDetails } from "../mapping";
import type { ProfileForm } from "../schema";
import { ProfileEditor } from "../steps/ProfileEditor";

/** Route /hyrio/candidates/:id/edit: loads the candidate with getCandidateDetailsById, then shows the shared form filled in. */
export function CandidateEditPage() {
  const { id } = useParams();
  const { today } = useUiTime();
  const [profile, setProfile] = useState<ProfileForm>();
  const [error, setError] = useState<unknown>(null);

  const load = useCallback(async () => {
    setError(null);
    setProfile(undefined);
    try {
      setProfile(fromDetails(await getCandidateDetailsById(id ?? ""), today()));
    } catch (err) {
      setError(err);
    }
  }, [id, today]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <AppPageContainer width="wide">
      <RequirePermission permission="hyrio.candidates.write">
        {error ? <AppErrorState error={error} onRetry={() => void load()} backHref="/hyrio/candidates" backLabel="Back to candidates" /> : null}
        {!error && !profile ? <AppLoadingState label="Loading candidate" /> : null}
        {profile ? <ProfileEditor key={id} initial={profile} initialId={id} /> : null}
      </RequirePermission>
    </AppPageContainer>
  );
}
