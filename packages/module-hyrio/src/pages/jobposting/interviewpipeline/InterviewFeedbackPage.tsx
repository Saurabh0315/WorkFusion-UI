import { zodResolver } from "@hookform/resolvers/zod";
import { AppBadge, AppButton, AppDialog, AppGrid, AppGridItem, AppPageContainer, AppPageHeader, AppPanel, AppStack, AppTable, AppText, AppTooltip, type AppTableColumn } from "@techraq/ui-react";
import { appToast, fieldColumns, FormSelect, FormTextField, RequirePermission } from "@techraq-platform/platform";
import { CalendarClock, CalendarPlus, SquarePen } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useParams } from "react-router";
import { formatDate, interviewTone, pipelineCandidates, pipelineJob } from "./pipelineData";
import { emptyFeedback, feedbackSchema, initialFeedbacks, initialRounds, interviewStatusOptions, label, overallSchema, panelOptions, ratingOptions, recommendationOptions, type FeedbackForm, type FeedbackRow, type OverallForm, type RoundRow } from "./feedbackData";

const Field = ({ label: name, value }: { label: string; value?: string | null }) => (
  <div>
    <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{name}</div>
    <div className="text-sm font-medium break-words">{value || "—"}</div>
  </div>
);

/** Text cut off with an ellipsis, the full value in a tooltip. */
const Clip = ({ value, width = "max-w-48" }: { value: string | null; width?: string }) =>
  value ? (
    <AppTooltip content={value}>
      <span className={`block truncate ${width}`}>{value}</span>
    </AppTooltip>
  ) : (
    <span>—</span>
  );

const toForm = (f: FeedbackRow): FeedbackForm => ({
  panelId: String(f.panelId),
  technicalSkills: f.technicalSkills,
  communicationSkills: f.communicationSkills,
  problemSolvingSkills: f.problemSolvingSkills,
  roleSuitability: f.roleSuitability,
  rating: f.rating,
  recommendation: f.recommendation,
  strengths: f.strengths,
  areasOfImprovement: f.areasOfImprovement,
  feedback: f.feedback,
});

/** Route /hyrio/job-postings/:id/interview-pipeline/:candidateId/feedback: one candidate's feedback, rounds and overall status (static data for now). */
export function InterviewFeedbackPage() {
  const { id, candidateId } = useParams();
  const candidate = pipelineCandidates.find((c) => String(c.id) === candidateId) ?? pipelineCandidates[0]!;
  const backHref = `/hyrio/job-postings/${id}/interview-pipeline`;

  const [feedbacks, setFeedbacks] = useState<FeedbackRow[]>(initialFeedbacks);
  const [rounds] = useState<RoundRow[]>(initialRounds);
  const [overallStatus, setOverallStatus] = useState<string>(candidate.interviewStatus);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingPanel, setEditingPanel] = useState<number | null>(null);

  const feedbackForm = useForm<FeedbackForm>({ resolver: zodResolver(feedbackSchema), defaultValues: emptyFeedback, mode: "onTouched" });
  const overallForm = useForm<OverallForm>({ resolver: zodResolver(overallSchema), defaultValues: { interviewStatus: candidate.interviewStatus, remarks: candidate.remarks ?? "" }, mode: "onTouched" });

  const openFeedback = (row: FeedbackRow | null) => {
    feedbackForm.reset(row ? toForm(row) : emptyFeedback);
    setEditingPanel(row ? row.panelId : null);
    setDialogOpen(true);
  };

  const saveFeedback = feedbackForm.handleSubmit(
    (v) => {
      const panelId = Number(v.panelId);
      const row: FeedbackRow = {
        panelId,
        interviewerName: label(panelOptions, v.panelId ?? ""),
        roundName: rounds[rounds.length - 1]?.roundName ?? "—",
        technicalSkills: v.technicalSkills ?? "",
        communicationSkills: v.communicationSkills ?? "",
        problemSolvingSkills: v.problemSolvingSkills ?? "",
        roleSuitability: v.roleSuitability ?? "",
        rating: v.rating ?? "",
        recommendation: v.recommendation ?? "",
        strengths: v.strengths,
        areasOfImprovement: v.areasOfImprovement,
        feedback: v.feedback,
        submittedOn: new Date().toISOString().slice(0, 10),
      };
      setFeedbacks((all) => (all.some((f) => f.panelId === panelId) ? all.map((f) => (f.panelId === panelId ? row : f)) : [...all, row]));
      setDialogOpen(false);
      appToast.success("Feedback saved");
    },
    () => appToast.warning("Please fix the highlighted fields", { id: "feedback-invalid" }),
  );

  const saveOverall = overallForm.handleSubmit((v) => {
    setOverallStatus(v.interviewStatus ?? overallStatus);
    appToast.success("Interview status updated");
  });

  const feedbackColumns: AppTableColumn<FeedbackRow>[] = [
    { id: "round", header: "Round Name", enableSorting: false, size: 150, accessorKey: "roundName" },
    { id: "interviewer", header: "Interviewer", enableSorting: false, size: 140, accessorKey: "interviewerName" },
    { id: "tech", header: "Technical Skills", enableSorting: false, size: 140, cell: ({ row }) => label(ratingOptions, row.original.technicalSkills) },
    { id: "comm", header: "Communication", enableSorting: false, size: 150, cell: ({ row }) => label(ratingOptions, row.original.communicationSkills) },
    { id: "solving", header: "Problem-Solving", enableSorting: false, size: 150, cell: ({ row }) => label(ratingOptions, row.original.problemSolvingSkills) },
    { id: "fit", header: "Role Fit", enableSorting: false, size: 130, cell: ({ row }) => label(ratingOptions, row.original.roleSuitability) },
    { id: "rating", header: "Rating", enableSorting: false, size: 130, cell: ({ row }) => label(ratingOptions, row.original.rating) },
    { id: "recommendation", header: "Recommendation", enableSorting: false, size: 160, cell: ({ row }) => <AppBadge tone={row.original.recommendation === "1" || row.original.recommendation === "2" ? "ok" : row.original.recommendation === "4" ? "bad" : "mute"}>{label(recommendationOptions, row.original.recommendation)}</AppBadge> },
    { id: "strengths", header: "Strengths", enableSorting: false, size: 180, cell: ({ row }) => <Clip value={row.original.strengths} width="max-w-40" /> },
    { id: "improve", header: "Areas of Improvement", enableSorting: false, size: 200, cell: ({ row }) => <Clip value={row.original.areasOfImprovement} width="max-w-44" /> },
    { id: "feedback", header: "Feedback", enableSorting: false, size: 200, cell: ({ row }) => <Clip value={row.original.feedback} width="max-w-44" /> },
    { id: "submitted", header: "Submitted On", enableSorting: false, size: 130, cell: ({ row }) => formatDate(row.original.submittedOn) },
    {
      id: "actions",
      header: "Action",
      enableSorting: false,
      align: "center",
      size: 90,
      cell: ({ row }) => (
        <div className="[--tr-button-height:2rem]">
          <AppButton iconOnly size="sm" variant="ghost" ariaLabel={`Edit feedback from ${row.original.interviewerName}`} onClick={() => openFeedback(row.original)}>
            <SquarePen aria-hidden="true" />
          </AppButton>
        </div>
      ),
    },
  ];

  const roundColumns: AppTableColumn<RoundRow>[] = [
    { id: "no", header: "S.No", enableSorting: false, size: 80, accessorKey: "roundNumber" },
    { id: "name", header: "Round Name", enableSorting: false, size: 160, accessorKey: "roundName" },
    { id: "date", header: "Date", enableSorting: false, size: 120, cell: ({ row }) => formatDate(row.original.date) },
    { id: "time", header: "Time", enableSorting: false, size: 190, accessorKey: "time" },
    { id: "mode", header: "Mode", enableSorting: false, size: 110, accessorKey: "mode" },
    {
      id: "venue",
      header: "Venue/Link",
      enableSorting: false,
      size: 200,
      cell: ({ row }) =>
        row.original.meetingLink ? (
          <a className="text-primary underline" href={row.original.meetingLink} target="_blank" rel="noopener noreferrer">
            Join Meeting
          </a>
        ) : (
          <Clip value={row.original.venue} />
        ),
    },
    { id: "status", header: "Status", enableSorting: false, size: 130, cell: ({ row }) => <AppBadge tone={interviewTone[row.original.status]} dot>{row.original.status}</AppBadge> },
    { id: "panel", header: "Panel Members", enableSorting: false, size: 200, cell: ({ row }) => <Clip value={row.original.panel.join(", ")} /> },
    {
      id: "actions",
      header: "Action",
      enableSorting: false,
      align: "center",
      size: 90,
      cell: ({ row }) =>
        // Only an interview that is still In Progress can be rescheduled.
        row.original.status === "In Progress" ? (
          <div className="[--tr-button-height:2rem]">
            <AppButton iconOnly size="sm" variant="ghost" ariaLabel={`Reschedule ${row.original.roundName}`} onClick={() => appToast.info("Reschedule interview", { description: `${row.original.roundName}: scheduling opens here once it is connected.` })}>
              <CalendarClock aria-hidden="true" />
            </AppButton>
          </div>
        ) : (
          <span className="text-muted-foreground">—</span>
        ),
    },
  ];

  return (
    <AppPageContainer width="wide">
      <AppPageHeader title="Interview Feedback" subtitle={`${candidate.candidateName} · ${pipelineJob.jobTitle}`} backHref={backHref} backLabel="Back to interview pipeline" />
      <RequirePermission permission="hyrio.jobpostings.read">
        <AppStack gap="lg">
          <AppPanel>
            <AppStack gap="md">
              <AppGrid columns={{ base: 2, md: 3, xl: 6 }}>
                <Field label="Candidate Name" value={candidate.candidateName} />
                <Field label="Candidate Email" value={candidate.candidateEmail} />
                <Field label="Job Code" value={pipelineJob.jobCode} />
                <Field label="Job Title" value={pipelineJob.jobTitle} />
                <Field label="Project Name" value={pipelineJob.projectName} />
                <Field label="Client Name" value={pipelineJob.clientName} />
              </AppGrid>
              {/* No next round once the overall status is Selected, On Hold or Rejected. */}
              {overallStatus === "In Progress" ? (
                <AppStack direction="row">
                  <AppButton startIcon={<CalendarPlus aria-hidden="true" />} onClick={() => appToast.info("Schedule next round", { description: "Scheduling opens here once it is connected." })}>
                    Schedule Next Round
                  </AppButton>
                </AppStack>
              ) : null}
            </AppStack>
          </AppPanel>

          <AppPanel title="Interview Feedbacks" headerActions={<AppButton variant="outline" onClick={() => openFeedback(null)}>Add Feedback</AppButton>} flush>
            <AppTable<FeedbackRow>
              id="hyrio-interview-feedbacks"
              label="Interview feedbacks"
              hideCaption
              columns={feedbackColumns}
              data={feedbacks}
              enablePagination={false}
              getRowId={(r) => String(r.panelId)}
              getRowLabel={(r) => r.interviewerName}
              density="comfortable"
              emptyState={{ title: "No feedback yet", description: "Feedback from the panel appears here once it is submitted." }}
            />
          </AppPanel>

          <AppPanel title="Scheduled Interviews" flush>
            <AppTable<RoundRow>
              id="hyrio-interview-rounds"
              label="Scheduled interviews"
              hideCaption
              columns={roundColumns}
              data={rounds}
              enablePagination={false}
              getRowId={(r) => String(r.id)}
              getRowLabel={(r) => r.roundName}
              density="comfortable"
              emptyState={{ title: "No interviews scheduled", description: "Scheduled rounds appear here." }}
            />
          </AppPanel>

          <form noValidate onSubmit={(e) => void saveOverall(e)}>
            <AppPanel title="Submit Overall Feedback" subtitle="The overall result for this candidate">
              <AppStack gap="md">
                <AppGrid columns={12}>
                  <AppGridItem span={fieldColumns.third}>
                    <FormSelect control={overallForm.control} name="interviewStatus" label="Interview Status" options={interviewStatusOptions} placeholder="Select Interview Status" required />
                  </AppGridItem>
                  <AppGridItem span={fieldColumns.twoThirds ?? 8}>
                    <FormTextField control={overallForm.control} name="remarks" inputType="multiline" minRows={4} maxRows={10} maxLength={1000} label="Remarks" placeholder="Enter remarks" />
                  </AppGridItem>
                </AppGrid>
                <AppStack direction="row" justify="end" gap="sm">
                  <AppButton variant="outline" onClick={() => overallForm.reset({ interviewStatus: null, remarks: "" })}>
                    Clear
                  </AppButton>
                  <AppButton type="submit">Save</AppButton>
                </AppStack>
              </AppStack>
            </AppPanel>
          </form>
        </AppStack>
      </RequirePermission>

      <AppDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title={editingPanel ? "Edit Feedback" : "Add Feedback"}
        description={`${candidate.candidateName} · ${rounds[rounds.length - 1]?.roundName ?? ""}`}
        footer={
          <AppStack direction="row" gap="sm" justify="end">
            <AppButton variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </AppButton>
            <AppButton onClick={() => void saveFeedback()}>Save</AppButton>
          </AppStack>
        }
      >
        <form noValidate onSubmit={(e) => void saveFeedback(e)}>
          <AppStack gap="md">
            <AppGrid columns={12}>
              <AppGridItem span={fieldColumns.third}><FormSelect control={feedbackForm.control} name="panelId" label="Select Interviewer" options={panelOptions} placeholder="Select Interviewer" disabled={editingPanel !== null} required /></AppGridItem>
              <AppGridItem span={fieldColumns.third}><FormSelect control={feedbackForm.control} name="technicalSkills" label="Technical Skills" options={ratingOptions} placeholder="Select Rating" required /></AppGridItem>
              <AppGridItem span={fieldColumns.third}><FormSelect control={feedbackForm.control} name="communicationSkills" label="Communication Skills" options={ratingOptions} placeholder="Select Rating" required /></AppGridItem>
              <AppGridItem span={fieldColumns.third}><FormSelect control={feedbackForm.control} name="problemSolvingSkills" label="Problem-Solving Skills" options={ratingOptions} placeholder="Select Rating" required /></AppGridItem>
              <AppGridItem span={fieldColumns.third}><FormSelect control={feedbackForm.control} name="roleSuitability" label="Role Suitability" options={ratingOptions} placeholder="Select Rating" required /></AppGridItem>
              <AppGridItem span={fieldColumns.third}><FormSelect control={feedbackForm.control} name="rating" label="Overall Rating" options={ratingOptions} placeholder="Select Rating" required /></AppGridItem>
              <AppGridItem span={fieldColumns.third}><FormSelect control={feedbackForm.control} name="recommendation" label="Recommendation" options={recommendationOptions} placeholder="Select Recommendation" required /></AppGridItem>
              <AppGridItem span={fieldColumns.third}><FormTextField control={feedbackForm.control} name="strengths" inputType="text" label="Strengths" placeholder="Enter strengths" /></AppGridItem>
              <AppGridItem span={fieldColumns.third}><FormTextField control={feedbackForm.control} name="areasOfImprovement" inputType="text" label="Areas of Improvement" placeholder="Enter areas of improvement" required /></AppGridItem>
            </AppGrid>
            <FormTextField control={feedbackForm.control} name="feedback" inputType="multiline" minRows={4} maxRows={10} maxLength={2000} label="Feedback" placeholder="Enter feedback" required />
            <AppText variant="muted">Saved feedback is kept on this page only until the interview API is connected.</AppText>
          </AppStack>
        </form>
      </AppDialog>
    </AppPageContainer>
  );
}
