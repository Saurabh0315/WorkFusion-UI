import { zodResolver } from "@hookform/resolvers/zod";
import { AppBadge, AppButton, AppEmptyState, AppGrid, AppGridItem, AppPanel, AppStack, AppText, FormatDataType, useUiTime } from "@techraq/ui-react";
import { appToast, ConfirmDialog, fieldColumns, FormDateField, FormSelect, FormTextField } from "@techraq-platform/platform";
import { CirclePlus, Check, Play, SquarePen, Trash2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { FormDialog, SectionHead, SprintProgress, pointsOf, sprintTone } from "./parts";
import type { TabProps } from "./tab";
import type { Sprint } from "./types";
import { logActivity } from "./useWorkspace";

const sprintSchema = z
  .object({ name: z.string().trim().min(1, "Enter the sprint name."), goal: z.string(), start: z.string({ error: "Choose the start date." }).min(1, "Choose the start date."), end: z.string({ error: "Choose the end date." }).min(1, "Choose the end date.") })
  .refine((v) => !v.start || !v.end || v.end >= v.start, { path: ["end"], message: "The end date is before the start date." });
type SprintForm = z.infer<typeof sprintSchema>;

function SprintDialog({ open, onOpenChange, sprint, nextName, onSave }: { open: boolean; onOpenChange: (open: boolean) => void; sprint: Sprint | null; nextName: string; onSave: (v: SprintForm) => void }) {
  const { control, handleSubmit } = useForm<SprintForm>({ resolver: zodResolver(sprintSchema), values: sprint ? { name: sprint.name, goal: sprint.goal, start: sprint.start, end: sprint.end } : { name: nextName, goal: "", start: "", end: "" } });
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={sprint ? `Edit ${sprint.name}` : "Create sprint"}
      description="Sprints are usually 2 weeks long"
      submitLabel={sprint ? "Save changes" : "Create sprint"}
      onSubmit={(e) => {
        void handleSubmit((v) => {
          onSave(v);
          onOpenChange(false);
        })(e);
      }}
    >
      <AppGrid columns={12}>
        <AppGridItem span={fieldColumns.full}>
          <FormTextField control={control} name="name" inputType="text" label="Sprint name" required />
        </AppGridItem>
        <AppGridItem span={fieldColumns.full}>
          <FormTextField control={control} name="goal" inputType="multiline" minRows={2} label="Sprint goal" placeholder="What should this sprint deliver?" />
        </AppGridItem>
        <AppGridItem span={fieldColumns.half}>
          <FormDateField control={control} name="start" label="Start date" required />
        </AppGridItem>
        <AppGridItem span={fieldColumns.half}>
          <FormDateField control={control} name="end" label="End date" required />
        </AppGridItem>
      </AppGrid>
    </FormDialog>
  );
}

function CompleteDialog({ sprint, open, onOpenChange, tabProps }: { sprint: Sprint | null; open: boolean; onOpenChange: (open: boolean) => void; tabProps: TabProps }) {
  const { ws, act } = tabProps;
  const { control, handleSubmit } = useForm<{ to: string | null }>({ values: { to: null } });
  if (!sprint) return null;
  const unfinished = ws.tasks.filter((t) => t.sprintId === sprint.id && t.status !== "Done");
  const done = ws.tasks.filter((t) => t.sprintId === sprint.id && t.status === "Done").length;
  const planned = ws.sprints.filter((s) => s.status === "Planned").map((s) => ({ value: s.id, label: s.name }));
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={`Complete ${sprint.name}`}
      submitLabel="Complete sprint"
      onSubmit={(e) => {
        void handleSubmit((v) => {
          act((w) => {
            w.tasks = w.tasks.map((t) => (t.sprintId === sprint.id && t.status !== "Done" ? { ...t, sprintId: v.to ?? "" } : t));
            w.sprints = w.sprints.map((s) => (s.id === sprint.id ? { ...s, status: "Completed" } : s));
            logActivity(w, "sprints", `completed ${sprint.name}`);
          });
          appToast.success("Sprint completed", { description: sprint.name });
          onOpenChange(false);
        })(e);
      }}
    >
      <AppStack gap="md">
        <AppText>
          {done} tasks done · <AppText variant="strong">{unfinished.length} not finished</AppText>.
        </AppText>
        {unfinished.length ? <FormSelect control={control} name="to" label="Move unfinished tasks to" options={planned} placeholder="Backlog" clearable /> : null}
      </AppStack>
    </FormDialog>
  );
}

/** Sprints: active, planned and completed sprints with their progress; create, edit, start, complete and delete. */
export function SprintsTab(props: TabProps) {
  const { ws, act, today, canEdit, goTab } = props;
  const time = useUiTime();
  const day = (d: string) => time.formatData(FormatDataType.Date, d);
  const [editing, setEditing] = useState<Sprint | null>(null);
  const [creating, setCreating] = useState(false);
  const [completing, setCompleting] = useState<Sprint | null>(null);
  const [deleting, setDeleting] = useState<Sprint | null>(null);

  const active = ws.sprints.filter((s) => s.status === "Active");
  const planned = ws.sprints.filter((s) => s.status === "Planned");
  const completed = ws.sprints.filter((s) => s.status === "Completed");

  const save = (v: SprintForm) =>
    act((w) => {
      if (editing) {
        w.sprints = w.sprints.map((s) => (s.id === editing.id ? { ...s, ...v } : s));
        logActivity(w, "sprints", `updated ${v.name}`);
      } else {
        w.sprints.push({ id: `S${Date.now()}`, ...v, status: "Planned" });
        logActivity(w, "sprints", `created ${v.name}`);
      }
    });

  const card = (s: Sprint) => {
    const list = ws.tasks.filter((t) => t.sprintId === s.id);
    return (
      <AppPanel
        key={s.id}
        title={s.name}
        headingLevel={3}
        headerActions={
          <AppStack direction="row" gap="sm" align="center" wrap>
            <AppBadge tone={sprintTone[s.status]}>{s.status}</AppBadge>
            {canEdit && s.status === "Active" ? (
              <>
                <AppButton size="sm" variant="outline" onClick={() => goTab("board")}>
                  Open board
                </AppButton>
                <AppButton size="sm" startIcon={<Check aria-hidden="true" />} onClick={() => setCompleting(s)}>
                  Complete sprint
                </AppButton>
              </>
            ) : null}
            {canEdit && s.status === "Planned" ? (
              <>
                <AppButton size="sm" variant="outline" startIcon={<SquarePen aria-hidden="true" />} onClick={() => setEditing(s)}>
                  Edit
                </AppButton>
                <AppButton
                  size="sm"
                  startIcon={<Play aria-hidden="true" />}
                  onClick={() => {
                    if (active.length) {
                      appToast.warning("Complete the active sprint first", { id: "sprint-active" });
                      return;
                    }
                    act((w) => {
                      w.sprints = w.sprints.map((x) => (x.id === s.id ? { ...x, status: "Active" } : x));
                      logActivity(w, "sprints", `started ${s.name}`);
                    });
                  }}
                >
                  Start sprint
                </AppButton>
                <AppButton iconOnly size="sm" variant="ghost" ariaLabel={`Delete ${s.name}`} onClick={() => setDeleting(s)}>
                  <Trash2 aria-hidden="true" />
                </AppButton>
              </>
            ) : null}
            {s.status === "Completed" ? <AppText variant="muted">{pointsOf(list.filter((t) => t.status === "Done"))} points completed</AppText> : null}
          </AppStack>
        }
      >
        <AppStack gap="md">
          {s.goal ? <AppText>Goal: {s.goal}</AppText> : null}
          {s.status === "Planned" ? (
            <AppStack direction="row" justify="between" wrap>
              <AppText variant="muted">
                {day(s.start)} – {day(s.end)}
              </AppText>
              <AppText variant="muted">
                {list.length} tasks · {pointsOf(list)} points planned
              </AppText>
            </AppStack>
          ) : (
            <SprintProgress ws={ws} sprintId={s.id} today={today} start={day(s.start)} end={day(s.end)} active={s.status === "Active"} />
          )}
        </AppStack>
      </AppPanel>
    );
  };

  const group = (title: string, list: Sprint[]) =>
    list.length ? (
      <AppStack gap="md">
        <AppText variant="strong">{title}</AppText>
        {list.map(card)}
      </AppStack>
    ) : null;

  return (
    <AppStack gap="lg">
      <SectionHead
        title="Sprints"
        subtitle={`${active.length ? "1 active · " : ""}${planned.length} planned · ${completed.length} completed`}
        actions={
          canEdit ? (
            <AppButton startIcon={<CirclePlus aria-hidden="true" />} onClick={() => setCreating(true)}>
              Create sprint
            </AppButton>
          ) : undefined
        }
      />
      {group("ACTIVE", active)}
      {group("PLANNED", planned)}
      {group("COMPLETED", completed)}
      {ws.sprints.length === 0 ? <AppEmptyState title="No sprints yet" description="Create the first sprint to start planning." /> : null}
      <SprintDialog open={creating || editing !== null} onOpenChange={(o) => !o && (setCreating(false), setEditing(null))} sprint={editing} nextName={`Sprint ${ws.sprints.length + 1}`} onSave={save} />
      <CompleteDialog sprint={completing} open={completing !== null} onOpenChange={(o) => !o && setCompleting(null)} tabProps={props} />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete ${deleting?.name ?? "this sprint"}?`}
        message="Its tasks move back to the backlog."
        tone="danger"
        confirmLabel="Delete"
        onConfirm={() => {
          if (!deleting) return;
          act((w) => {
            w.tasks = w.tasks.map((t) => (t.sprintId === deleting.id ? { ...t, sprintId: "" } : t));
            w.sprints = w.sprints.filter((s) => s.id !== deleting.id);
            logActivity(w, "sprints", `deleted ${deleting.name}`);
          });
          appToast.success("Sprint deleted");
        }}
      />
    </AppStack>
  );
}
