import { AppAvatar, AppBadge, AppButton, AppEmptyState, AppErrorState, AppGrid, AppGridItem, AppLink, AppLoadingState, AppNoPrint, AppPageContainer, AppPageHeader, AppPanel, AppPrintButton, AppStack, AppText } from "@techraq/ui-react";
import { appToast, FormTextField, RequirePermission, useHasPermission } from "@techraq-platform/platform";
import { Check, SquarePen } from "lucide-react";
import { useForm } from "react-hook-form";
import { useParams } from "react-router";
import { editorPath, LIST_PATH, reportPath, type ReportProject, type WeeklyReport } from "./model";
import { ItemRow, ProjectNumbers, RagBadge, ReportBody, useReportDates } from "./parts";
import { canReport, isMine, useWeeklyReports } from "./staticReports";

function Comments({ report, onPost }: { report: WeeklyReport; onPost: (text: string) => void }) {
  const { control, handleSubmit, reset } = useForm({ defaultValues: { comment: "" } });
  const post = handleSubmit(({ comment }) => {
    const text = comment.trim();
    if (!text) {
      appToast.warning("Write a comment first", { id: "weekly-comment-empty" });
      return;
    }
    onPost(text);
    reset();
    appToast.success("Comment posted");
  });

  return (
    <AppPanel title="Comments" headingLevel={2}>
      <AppStack gap="md">
        {report.comments.length ? (
          <div>
            {report.comments.map((c, i) => (
              <ItemRow key={i}>
                <div className="flex items-center gap-3">
                  <AppAvatar name={c.author} size="sm" decorative />
                  <div className="flex flex-col leading-tight">
                    <AppText variant="strong">{c.author}</AppText>
                    <AppText variant="muted">{c.text}</AppText>
                  </div>
                </div>
              </ItemRow>
            ))}
          </div>
        ) : (
          <AppText variant="muted">No comments yet.</AppText>
        )}
        <AppNoPrint>
          <form noValidate onSubmit={(e) => void post(e)} className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <FormTextField control={control} name="comment" inputType="text" label="Add a comment" hideLabel placeholder="Add a comment…" />
            </div>
            <AppButton type="submit">Post</AppButton>
          </form>
        </AppNoPrint>
      </AppStack>
    </AppPanel>
  );
}

function Report({ report: r, rp, others, onReview, onComment }: { report: WeeklyReport; rp: ReportProject; others: WeeklyReport[]; onReview: () => void; onComment: (text: string) => void }) {
  const dates = useReportDates();
  const canWrite = useHasPermission("pm.projects.write");
  const own = isMine(r);
  const draft = r.status === "Draft";

  return (
    <AppStack gap="md">
      <AppPageHeader
        title={`${rp.project.name} · weekly report`}
        subtitle={`${dates.week(r.week)} · by ${r.author}${own ? " (you)" : ""} · ${r.role} · ${draft ? "draft" : `submitted ${dates.instant(r.submittedAt)}`}`}
        backHref={LIST_PATH}
        backLabel="Back to weekly reports"
        status={!own && r.reviewed ? <AppBadge tone="ok">Reviewed</AppBadge> : undefined}
        actions={
          <>
            {own && canWrite && canReport(rp) ? (
              <AppButton variant={draft ? "primary" : "outline"} href={editorPath(r.projectId, r.week)} startIcon={<SquarePen aria-hidden="true" />}>
                {draft ? "Continue draft" : "Update report"}
              </AppButton>
            ) : null}
            {/* The browser's print dialog saves the page as a PDF. */}
            <AppPrintButton>Download PDF</AppPrintButton>
            {!own && !draft && !r.reviewed && canWrite ? (
              <AppButton onClick={onReview} startIcon={<Check aria-hidden="true" />}>
                Mark as reviewed
              </AppButton>
            ) : null}
          </>
        }
      />
      <AppGrid columns={12} align="start">
        <AppGridItem span={{ base: 12, xl: 8 }}>
          <AppStack gap="md">
            <ReportBody report={r} ws={rp.ws} />
            <Comments report={r} onPost={onComment} />
          </AppStack>
        </AppGridItem>
        <AppGridItem span={{ base: 12, xl: 4 }}>
          <AppStack gap="md">
            <AppPanel title="Project numbers" subtitle="Live from the project" headingLevel={2}>
              <AppStack gap="md">
                <ProjectNumbers ws={rp.ws} />
                <AppLink href={`/pm/projects/${r.projectId}`}>Open project</AppLink>
              </AppStack>
            </AppPanel>
            <AppNoPrint>
              <AppPanel title="Other reports for this project" headingLevel={2}>
                {others.length ? (
                  others.map((x) => (
                    <ItemRow key={x.id} end={<RagBadge rag={x.rag} />}>
                      <div className="flex flex-col leading-tight">
                        <AppLink variant="quiet" href={reportPath(x.id)}>
                          {dates.week(x.week)}
                        </AppLink>
                        <AppText variant="muted">
                          {x.author}
                          {isMine(x) ? " (you)" : ""}
                        </AppText>
                      </div>
                    </ItemRow>
                  ))
                ) : (
                  <AppText variant="muted">No other reports.</AppText>
                )}
              </AppPanel>
            </AppNoPrint>
          </AppStack>
        </AppGridItem>
      </AppGrid>
    </AppStack>
  );
}

/** Route /pm/weeklystatus/:id: one report, its comments and the project's live numbers. */
export function ViewWeeklyReportPage() {
  const { id = "" } = useParams();
  const { query, markReviewed, comment } = useWeeklyReports();
  const report = query.data?.reports.find((r) => r.id === id);
  const rp = query.data?.projects.find((p) => p.project.id === report?.projectId);

  return (
    <AppPageContainer width="wide">
      <RequirePermission permission="pm.projects.read">
        {query.isPending ? <AppLoadingState label="Loading weekly report" /> : null}
        {query.error ? <AppErrorState error={query.error} onRetry={() => void query.refetch()} backHref={LIST_PATH} backLabel="Back to weekly reports" /> : null}
        {query.data && report && rp ? (
          <Report
            key={report.id}
            report={report}
            rp={rp}
            others={query.data.reports.filter((x) => x.projectId === report.projectId && x.id !== report.id).sort((a, b) => b.week.localeCompare(a.week) || a.author.localeCompare(b.author))}
            onReview={() => {
              markReviewed(report.id);
              appToast.success("Marked as reviewed", { description: `${report.author}’s report` });
            }}
            onComment={(text) => comment(report.id, text)}
          />
        ) : null}
        {query.data && !(report && rp) ? (
          <AppEmptyState title="Report not found" description="It may have been removed." action={<AppButton href={LIST_PATH}>Back to weekly reports</AppButton>} />
        ) : null}
      </RequirePermission>
    </AppPageContainer>
  );
}
