import { AppBadge, AppButton, AppEmptyState, AppKanban, AppSelect, AppStack, AppText, FormatDataType, useUiTime, type AppKanbanColumn } from "@techraq/ui-react";
import { CirclePlus } from "lucide-react";
import { useState } from "react";
import type { Task } from "./types";
import { PriorityBadge, SectionHead, options, taskTypeTone } from "./parts";
import type { TabProps } from "./tab";
import { applyTask, TaskDialog, type TaskForm } from "./TaskDialog";
import { logActivity } from "./useWorkspace";
import { TASK_STATUSES, TASK_TYPES } from "./types";

/** Board: the tasks of one sprint in a column per status; drag a card (or use its menu or keys) to change its status. */
export function BoardTab({ project, ws, act, canEdit, goTab }: TabProps) {
  const time = useUiTime();
  const day = (d: string) => time.formatData(FormatDataType.Date, d);
  const live = ws.sprints.filter((s) => s.status !== "Completed");
  const [chosen, setChosen] = useState<string | null>(null);
  const [assignee, setAssignee] = useState<string | null>(null);
  const [type, setType] = useState<string | null>(null);
  const [editing, setEditing] = useState<Task | null>(null);
  const [creating, setCreating] = useState(false);
  const [moved, setMoved] = useState<readonly AppKanbanColumn<Task>[] | null>(null);

  const sprintId = chosen && ws.sprints.some((s) => s.id === chosen) ? chosen : (ws.sprints.find((s) => s.status === "Active") ?? live[0] ?? ws.sprints[0])?.id;
  const sprint = ws.sprints.find((s) => s.id === sprintId);

  if (!sprint) {
    return (
      <AppEmptyState
        title="No sprints yet"
        description="Create a sprint to start planning the board."
        action={
          <AppButton onClick={() => goTab("sprints")}>
            Go to Sprints
          </AppButton>
        }
      />
    );
  }

  const shown = ws.tasks.filter((t) => t.sprintId === sprint.id && (!assignee || t.assignee === assignee) && (!type || t.type === type));
  const derived: AppKanbanColumn<Task>[] = TASK_STATUSES.map((s) => ({ id: s, title: s, items: shown.filter((t) => t.status === s) }));
  const columns = moved ?? derived;

  const save = (values: TaskForm) => act((w) => logActivity(w, "tasks", applyTask(w, project.id, values, editing?.id)));

  return (
    <AppStack gap="md">
      <SectionHead
        title="Board"
        subtitle={`${sprint.name} · ${day(sprint.start)} – ${day(sprint.end)}${sprint.goal ? ` · ${sprint.goal}` : ""}`}
        actions={
          <>
            <AppSelect label="Sprint" hideLabel options={ws.sprints.map((s) => ({ value: s.id, label: `${s.name} · ${s.status}` }))} value={sprint.id} onValueChange={(v) => setChosen(v)} width="sm" />
            <AppSelect label="Assignee" hideLabel options={ws.members.map((m) => ({ value: m.name, label: m.name }))} value={assignee} placeholder="Assignee: All" clearable onValueChange={setAssignee} width="sm" />
            <AppSelect label="Type" hideLabel options={options(TASK_TYPES)} value={type} placeholder="Type: All" clearable onValueChange={setType} width="xs" />
            {canEdit ? (
              <AppButton startIcon={<CirclePlus aria-hidden="true" />} onClick={() => setCreating(true)}>
                Create task
              </AppButton>
            ) : null}
          </>
        }
      />
      <AppKanban<Task>
        label={`${sprint.name} board`}
        columns={columns}
        getItemId={(t) => t.id}
        getItemLabel={(t) => `${t.id} ${t.title}`}
        readOnly={!canEdit}
        onMove={(move) => setMoved(move.nextColumns)}
        onMoveEnd={(move) => {
          setMoved(null);
          if (move.toColumnId === move.fromColumnId) return;
          act((w) => {
            const status = move.toColumnId as Task["status"];
            w.tasks = w.tasks.map((t) => (t.id === move.itemId ? { ...t, status } : t));
            logActivity(w, "tasks", `moved ${move.itemId} to ${status}`);
          });
        }}
        emptyText="Drop tasks here"
        renderCard={(t) => (
          <AppStack gap="sm">
            <AppText variant="muted">{t.id}</AppText>
            {canEdit ? (
              <AppButton variant="ghost" size="sm" onClick={() => setEditing(t)}>
                {t.title}
              </AppButton>
            ) : (
              <AppText variant="strong">{t.title}</AppText>
            )}
            <AppStack direction="row" gap="sm" align="center" wrap>
              <AppBadge tone={taskTypeTone[t.type]}>{t.type}</AppBadge>
              <PriorityBadge priority={t.priority} />
              <AppBadge tone="mute">{t.points} pts</AppBadge>
              {t.assignee ? <AppText variant="muted">{t.assignee}</AppText> : null}
            </AppStack>
          </AppStack>
        )}
      />
      <AppText variant="muted">Drag a card to another column to change its status, or use the card menu.</AppText>
      <TaskDialog open={creating || editing !== null} onOpenChange={(o) => !o && (setCreating(false), setEditing(null))} task={editing} defaultSprintId={sprint.id} ws={ws} onSave={save} />
    </AppStack>
  );
}
