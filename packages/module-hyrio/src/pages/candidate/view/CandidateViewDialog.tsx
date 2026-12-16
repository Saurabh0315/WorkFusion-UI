import { AppButton, AppDialog, AppErrorState, AppLoadingState, useUiTime } from "@techraq/ui-react";
import { getCandidateDetailsById } from "@techraq-platform/platform";
import { useQuery } from "@tanstack/react-query";
import { fromDetails } from "../mapping";
import { ProfileSummary } from "./ProfilePreview";

interface CandidateViewDialogProps {
  /** The id of the candidate to show; null keeps the dialog closed. */
  candidateId: string | null;
  onClose: () => void;
}

/** The read-only "Profile preview" of a saved candidate, opened from the candidate list. */
export function CandidateViewDialog({ candidateId, onClose }: CandidateViewDialogProps) {
  const { today } = useUiTime();
  const query = useQuery({
    queryKey: ["hyrio-candidate", candidateId],
    queryFn: async () => fromDetails(await getCandidateDetailsById(candidateId ?? ""), today()),
    enabled: candidateId !== null,
  });

  return (
    <AppDialog
      open={candidateId !== null}
      onOpenChange={(open) => !open && onClose()}
      title="Profile preview"
      description={query.data?.candidateName}
      size="lg"
      footer={<AppButton onClick={onClose}>Close</AppButton>}
    >
      {query.error ? <AppErrorState error={query.error} onRetry={() => void query.refetch()} /> : null}
      {!query.error && !query.data ? <AppLoadingState label="Loading candidate" /> : null}
      {query.data ? <ProfileSummary values={query.data} /> : null}
    </AppDialog>
  );
}
