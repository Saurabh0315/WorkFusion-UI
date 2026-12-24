import { AppAvatar, AppBadge, AppButton, AppErrorState, AppGrid, AppGridItem, AppKeyValue, AppLoadingState, AppPanel, AppStack, AppTagGroup, AppText, FormatDataType, useUiTime } from "@techraq/ui-react";
import { Flag, TriangleAlert } from "lucide-react";
import { SprintProgress, riskKindTone } from "./parts";
import type { TabProps } from "./tab";
import { milestoneDate, milestoneStatusTone, useMilestones } from "./useMilestones";
import { riskCreatedAt, riskTone, useRisks } from "./useRisks";

/** Overview: about, the current sprint, upcoming milestones, open risks, key facts and leadership. */
export function OverviewTab({ project: p, projectId, ws, today, goTab }: TabProps) {
  const time = useUiTime();
  const milestones = useMilestones(projectId);
  const risks = useRisks(projectId);
  const day = (d: string) => (d ? time.formatData(FormatDataType.Date, d) : "—");
  const sprint = ws.sprints.find((s) => s.status === "Active");
  const upcoming = (milestones.data ?? []).filter((m) => m.status !== "Completed").slice(0, 3);
  const openRisks = (risks.data ?? []).filter((risk) => risk.status !== "Closed").slice(0, 3);
  const leadership = [
    { role: "Project manager", name: p.manager },
    { role: "Lead developer", name: p.leadDeveloper },
    { role: "QA lead", name: p.qaLead },
  ];

  return (
    <AppGrid columns={12}>
      <AppGridItem span={{ base: 12, xl: 8 }}>
        <AppStack gap="md">
          <AppPanel title="About" headingLevel={2}>
            <AppStack gap="md">
              {p.description ? <AppText>{p.description}</AppText> : <AppText variant="muted">No description yet.</AppText>}
              {p.objectives ? (
                <AppStack gap="sm">
                  <AppText variant="strong">Objectives</AppText>
                  <AppText>{p.objectives}</AppText>
                </AppStack>
              ) : null}
              {p.tags.length ? <AppTagGroup label="Tags" items={p.tags.map((t) => ({ value: t, label: t }))} /> : null}
            </AppStack>
          </AppPanel>

          {sprint ? (
            <AppPanel title={`Current sprint · ${sprint.name}`} headingLevel={2}>
              <SprintProgress ws={ws} sprintId={sprint.id} today={today} start={day(sprint.start)} end={day(sprint.end)} active />
            </AppPanel>
          ) : null}

          <AppPanel
            title="Upcoming milestones"
            headingLevel={2}
            headerActions={
              <AppButton variant="ghost" size="sm" onClick={() => goTab("milestones")}>
                All milestones
              </AppButton>
            }
          >
            {projectId === null ? (
              <AppText variant="muted">Milestones are available only for projects saved in the backend.</AppText>
            ) : milestones.isPending ? (
              <AppLoadingState label="Loading milestones" />
            ) : milestones.error ? (
              <AppErrorState error={milestones.error} onRetry={() => void milestones.refetch()} />
            ) : upcoming.length ? (
              <AppStack gap="md">
                {upcoming.map((m) => (
                  <AppStack key={m.milestoneId} direction="row" gap="sm" align="center" justify="between">
                    <AppStack direction="row" gap="sm" align="center">
                      <Flag aria-hidden="true" />
                      <div className="flex flex-col leading-tight">
                        <AppText variant="strong">{m.milestoneName}</AppText>
                        <AppText variant="muted">{day(milestoneDate(m.targetDate))}</AppText>
                      </div>
                    </AppStack>
                    <AppBadge tone={milestoneStatusTone(m.status)}>{m.status || "—"}</AppBadge>
                  </AppStack>
                ))}
              </AppStack>
            ) : (
              <AppText variant="muted">No upcoming milestones.</AppText>
            )}
          </AppPanel>

          <AppPanel
            title="Open risks and blockers"
            headingLevel={2}
            headerActions={
              <AppButton variant="ghost" size="sm" onClick={() => goTab("risks")}>
                All risks
              </AppButton>
            }
          >
            {projectId === null ? (
              <AppText variant="muted">Risks and issues are available only for projects saved in the backend.</AppText>
            ) : risks.isPending ? (
              <AppLoadingState label="Loading risks and issues" />
            ) : risks.error ? (
              <AppErrorState error={risks.error} onRetry={() => void risks.refetch()} />
            ) : openRisks.length ? (
              <AppStack gap="md">
                {openRisks.map((r) => (
                  <AppStack key={r.riskId} direction="row" gap="sm" align="center" justify="between">
                    <AppStack direction="row" gap="sm" align="center">
                      <TriangleAlert aria-hidden="true" />
                      <div className="flex flex-col leading-tight">
                        <AppText variant="strong">
                          {r.type}: {r.title}
                        </AppText>
                        <AppText variant="muted">
                          Owner: {r.ownerName || (r.ownerId === null ? "Unassigned" : `Owner ${r.ownerId}`)} · raised {time.formatData(FormatDataType.DateTime, riskCreatedAt(r.createdAt))}
                        </AppText>
                      </div>
                    </AppStack>
                    <AppBadge tone={riskTone(r.type, riskKindTone)}>{r.type}</AppBadge>
                  </AppStack>
                ))}
              </AppStack>
            ) : (
              <AppText variant="muted">No open risks or blockers.</AppText>
            )}
          </AppPanel>
        </AppStack>
      </AppGridItem>

      <AppGridItem span={{ base: 12, xl: 4 }}>
        <AppStack gap="md">
          <AppPanel title="Key facts" headingLevel={2}>
            <AppKeyValue
              columns="always"
              labelWidth={110}
              items={[
                { label: "Health", value: `${p.health} (checked ${p.healthCheckedAt})` },
                { label: "Start", value: day(p.startDate) },
                { label: "Target end", value: day(p.endDate) },
                { label: "Department", value: p.department },
                { label: "Budget", value: p.budget || "Set by finance" },
              ]}
            />
          </AppPanel>

          <AppPanel
            title="Leadership"
            headingLevel={2}
            headerActions={
              <AppButton variant="ghost" size="sm" onClick={() => goTab("team")}>
                Team ({ws.members.length})
              </AppButton>
            }
          >
            <AppStack gap="md">
              {leadership.map((l) => (
                <AppStack key={l.role} direction="row" gap="sm" align="center">
                  <AppAvatar name={l.name || "Not assigned"} initials={l.name ? undefined : "—"} size="sm" decorative />
                  <div className="flex flex-col leading-tight">
                    <AppText variant="strong">{l.name || "Not assigned"}</AppText>
                    <AppText variant="muted">{l.role}</AppText>
                  </div>
                </AppStack>
              ))}
            </AppStack>
          </AppPanel>
        </AppStack>
      </AppGridItem>
    </AppGrid>
  );
}
