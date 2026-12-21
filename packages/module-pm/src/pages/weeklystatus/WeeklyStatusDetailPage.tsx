import { AppAlert, AppBadge, AppButton, AppEmptyState, AppGrid, AppGridItem, AppLink, AppPageContainer, AppPageHeader, AppPanel, AppStack, AppText, AppTextBox } from "@techraq/ui-react";
import { appToast } from "@techraq-platform/platform";
import { Check, Download, Pencil, Send } from "lucide-react";
import { useState, type ReactNode } from "react";
import { useParams } from "react-router";
import { otherReports, reportDetail } from "./statusDetailData";
import { ME, ragTone, weekLabel } from "./weeklyStatusData";

const LIST_PATH = "/pm/weekly-status";
const severityTone = { High: "bad", Medium: "warn", Low: "mute" } as const;
const outcomeTone = { Done: "ok", "Carried over": "warn", Dropped: "mute" } as const;

function Bullets({ items, empty }: { items: string[]; empty: string }) {
  if (!items.length) return <AppText variant="muted">{empty}</AppText>;
  return (
    <ul className="list-disc space-y-1 pl-5">
      {items.map((x) => (
        <li key={x}>
          <AppText>{x}</AppText>
        </li>
      ))}
    </ul>
  );
}

function Row({ children }: { children: ReactNode }) {
  return <div className="border-b border-border py-2.5 last:border-b-0">{children}</div>;
}

/** One weekly status, as reviewers see it: status, areas, plans, risks, help, team, comments (static data for now). */
export function WeeklyStatusDetailPage() {
  const { id } = useParams();
  const report = reportDetail(id);
  const [reviewed, setReviewed] = useState(false);
  const [comment, setComment] = useState("");
  const [posted, setPosted] = useState<{ who: string; text: string }[]>([]);

  if (!report) {
    return (
      <AppPageContainer width="wide">
        <AppPageHeader title="Weekly status" backHref={LIST_PATH} backLabel="Back to weekly status" />
        <AppEmptyState title="Report not found" description="It may have been removed, or the link is wrong." action={<AppButton href={LIST_PATH}>Back to weekly status</AppButton>} />
      </AppPageContainer>
    );
  }

  const { project, by, role, rag } = report;
  const own = by === ME;
  const isReviewed = reviewed || report.state === "Reviewed";
  const comments = [...report.comments, ...posted];
  const others = otherReports(project.code, report.id);

  const post = () => {
    const text = comment.trim();
    if (!text) {
      appToast.error("Write a comment first");
      return;
    }
    setPosted((c) => [...c, { who: ME, text }]);
    setComment("");
    appToast.success("Comment added", { description: "Visible to the author and reviewers." });
  };

  return (
    <AppPageContainer width="wide">
      <AppPageHeader
        title={`${project.name} · weekly status`}
        subtitle={`${weekLabel(report.week)} · by ${by}${own ? " (you)" : ""} · ${role}${report.state === "Draft" ? " · draft" : ` · submitted ${report.submittedOn}`}`}
        backHref={LIST_PATH}
        backLabel="Back to weekly status"
        actions={
          <AppStack direction="row" gap="md" align="center">
            {own ? (
              <AppButton variant={report.state === "Draft" ? undefined : "outline"} startIcon={<Pencil aria-hidden />} href={`${LIST_PATH}/new?project=${project.code}&week=${report.week}`}>
                {report.state === "Draft" ? "Continue draft" : "Update report"}
              </AppButton>
            ) : null}
            <AppButton variant="outline" startIcon={<Download aria-hidden />} onClick={() => appToast.success("Report downloaded", { description: `${project.code}-weekly-${report.week}.pdf` })}>
              Download PDF
            </AppButton>
            {!own && report.state !== "Draft" ? (
              isReviewed ? (
                <AppBadge tone="ok">Reviewed</AppBadge>
              ) : (
                <AppButton
                  startIcon={<Check aria-hidden />}
                  onClick={() => {
                    setReviewed(true);
                    appToast.success("Marked as reviewed", { description: `${project.name} · ${weekLabel(report.week)}` });
                  }}
                >
                  Mark as reviewed
                </AppButton>
              )
            ) : null}
          </AppStack>
        }
      />
      <AppGrid columns={{ base: 1, xl: 3 }}>
        <AppGridItem span={{ base: 1, xl: 2 }}>
          <AppStack gap="lg">
            <AppPanel
              title="Overall status"
              subtitle={
                <AppBadge tone={ragTone[rag]} dot>
                  {rag}
                </AppBadge>
              }
            >
              <AppStack gap="md">
                <AppText>{report.summary}</AppText>
                {report.why ? (
                  <AppAlert tone="warning">
                    Why {rag.toLowerCase()}: {report.why}
                  </AppAlert>
                ) : null}
              </AppStack>
            </AppPanel>

            <AppPanel title="Status by area">
              <div>
                {report.areas.map((a) => (
                  <Row key={a.area}>
                    <AppGrid columns={12}>
                      <AppGridItem span={{ base: 12, md: 3 }}>
                        <AppText variant="strong">{a.area}</AppText>
                      </AppGridItem>
                      <AppGridItem span={{ base: 12, md: 3 }}>
                        <AppBadge tone={ragTone[a.rag]} dot>
                          {a.rag}
                        </AppBadge>
                      </AppGridItem>
                      <AppGridItem span={{ base: 12, md: 6 }}>
                        <AppText variant="muted">{a.note || "—"}</AppText>
                      </AppGridItem>
                    </AppGrid>
                  </Row>
                ))}
              </div>
            </AppPanel>

            {report.last.length ? (
              <AppPanel title="Last week’s plan">
                <div>
                  {report.last.map((l) => (
                    <Row key={l.item}>
                      <AppStack direction="row" justify="between" align="center" gap="md">
                        <AppText>{l.item}</AppText>
                        <AppBadge tone={outcomeTone[l.status]}>{l.status}</AppBadge>
                      </AppStack>
                    </Row>
                  ))}
                </div>
              </AppPanel>
            ) : null}

            <AppGrid columns={{ base: 1, md: 2 }}>
              <AppPanel title="Delivered this week">
                <AppStack gap="md">
                  {report.delivered.map((t) => (
                    <div key={t.meta}>
                      <div>
                        <AppText variant="strong">{t.title}</AppText>
                      </div>
                      <div>
                        <AppText variant="muted">{t.meta}</AppText>
                      </div>
                    </div>
                  ))}
                  <Bullets items={report.highlights} empty="Nothing listed." />
                </AppStack>
              </AppPanel>
              <AppPanel title="Plan for next week">
                <Bullets items={report.next} empty="Nothing listed." />
              </AppPanel>
            </AppGrid>

            <AppGrid columns={{ base: 1, md: 2 }}>
              <AppPanel title="Risks & issues">
                {report.risks.length ? (
                  <div>
                    {report.risks.map((r) => (
                      <Row key={r.id}>
                        <AppStack direction="row" justify="between" align="start" gap="md">
                          <div>
                            <div>
                              <AppText variant="strong">{r.title}</AppText>
                            </div>
                            <div>
                              <AppText variant="muted">
                                {r.id} · {r.kind} · owner {r.owner}
                              </AppText>
                            </div>
                          </div>
                          <AppBadge tone={severityTone[r.severity]}>{r.severity}</AppBadge>
                        </AppStack>
                      </Row>
                    ))}
                  </div>
                ) : (
                  <AppText variant="muted">No open risks reported.</AppText>
                )}
              </AppPanel>
              <AppPanel title="Help needed">
                {report.help.length ? (
                  <div>
                    {report.help.map((h) => (
                      <Row key={h.what}>
                        <div>
                          <AppText variant="strong">{h.what}</AppText>
                        </div>
                        <div>
                          <AppText variant="muted">
                            From {h.from} · by {h.by}
                          </AppText>
                        </div>
                      </Row>
                    ))}
                  </div>
                ) : (
                  <AppText variant="muted">Nothing this week.</AppText>
                )}
              </AppPanel>
            </AppGrid>

            <AppPanel title="Team">
              <AppStack gap="sm">
                <AppText>{report.leave.length ? `On leave next week: ${report.leave.join(", ")}` : "No one on leave next week."}</AppText>
                {report.teamNote ? <AppText variant="muted">{report.teamNote}</AppText> : null}
              </AppStack>
            </AppPanel>

            <AppPanel title="Comments">
              <AppStack gap="md">
                {comments.length ? (
                  comments.map((c, i) => (
                    <div key={`${c.who}-${i}`}>
                      <div>
                        <AppText variant="strong">{c.who}</AppText>
                      </div>
                      <div>
                        <AppText variant="muted">{c.text}</AppText>
                      </div>
                    </div>
                  ))
                ) : (
                  <AppText variant="muted">No comments yet.</AppText>
                )}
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

        <AppStack gap="lg">
          <AppPanel title="Project numbers" subtitle="Live from the project">
            <AppStack gap="md">
              {[
                ["Tasks done", project.numbers.tasksDone],
                ["Sprint", project.numbers.sprint],
                ["Open risks & issues", project.numbers.openRisks],
                ["Next milestone", project.numbers.milestone],
              ].map(([label, value]) => (
                <AppStack key={label} direction="row" justify="between" gap="md">
                  <AppText variant="muted">{label}</AppText>
                  <AppText variant="strong">{value}</AppText>
                </AppStack>
              ))}
            </AppStack>
          </AppPanel>

          <AppPanel title="Other reports for this project">
            {others.length ? (
              <div>
                {others.map((o) => (
                  <Row key={o.id}>
                    <AppStack direction="row" justify="between" align="center" gap="md">
                      <div>
                        <div>
                          <AppLink href={`${LIST_PATH}/${o.id}`}>{weekLabel(o.week)}</AppLink>
                        </div>
                        <div>
                          <AppText variant="muted">
                            {o.by}
                            {o.by === ME ? " (you)" : ""}
                          </AppText>
                        </div>
                      </div>
                      <AppBadge tone={ragTone[o.rag]} dot>
                        {o.rag}
                      </AppBadge>
                    </AppStack>
                  </Row>
                ))}
              </div>
            ) : (
              <AppText variant="muted">No other reports.</AppText>
            )}
          </AppPanel>
        </AppStack>
      </AppGrid>
    </AppPageContainer>
  );
}
