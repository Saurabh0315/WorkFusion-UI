import { AppBadge, AppButton, AppErrorState, AppGrid, AppLink, AppLoadingState, AppPageContainer, AppPageHeader, AppStack, AppStatTile, AppText, type AppTableColumn } from "@techraq/ui-react";
import { appToast, DataTable, FormSelect, RequirePermission, useHasPermission } from "@techraq-platform/platform";
import { Bell, ChevronLeft, ChevronRight, CircleAlert, CircleCheck, CirclePlus, Eye, SquarePen } from "lucide-react";
import { useEffect, type ReactNode } from "react";
import { useForm, useWatch } from "react-hook-form";
import { useSearchParams } from "react-router";
import { PersonCell, useClientPaged } from "../projects/workspace/parts";
import { addDays } from "../projects/workspace/seed";
import { dueDate, editorPath, mondayOf, reportPath, type ReportProject, type WeeklyReport } from "./model";
import { RagBadge, ReportStateBadge, useReportDates } from "./parts";
import { canReport, isMine, myReport, needsReport, useWeeklyReports } from "./staticReports";

/** A report, or a project whose report for the week is missing. */
interface Row {
  id: string;
  rp: ReportProject;
  report: WeeklyReport | null;
}

const AUTHORS = [
  { value: "me", label: "My reports" },
  { value: "team", label: "Team leads’ reports" },
];

const tileTones = {
  ok: "bg-(--tr-ok-bg) text-(--tr-ok-text)",
  info: "bg-(--tr-info-bg) text-(--tr-info-text)",
  warn: "bg-(--tr-warn-bg) text-(--tr-warn-text)",
  bad: "bg-(--tr-bad-bg) text-(--tr-bad-text)",
};

function Tile({ label, value, note, tone, icon }: { label: string; value: ReactNode; note: string; tone: keyof typeof tileTones; icon: ReactNode }) {
  return (
    <AppStatTile
      labelText={label}
      label={
        <span className="flex items-start justify-between gap-3">
          <span>{label}</span>
          <span aria-hidden="true" className={`flex size-7 shrink-0 items-center justify-center rounded-md ${tileTones[tone]}`}>
            {icon}
          </span>
        </span>
      }
      value={value}
      note={note}
    />
  );
}

/** The button for the user's own report: create it, continue the draft, or view what was submitted. */
function MyReportButton({ projects, reports, week }: { projects: ReportProject[]; reports: WeeklyReport[]; week: string }) {
  const mine = projects.map((rp) => ({ id: rp.project.id, report: myReport(reports, rp.project.id, week) }));
  const target = mine.find((m) => !m.report) ?? mine.find((m) => m.report?.status === "Draft") ?? mine[0];
  if (!target) return null;
  if (!target.report) return <AppButton href={editorPath(target.id, week)} startIcon={<CirclePlus aria-hidden="true" />}>Create report</AppButton>;
  if (target.report.status === "Draft") return <AppButton href={editorPath(target.id, week)} startIcon={<SquarePen aria-hidden="true" />}>Continue draft</AppButton>;
  return <AppButton variant="outline" href={reportPath(target.report.id)} startIcon={<Eye aria-hidden="true" />}>View your report</AppButton>;
}

function Reports({ projects, reports, thisWeek }: { projects: ReportProject[]; reports: WeeklyReport[]; thisWeek: string }) {
  const dates = useReportDates();
  const canWrite = useHasPermission("pm.projects.write");
  const [params, setParams] = useSearchParams();

  // The week and the filters live in the address, so they are kept when the user comes back from a report.
  const asked = params.get("week") ?? "";
  const week = /^\d{4}-\d{2}-\d{2}$/.test(asked) && !Number.isNaN(Date.parse(asked)) && mondayOf(asked) < thisWeek ? mondayOf(asked) : thisWeek;
  const setWeek = (next: string) =>
    setParams((p) => {
      if (next === thisWeek) p.delete("week");
      else p.set("week", next);
      return p;
    });

  const { control } = useForm<{ project: string | null; author: string | null }>({ defaultValues: { project: params.get("project"), author: params.get("author") } });
  const [project, author] = useWatch({ control, name: ["project", "author"] });
  useEffect(() => {
    setParams(
      (p) => {
        if (project) p.set("project", project);
        else p.delete("project");
        if (author) p.set("author", author);
        else p.delete("author");
        return p;
      },
      { replace: true },
    );
    // Only when a filter changes; setParams changes with every address.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project, author]);

  const due = projects.filter(needsReport);
  const mine = canWrite ? due.filter(canReport) : [];
  const ofWeek = reports.filter((r) => r.week === week && due.some((rp) => rp.project.id === r.projectId));
  const submitted = ofWeek.filter((r) => r.status === "Submitted");
  const covered = new Set(submitted.map((r) => r.projectId));
  const missing = due.length - covered.size;

  const rows = due
    .filter((rp) => !project || rp.project.id === project)
    .flatMap((rp): Row[] => {
      const found = ofWeek.filter((r) => r.projectId === rp.project.id && (!author || (author === "me") === isMine(r)));
      if (found.length) return found.map((report) => ({ id: report.id, rp, report }));
      return author ? [] : [{ id: `missing-${rp.project.id}`, rp, report: null }];
    });
  const paged = useClientPaged(rows, () => 0);

  const remind = ({ project: p }: ReportProject) => appToast.success("Reminder sent", { description: `${[p.manager, p.leadDeveloper].filter(Boolean).join(" and ")} · ${p.name}` });

  const columns: AppTableColumn<Row>[] = [
    {
      id: "project",
      header: "Project",
      enableSorting: false,
      minSize: 240,
      cell: ({ row: { original: r } }) => (
        <div className="flex items-center gap-3">
          <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-md bg-(--tr-info-bg) text-caption font-semibold text-(--tr-info-text)">
            {r.rp.project.id.slice(0, 3)}
          </span>
          <div className="flex flex-col leading-tight">
            {r.report ? (
              <AppLink variant="quiet" href={reportPath(r.report.id)}>
                {r.rp.project.name}
              </AppLink>
            ) : (
              <AppText variant="strong">{r.rp.project.name}</AppText>
            )}
            <AppText variant="muted">{r.rp.project.manager}</AppText>
          </div>
        </div>
      ),
    },
    {
      id: "author",
      header: "Submitted by",
      enableSorting: false,
      minSize: 190,
      cell: ({ row: { original: r } }) =>
        r.report ? (
          <PersonCell name={r.report.author} detail={isMine(r.report) ? `${r.report.role} · you` : r.report.role} />
        ) : (
          <AppText variant="muted">{[r.rp.project.manager, r.rp.project.leadDeveloper].filter(Boolean).join(" or ")}</AppText>
        ),
    },
    { id: "rag", header: "Overall status", enableSorting: false, minSize: 120, cell: ({ row }) => (row.original.report ? <RagBadge rag={row.original.report.rag} /> : "—") },
    { id: "state", header: "Report", enableSorting: false, minSize: 150, cell: ({ row }) => (row.original.report ? <ReportStateBadge report={row.original.report} /> : <AppBadge tone="bad">Missing</AppBadge>) },
    { id: "submittedAt", header: "Submitted on", enableSorting: false, minSize: 170, cell: ({ row }) => dates.instant(row.original.report?.submittedAt ?? null) },
    {
      id: "action",
      header: "Action",
      enableSorting: false,
      align: "right",
      minSize: 250,
      cell: ({ row: { original: r } }) => {
        const { id, name } = r.rp.project;
        return (
          <AppStack direction="row" gap="sm" justify="end">
            {r.report ? (
              <>
                <AppButton iconOnly size="sm" variant="ghost" ariaLabel={`Open ${name} report by ${r.report.author}`} href={reportPath(r.report.id)}>
                  <Eye aria-hidden="true" />
                </AppButton>
                {canWrite && isMine(r.report) ? (
                  <AppButton iconOnly size="sm" variant="ghost" ariaLabel={`${r.report.status === "Draft" ? "Continue draft" : "Update report"} for ${name}`} href={editorPath(id, week)}>
                    <SquarePen aria-hidden="true" />
                  </AppButton>
                ) : null}
              </>
            ) : (
              <>
                {canWrite && canReport(r.rp) ? (
                  <AppButton size="sm" variant="outline" href={editorPath(id, week)} startIcon={<CirclePlus aria-hidden="true" />}>
                    Create report
                  </AppButton>
                ) : null}
                <AppButton size="sm" variant="outline" ariaLabel={`Remind ${name}`} onClick={() => remind(r.rp)} startIcon={<Bell aria-hidden="true" />}>
                  Remind
                </AppButton>
              </>
            )}
          </AppStack>
        );
      },
    },
  ];

  return (
    <AppStack gap="md">
      <AppPageHeader
        title="Weekly reports"
        subtitle="Weekly status from project managers and team leads. You review your team’s reports and submit your own."
        actions={
          <AppStack direction="row" gap="sm" align="center" wrap>
            <AppButton iconOnly variant="outline" ariaLabel="Previous week" onClick={() => setWeek(addDays(week, -7))}>
              <ChevronLeft aria-hidden="true" />
            </AppButton>
            <span aria-live="polite">
              <AppText variant="strong">Week of {dates.day(week)}</AppText>
            </span>
            <AppButton iconOnly variant="outline" ariaLabel="Next week" disabled={week >= thisWeek} focusableWhenDisabled onClick={() => setWeek(addDays(week, 7))}>
              <ChevronRight aria-hidden="true" />
            </AppButton>
            <MyReportButton projects={mine} reports={reports} week={week} />
          </AppStack>
        }
      />

      <AppGrid columns={{ base: 1, sm: 2, xl: 4 }}>
        <Tile label="Submitted" value={submitted.length} note={`for ${covered.size} of ${due.length} projects`} tone="ok" icon={<CircleCheck className="size-4" />} />
        <Tile label="Waiting for your review" value={submitted.filter((r) => !r.reviewed && !isMine(r)).length} note="From your team leads" tone="info" icon={<Eye className="size-4" />} />
        <Tile label="Your reports" value={`${mine.filter((rp) => myReport(reports, rp.project.id, week)?.status === "Submitted").length} of ${mine.length}`} note="Projects you lead" tone="warn" icon={<SquarePen className="size-4" />} />
        <Tile label="Missing" value={missing} note={week === thisWeek ? `Due ${dates.day(dueDate(week))}, 6:00 pm` : "No report submitted"} tone="bad" icon={<CircleAlert className="size-4" />} />
      </AppGrid>

      <DataTable<Row>
        id="pm-weekly-reports"
        label="Weekly reports"
        itemName="reports"
        columns={columns}
        paged={paged}
        getRowId={(r) => r.id}
        getRowLabel={(r) => `${r.rp.project.name}, ${r.report ? r.report.author : "missing"}`}
        resizable={false}
        hideSinglePagePagination
        emptyState={{ title: "No reports match", description: "Choose another project, author or week." }}
        toolbar={
          <div className="flex flex-wrap items-center gap-3 border-b border-border p-3">
            <div className="w-full sm:w-60">
              <FormSelect control={control} name="project" label="Project" hideLabel placeholder="All projects" options={due.map(({ project: p }) => ({ value: p.id, label: p.name }))} />
            </div>
            <div className="w-full sm:w-52">
              <FormSelect control={control} name="author" label="Submitted by" hideLabel placeholder="Everyone’s reports" options={AUTHORS} />
            </div>
            <div className="sm:ml-auto">
              <AppText variant="muted">{dates.week(week)}</AppText>
            </div>
          </div>
        }
      />
    </AppStack>
  );
}

/** Route /pm/weeklystatus: who has reported for a week, and what is waiting for review. */
export function WeeklyStatusListPage() {
  const { query, thisWeek } = useWeeklyReports();
  return (
    <AppPageContainer width="wide">
      <RequirePermission permission="pm.projects.read">
        {query.isPending ? <AppLoadingState label="Loading weekly reports" /> : null}
        {query.error ? <AppErrorState error={query.error} onRetry={() => void query.refetch()} /> : null}
        {query.data ? <Reports {...query.data} thisWeek={thisWeek} /> : null}
      </RequirePermission>
    </AppPageContainer>
  );
}
