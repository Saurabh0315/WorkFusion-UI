import { AppAvatar, AppBadge, AppButton, AppGrid, AppLink, AppPageContainer, AppPageHeader, AppSelect, AppStack, AppStatTile, AppText, type AppTableColumn } from "@techraq/ui-react";
import { appToast, DataTable } from "@techraq-platform/platform";
import { Bell, CircleAlert, CircleCheck, Eye, ChevronLeft, ChevronRight, Pencil, Plus, SquarePen } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import {
  canWrite,
  currentWeek,
  dueOf,
  ME,
  projectInfo,
  projectOptions,
  ragTone,
  reports,
  rowsForWeek,
  weekRange,
  weeks,
  type ReportRow,
} from "./weeklyStatusData";

const NEW_PATH = "/pm/weekly-status/new";
const reportPath = (id: string) => `/pm/weekly-status/${id}`;
/** "2026-12-21" as "21 Dec 2026", read as a calendar date (never shifted by a time zone). */
const weekStart = (isoDate: string) => {
  const [y, m, d] = isoDate.split("-").map(Number);
  return `${d} ${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][m - 1]} ${y}`;
};
const whoOptions = [
  { value: "me", label: "My reports" },
  { value: "team", label: "Team leads’ reports" },
];
const reportTone = { Draft: "warn", "Waiting for review": "mute", Reviewed: "ok", Missing: "bad" } as const;

/** A stat tile's caption with a small icon before it. */
const caption = (icon: ReactNode, text: string) => (
  <span className="inline-flex items-center gap-2">
    {icon}
    {text}
  </span>
);

/** Weekly status: status from project managers and team leads, week by week (static data for now). */
export function WeeklyStatusPage() {
  const [weekIndex, setWeekIndex] = useState(weeks.findIndex((w) => w.value === currentWeek));
  const [project, setProject] = useState<string | null>(null);
  const [who, setWho] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sort, setSort] = useState<{ id: string; desc: boolean } | undefined>();

  const week = weeks[weekIndex].value;
  const isCurrent = week === currentWeek;

  const rows = useMemo(() => {
    const list = rowsForWeek(week, project, who);
    if (sort) {
      const key = sort.id as keyof ReportRow;
      list.sort((a, b) => String(a[key] ?? "").localeCompare(String(b[key] ?? "")) * (sort.desc ? -1 : 1));
    }
    return list;
  }, [week, project, who, sort]);

  // Numbers for the whole week (not narrowed by the filters).
  const all = reports.filter((r) => r.week === week);
  const submitted = all.filter((r) => r.state !== "Draft");
  const missing = projectInfo.filter((p) => !submitted.some((r) => r.projectCode === p.code));
  const mine = projectInfo.filter(canWrite);
  const mineDone = mine.filter((p) => submitted.some((r) => r.projectCode === p.code && r.by === ME)).length;

  const pageRows = rows.slice((page - 1) * pageSize, page * pageSize);

  // Same shape as `usePagedQuery`, backed by the static list.
  const paged = {
    state: { page, pageSize, sort, search: "" },
    update: () => undefined,
    query: { data: { items: pageRows, totalCount: rows.length }, error: null, isPending: false, refetch: async () => undefined },
    server: {
      totalCount: rows.length,
      page,
      pageSize,
      sort,
      stale: false,
      onPageChange: setPage,
      onPageSizeChange: (size: number) => {
        setPageSize(size);
        setPage(1);
      },
      onSortChange: (next: { id: string; desc: boolean } | undefined) => {
        setSort(next);
        setPage(1);
      },
    },
  } as unknown as Parameters<typeof DataTable<ReportRow>>[0]["paged"];

  const columns: AppTableColumn<ReportRow>[] = [
    {
      id: "projectName",
      header: "Project",
      accessorKey: "projectName",
      size: 260,
      cell: ({ row }) => (
        <AppStack direction="row" gap="md" align="center">
          <AppBadge tone="info">{row.original.projectCode}</AppBadge>
          <div>
            <div>
              {row.original.state === "Missing" ? <AppText variant="strong">{row.original.projectName}</AppText> : <AppLink href={reportPath(row.original.id)}>{row.original.projectName}</AppLink>}
            </div>
            <div>
              <AppText variant="muted">{row.original.manager}</AppText>
            </div>
          </div>
        </AppStack>
      ),
    },
    {
      id: "by",
      header: "Submitted by",
      accessorKey: "by",
      size: 240,
      cell: ({ row }) =>
        row.original.by ? (
          <AppStack direction="row" gap="md" align="center">
            <AppAvatar name={row.original.by} size="md" />
            <div>
              <div>
                <AppText variant="strong">{row.original.by}</AppText>
              </div>
              <div>
                <AppText variant="muted">{row.original.own ? `${row.original.role} · you` : row.original.role}</AppText>
              </div>
            </div>
          </AppStack>
        ) : (
          <AppText variant="muted">
            {row.original.manager}
            {row.original.lead ? ` or ${row.original.lead}` : ""}
          </AppText>
        ),
    },
    {
      id: "rag",
      header: "Overall status",
      accessorKey: "rag",
      size: 160,
      cell: ({ row }) =>
        row.original.rag ? (
          <AppBadge tone={ragTone[row.original.rag]} dot>
            {row.original.rag}
          </AppBadge>
        ) : (
          "—"
        ),
    },
    {
      id: "state",
      header: "Report",
      accessorKey: "state",
      size: 180,
      cell: ({ row }) => (
        <AppBadge tone={reportTone[row.original.state]} dot>
          {row.original.state}
        </AppBadge>
      ),
    },
    { id: "submittedOn", header: "Submitted on", accessorKey: "submittedOn", enableSorting: false, size: 200, cell: ({ row }) => row.original.submittedOn ?? "—" },
    {
      id: "actions",
      header: "Action",
      enableSorting: false,
      align: "right",
      size: 150,
      cell: ({ row }) => {
        const r = row.original;
        if (r.state === "Missing") {
          return (
            <AppStack direction="row" gap="sm" justify="end">
              <AppButton size="sm" variant="outline" startIcon={<Bell aria-hidden />} onClick={() => appToast.success("Reminder sent", { description: `${r.manager} was reminded about ${r.projectName}.` })}>
                Remind
              </AppButton>
            </AppStack>
          );
        }
        return (
          <AppStack direction="row" gap="sm" justify="end" align="center">
            {r.own ? (
              <AppButton iconOnly size="sm" variant="ghost" ariaLabel={r.state === "Draft" ? `Continue ${r.projectName} draft` : `Update ${r.projectName} report`} href={`${NEW_PATH}?project=${r.projectCode}&week=${week}`}>
                <Pencil aria-hidden />
              </AppButton>
            ) : null}
            <AppButton iconOnly size="sm" variant="ghost" ariaLabel={`Open ${r.projectName} report`} href={reportPath(r.id)}>
              <Eye aria-hidden />
            </AppButton>
          </AppStack>
        );
      },
    },
  ];

  // The header button: the user's own report for the first project they lead (as in the design).
  const target = mine.find((p) => !submitted.some((r) => r.projectCode === p.code && r.by === ME)) ?? mine[0];
  const ownDraft = all.some((r) => r.projectCode === target?.code && r.by === ME && r.state === "Draft");

  const toolbar = (
    <AppStack direction="row" justify="between" align="center" wrap gap="md">
      <AppStack direction="row" gap="md" wrap>
        <AppSelect label="Project" hideLabel width="sm" clearable placeholder="All projects" value={project} options={projectOptions} onValueChange={(v) => { setProject(v); setPage(1); }} />
        <AppSelect label="Reports" hideLabel width="sm" clearable placeholder="Everyone’s reports" value={who} options={whoOptions} onValueChange={(v) => { setWho(v); setPage(1); }} />
      </AppStack>
      <AppText variant="muted">{weekRange(week)}</AppText>
    </AppStack>
  );

  return (
    <AppPageContainer width="wide">
      <AppPageHeader
        title="Weekly status"
        subtitle="Weekly status from project managers and team leads. You review your team’s reports and submit your own."
        actions={
          <AppStack direction="row" gap="md" align="center">
            <div className="flex items-center gap-1 rounded-md border border-border px-1">
              <AppButton iconOnly size="sm" variant="ghost" ariaLabel="Previous week" disabled={weekIndex === 0} onClick={() => { setWeekIndex(weekIndex - 1); setPage(1); }}>
                <ChevronLeft aria-hidden />
              </AppButton>
              <span className="px-3">
                <AppText variant="strong">Week of {weekStart(week)}</AppText>
              </span>
              <AppButton iconOnly size="sm" variant="ghost" ariaLabel="Next week" disabled={weekIndex === weeks.length - 1} onClick={() => { setWeekIndex(weekIndex + 1); setPage(1); }}>
                <ChevronRight aria-hidden />
              </AppButton>
            </div>
            {isCurrent && target ? (
              <AppButton startIcon={<Plus aria-hidden />} href={`${NEW_PATH}?project=${target.code}&week=${week}`}>
                {ownDraft ? "Continue draft" : "Create status"}
              </AppButton>
            ) : null}
          </AppStack>
        }
      />
      <AppStack gap="lg">
        <AppGrid columns={{ base: 1, md: 2, xl: 4 }}>
          <AppStatTile variant="good" label={caption(<CircleCheck aria-hidden className="size-4" />, "Submitted")} labelText="Submitted" value={submitted.length} note={`for ${new Set(submitted.map((r) => r.projectCode)).size} of ${projectInfo.length} projects`} />
          <AppStatTile label={caption(<Eye aria-hidden className="size-4" />, "Waiting for your review")} labelText="Waiting for your review" value={submitted.filter((r) => r.state === "Waiting for review" && r.by !== ME).length} note="From your team leads" />
          <AppStatTile variant="warn" label={caption(<SquarePen aria-hidden className="size-4" />, "Your reports")} labelText="Your reports" value={`${mineDone} of ${mine.length}`} note="Projects you lead" />
          <AppStatTile variant="alert" label={caption(<CircleAlert aria-hidden className="size-4" />, "Missing")} labelText="Missing" value={missing.length} note={isCurrent ? `Due ${dueOf(week)}` : "No report submitted"} />
        </AppGrid>
        <DataTable<ReportRow>
          id="weekly-status"
          label="Weekly status"
          itemName="reports"
          resizable={false}
          toolbar={toolbar}
          columns={columns}
          paged={paged}
          getRowId={(r) => r.id}
          getRowLabel={(r) => `${r.projectName}, ${r.state}`}
          emptyState={{ title: "No reports match", description: "Try another project or filter." }}
        />
      </AppStack>
    </AppPageContainer>
  );
}
