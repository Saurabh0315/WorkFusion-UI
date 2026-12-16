import { AppErrorState, AppLoadingState, AppPageContainer } from "@techraq/ui-react";
import { getJobPostingById, RequirePermission } from "@techraq-platform/platform";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { JobPostingEditor } from "../JobPostingEditor";
import { staticJobPostingById, USE_STATIC_JOB_DATA } from "../staticData";
import { emptyJobPosting, fromDetails, type JobPostingForm } from "../schema";

/** Route /hyrio/job-postings/new: an empty form, or a copy of another job post when the URL has ?clone=<id>. */
export function JobPostingAddPage() {
  const cloneId = useSearchParams()[0].get("clone");
  const [initial, setInitial] = useState<JobPostingForm | null>(cloneId ? null : emptyJobPosting);
  const [error, setError] = useState<unknown>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!cloneId) return;
    let live = true;
    setError(null);
    (USE_STATIC_JOB_DATA ? Promise.resolve(staticJobPostingById(cloneId)) : getJobPostingById(cloneId))
      .then((raw) => live && setInitial(fromDetails(raw, true).form))
      .catch((e) => live && setError(e));
    return () => {
      live = false;
    };
  }, [cloneId, attempt]);

  return (
    <AppPageContainer width="wide">
      <RequirePermission permission="hyrio.jobpostings.write">
        {error ? <AppErrorState error={error} onRetry={() => setAttempt((n) => n + 1)} /> : initial ? <JobPostingEditor key={cloneId ?? "new"} initial={initial} /> : <AppLoadingState label="Loading job post" />}
      </RequirePermission>
    </AppPageContainer>
  );
}
