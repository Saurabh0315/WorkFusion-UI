import { AppAvatar, AppBadge, AppButton, AppDialog, AppGrid, AppGridItem, AppProgressBar, AppStack, AppText } from "@techraq/ui-react";
import { fieldColumns, FormSelect, type usePagedQuery } from "@techraq-platform/platform";
import { ArrowDown, ArrowUp } from "lucide-react";
import { useId, useState, type FormEventHandler, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import type { ProjectPriority } from "../model";
import type { MilestoneStatus, RiskKind, RiskStatus, Severity, SprintStatus, Task, TaskStatus, TaskType, Workspace } from "./types";

type Tone = "ok" | "warn" | "bad" | "info" | "mute" | "accent";

export const taskTypeTone: Record<TaskType, Tone> = { Story: "ok", Task: "info", Bug: "bad" };
export const taskStatusTone: Record<TaskStatus, Tone> = { "To do": "info", "In progress": "accent", "In review": "warn", Done: "ok" };
export const sprintTone: Record<SprintStatus, Tone> = { Planned: "info", Active: "accent", Completed: "ok" };
export const milestoneTone: Record<MilestoneStatus, Tone> = { Planned: "info", "In progress": "accent", Completed: "ok", Missed: "bad" };
export const riskKindTone: Record<RiskKind, Tone> = { Risk: "warn", Issue: "accent", Blocker: "bad" };
export const severityTone: Record<Severity, Tone> = { Low: "info", Medium: "warn", High: "accent", Critical: "bad" };
export const riskStatusTone: Record<RiskStatus, Tone> = { Open: "bad", Mitigating: "warn", Closed: "ok" };
const priorityTone: Record<ProjectPriority, Tone> = { Low: "mute", Medium: "info", High: "warn", Critical: "bad" };

export const options = (values: readonly (string | number)[]) => values.map((v) => ({ value: String(v), label: String(v) }));
export const pointsOf = (tasks: Task[]) => tasks.reduce((sum, t) => sum + t.points, 0);
export const sprintName = (ws: Workspace, id: string) => (id ? (ws.sprints.find((s) => s.id === id)?.name ?? "—") : "Backlog");
export const daysBetween = (from: string, to: string) => Math.round((new Date(`${to}T00:00:00Z`).getTime() - new Date(`${from}T00:00:00Z`).getTime()) / 864e5);

export function PriorityBadge({ priority }: { priority: ProjectPriority }) {
  return (
    <AppBadge tone={priorityTone[priority]} icon={priority === "Low" ? <ArrowDown aria-hidden="true" /> : <ArrowUp aria-hidden="true" />}>
      {priority}
    </AppBadge>
  );
}

/** An avatar and a name; an empty name reads "Unassigned". */
export function PersonCell({ name, detail }: { name: string; detail?: string }) {
  if (!name) return <AppText variant="muted">Unassigned</AppText>;
  return (
    <AppStack direction="row" gap="sm" align="center">
      <AppAvatar name={name} size="sm" decorative />
      {detail ? (
        <div className="flex flex-col leading-tight">
          <AppText variant="strong">{name}</AppText>
          <AppText variant="muted">{detail}</AppText>
        </div>
      ) : (
        <AppText>{name}</AppText>
      )}
    </AppStack>
  );
}

/** A name over a smaller muted line (a task and its ID). */
export function TwoLine({ title, sub }: { title: ReactNode; sub: ReactNode }) {
  return (
    <div className="flex flex-col leading-tight">
      <AppText variant="strong">{title}</AppText>
      <AppText variant="muted">{sub}</AppText>
    </div>
  );
}

/** The heading line of a tab: a title with a muted description, and the actions at the end. */
export function SectionHead({ title, subtitle, actions }: { title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <AppStack direction="row" justify="between" align="center" wrap gap="md">
      <div className="flex flex-col leading-tight">
        <AppText variant="strong">{title}</AppText>
        {subtitle ? <AppText variant="muted">{subtitle}</AppText> : null}
      </div>
      {actions ? (
        <AppStack direction="row" gap="sm" align="center" wrap>
          {actions}
        </AppStack>
      ) : null}
    </AppStack>
  );
}

/** A sprint's dates, days left, points done and the tasks in each status. */
export function SprintProgress({ ws, sprintId, today, end, start, active }: { ws: Workspace; sprintId: string; today: string; start: string; end: string; active: boolean }) {
  const list = ws.tasks.filter((t) => t.sprintId === sprintId);
  const total = pointsOf(list);
  const done = pointsOf(list.filter((t) => t.status === "Done"));
  const percent = total ? Math.round((done / total) * 100) : 0;
  const left = daysBetween(today, end);
  return (
    <AppStack gap="sm">
      <AppStack direction="row" justify="between" wrap>
        <AppText variant="muted">
          {start} – {end}
        </AppText>
        {active ? <AppText variant="muted">{left >= 0 ? `${left} days left` : `Overdue by ${-left} days`}</AppText> : null}
      </AppStack>
      <AppProgressBar label="Sprint progress" value={percent} valueText={`${percent}%`} />
      <AppStack direction="row" gap="md" wrap>
        {(["To do", "In progress", "In review", "Done"] as const).map((s) => (
          <AppText key={s} variant="muted">
            {s} <AppText variant="strong">{list.filter((t) => t.status === s).length}</AppText>
          </AppText>
        ))}
        <AppText variant="muted">
          {done} of {total} points done
        </AppText>
      </AppStack>
    </AppStack>
  );
}

/** A dialog around a form: Cancel and a submit button in the footer. */
export function FormDialog({ open, onOpenChange, title, description, submitLabel, onSubmit, children, size, leading, loading }: { open: boolean; onOpenChange: (open: boolean) => void; title: string; description?: string; submitLabel: string; onSubmit: FormEventHandler<HTMLFormElement>; children: ReactNode; size?: "sm" | "md" | "lg"; leading?: ReactNode; loading?: boolean }) {
  const formId = useId();
  return (
    <AppDialog
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={description}
      size={size}
      footer={
        <>
          {leading}
          <AppButton variant="outline" disabled={loading} onClick={() => onOpenChange(false)}>
            Cancel
          </AppButton>
          <AppButton type="submit" form={formId} loading={loading}>
            {submitLabel}
          </AppButton>
        </>
      }
    >
      <form id={formId} onSubmit={onSubmit} noValidate>
        {children}
      </form>
    </AppDialog>
  );
}

export interface FilterField {
  key: string;
  label: string;
  options: readonly string[];
}

/** A filters pop-up of selects (one per field, "any" being empty). */
export function FilterDialog({ open, onOpenChange, title, fields, values, onApply }: { open: boolean; onOpenChange: (open: boolean) => void; title: string; fields: FilterField[]; values: Record<string, string | null>; onApply: (values: Record<string, string | null>) => void }) {
  const { control, handleSubmit, reset } = useForm<Record<string, string | null>>({ values });
  const empty = Object.fromEntries(fields.map((f) => [f.key, null]));
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description="Show only the items that match all of these."
      submitLabel="Apply filters"
      onSubmit={(e) => {
        void handleSubmit((v) => {
          onApply(v);
          onOpenChange(false);
        })(e);
      }}
      leading={
        <AppButton
          variant="ghost"
          onClick={() => {
            reset(empty);
            onApply(empty);
            onOpenChange(false);
          }}
        >
          Clear all
        </AppButton>
      }
    >
      <AppGrid columns={12}>
        {fields.map((f) => (
          <AppGridItem key={f.key} span={fieldColumns.half}>
            <FormSelect control={control} name={f.key} label={f.label} options={options(f.options)} placeholder="Any" clearable />
          </AppGridItem>
        ))}
      </AppGrid>
    </FormDialog>
  );
}

type Paged<T> = ReturnType<typeof usePagedQuery<T>>;

/**
 * Pages and sorts a list held in memory, in the shape `DataTable` takes. `sorter(a, b, columnId)` compares two rows for a
 * sortable column.
 */
export function useClientPaged<T>(all: T[], sorter: (a: T, b: T, id: string) => number, defaultSize = 10): Paged<T> {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(defaultSize);
  const [sort, setSort] = useState<{ id: string; desc: boolean } | undefined>(undefined);
  const sorted = sort ? [...all].sort((a, b) => sorter(a, b, sort.id) * (sort.desc ? -1 : 1)) : all;
  const current = Math.min(page, Math.max(1, Math.ceil(sorted.length / pageSize)));
  const items = sorted.slice((current - 1) * pageSize, current * pageSize);
  return {
    state: { page: current, pageSize, sort, search: "" },
    update: () => {},
    query: { data: { items, totalCount: sorted.length, page: current, pageSize }, isPending: false, error: null, refetch: () => Promise.resolve() } as unknown as Paged<T>["query"],
    server: {
      totalCount: sorted.length,
      page: current,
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
  };
}
