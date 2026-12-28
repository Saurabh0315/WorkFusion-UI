import { AppBadge, AppGrid, AppGridItem, AppKeyValue, AppNote, AppPanel, AppStack, AppText, FormatDataType, useUiTime } from "@techraq/ui-react";
import { CircleCheck } from "lucide-react";
import type { ReactNode } from "react";
import { pointsOf, riskStatusTone, severityTone } from "../projects/workspace/parts";
import { addDays } from "../projects/workspace/seed";
import { planTone, ragTone, type Rag, type ReportContent, type ReportProject, type WeeklyReport } from "./model";

/** Dates as the report pages show them. */
export function useReportDates() {
  const time = useUiTime();
  const day = (iso: string) => (iso ? time.formatData(FormatDataType.Date, iso) : "—");
  return {
    day,
    week: (monday: string) => `${day(monday)} – ${day(addDays(monday, 6))}`,
    instant: (iso: string | null) => (iso ? time.formatData(FormatDataType.DateTime, iso) : "—"),
  };
}

export function RagBadge({ rag }: { rag: Rag }) {
  return <AppBadge tone={ragTone[rag]}>{rag}</AppBadge>;
}

export function ReportStateBadge({ report }: { report: WeeklyReport }) {
  if (report.status === "Draft") return <AppBadge tone="warn">Draft</AppBadge>;
  return report.reviewed ? <AppBadge tone="ok">Reviewed</AppBadge> : <AppBadge tone="info">Waiting for review</AppBadge>;
}

/** One line of a list inside a panel: content at the start, badges or controls at the end. */
export function ItemRow({ children, end }: { children: ReactNode; end?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-3 border-b border-border py-2.5 last:border-b-0">
      <div className="min-w-0 flex-1 basis-48">{children}</div>
      {end}
    </div>
  );
}

function ItemText({ title, detail }: { title: string; detail: string }) {
  return (
    <div className="flex flex-col leading-tight">
      <AppText>{title}</AppText>
      <AppText variant="muted">{detail}</AppText>
    </div>
  );
}

function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="list-disc space-y-1.5 pl-5">
      {items.map((item, i) => (
        <li key={i}>
          <AppText>{item}</AppText>
        </li>
      ))}
    </ul>
  );
}

/** Live numbers from the project, beside the report. */
export function ProjectNumbers({ ws, due }: { ws: ReportProject["ws"]; due?: string }) {
  const active = ws.sprints.find((s) => s.status === "Active");
  const sprintTasks = active ? ws.tasks.filter((t) => t.sprintId === active.id) : [];
  const next = ws.milestones.filter((m) => m.status !== "Completed").sort((a, b) => a.date.localeCompare(b.date))[0];
  return (
    <AppKeyValue
      columns="always"
      labelWidth={140}
      items={[
        { label: "Tasks done", value: String(ws.tasks.filter((t) => t.status === "Done").length) },
        { label: "Sprint", value: active ? `${active.name} · ${pointsOf(sprintTasks.filter((t) => t.status === "Done"))}/${pointsOf(sprintTasks)} pts` : "No active sprint" },
        { label: "Open risks & issues", value: String(ws.risks.filter((r) => r.status !== "Closed").length) },
        { label: "Next milestone", value: next?.name ?? "—" },
        ...(due ? [{ label: "Due", value: due }] : []),
      ]}
    />
  );
}

/** The report as its reviewer sees it: on the report page and in the editor's preview. */
export function ReportBody({ report: r, ws, headingLevel = 2 }: { report: ReportContent; ws: ReportProject["ws"]; headingLevel?: 2 | 3 }) {
  const dates = useReportDates();
  const tasks = ws.tasks.filter((t) => r.taskIds.includes(t.id));
  const risks = ws.risks.filter((x) => r.riskIds.includes(x.id));
  const half = { base: 12, lg: 6 } as const;

  return (
    <AppStack gap="md">
      <AppPanel title="Overall status" headingLevel={headingLevel} headerActions={<RagBadge rag={r.rag} />}>
        <AppStack gap="md">
          {r.summary ? <AppText>{r.summary}</AppText> : <AppText variant="muted">No summary yet.</AppText>}
          {r.why ? (
            <AppNote variant={r.rag === "Off track" ? "red" : "amber"}>
              <strong>Why {r.rag.toLowerCase()}:</strong> {r.why}
            </AppNote>
          ) : null}
        </AppStack>
      </AppPanel>

      <AppPanel title="Status by area" headingLevel={headingLevel}>
        {r.areas.map((a) => (
          <div key={a.area} className="grid grid-cols-[6rem_1fr] items-center gap-x-4 gap-y-1 border-b border-border py-2.5 last:border-b-0 sm:grid-cols-[7rem_7rem_1fr]">
            <AppText variant="strong">{a.area}</AppText>
            <div>
              <RagBadge rag={a.rag} />
            </div>
            <div className="col-span-2 sm:col-span-1">
              <AppText variant="muted">{a.note || "—"}</AppText>
            </div>
          </div>
        ))}
      </AppPanel>

      {r.lastPlan.length ? (
        <AppPanel title="Last week’s plan" headingLevel={headingLevel}>
          {r.lastPlan.map((x, i) => (
            <ItemRow key={i} end={<AppBadge tone={planTone[x.status]}>{x.status}</AppBadge>}>
              <AppText>{x.item}</AppText>
            </ItemRow>
          ))}
        </AppPanel>
      ) : null}

      <AppGrid columns={12}>
        <AppGridItem span={half}>
          <AppPanel title="Delivered this week" headingLevel={headingLevel} fill>
            <AppStack gap="sm">
              {tasks.length ? (
                <div>
                  {tasks.map((t) => (
                    <ItemRow key={t.id}>
                      <div className="flex items-center gap-3">
                        <CircleCheck aria-hidden="true" className="size-4 shrink-0 text-(--tr-ok-text)" />
                        <ItemText title={t.title} detail={`${t.id} · ${t.points} pts`} />
                      </div>
                    </ItemRow>
                  ))}
                </div>
              ) : null}
              {r.highlights.length ? <Bullets items={r.highlights} /> : null}
              {!tasks.length && !r.highlights.length ? <AppText variant="muted">Nothing listed.</AppText> : null}
            </AppStack>
          </AppPanel>
        </AppGridItem>
        <AppGridItem span={half}>
          <AppPanel title="Plan for next week" headingLevel={headingLevel} fill>
            {r.nextPlan.length ? <Bullets items={r.nextPlan} /> : <AppText variant="muted">Nothing listed.</AppText>}
          </AppPanel>
        </AppGridItem>
        <AppGridItem span={half}>
          <AppPanel title="Risks & issues" headingLevel={headingLevel} fill>
            {risks.length ? (
              risks.map((x) => (
                <ItemRow
                  key={x.id}
                  end={
                    <AppStack direction="row" gap="sm">
                      <AppBadge tone={severityTone[x.severity]}>{x.severity}</AppBadge>
                      <AppBadge tone={riskStatusTone[x.status]}>{x.status}</AppBadge>
                    </AppStack>
                  }
                >
                  <ItemText title={x.title} detail={`${x.id} · ${x.kind} · owner ${x.owner}`} />
                </ItemRow>
              ))
            ) : (
              <AppText variant="muted">No open risks reported.</AppText>
            )}
          </AppPanel>
        </AppGridItem>
        <AppGridItem span={half}>
          <AppPanel title="Help needed" headingLevel={headingLevel} fill>
            {r.help.length ? (
              r.help.map((h, i) => (
                <ItemRow key={i}>
                  <ItemText title={h.request} detail={`From ${h.from || "—"}${h.by ? ` · by ${dates.day(h.by)}` : ""}`} />
                </ItemRow>
              ))
            ) : (
              <AppText variant="muted">Nothing this week.</AppText>
            )}
          </AppPanel>
        </AppGridItem>
      </AppGrid>

      <AppPanel title="Team" headingLevel={headingLevel}>
        <AppStack gap="sm">
          {r.onLeave.length ? (
            <AppText>
              <strong>On leave next week:</strong> {r.onLeave.join(", ")}
            </AppText>
          ) : (
            <AppText variant="muted">No one on leave next week.</AppText>
          )}
          {r.teamNote ? <AppText>{r.teamNote}</AppText> : null}
        </AppStack>
      </AppPanel>
    </AppStack>
  );
}
