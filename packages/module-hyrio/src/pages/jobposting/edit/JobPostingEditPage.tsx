import { AppErrorState, AppLoadingState, AppPageContainer } from "@techraq/ui-react";
import { getJobPostingById, RequirePermission } from "@techraq-platform/platform";
import { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router";
import { JobPostingEditor } from "../JobPostingEditor";
import { fromDetails } from "../schema";
import { staticJobPostingById, USE_STATIC_JOB_DATA } from "../staticData";

/** Route /hyrio/job-postings/:id/edit: loads the job post with getJobPostingById, then shows the shared form filled in. */
export function JobPostingEditPage() {
  const { id } = useParams();
  const [loaded, setLoaded] = useState<ReturnType<typeof fromDetails>>();
  const [error, setError] = useState<unknown>(null);

  const load = useCallback(async () => {
    setError(null);
    setLoaded(undefined);
    try {
      setLoaded(fromDetails(USE_STATIC_JOB_DATA ? staticJobPostingById(id ?? "") : await getJobPostingById(id ?? "")));
    } catch (err) {
      setError(err);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <AppPageContainer width="wide">
      <RequirePermission permission="hyrio.jobpostings.write">
        {error ? <AppErrorState error={error} onRetry={() => void load()} backHref="/hyrio/job-postings" backLabel="Back to job postings" /> : null}
        {!error && !loaded ? <AppLoadingState label="Loading job post" /> : null}
        {loaded ? <JobPostingEditor key={id} initial={loaded.form} initialId={id} jobCode={loaded.jobCode} /> : null}
      </RequirePermission>
    </AppPageContainer>
  );
}
