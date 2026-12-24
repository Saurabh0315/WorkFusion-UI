import { zodResolver } from "@hookform/resolvers/zod";
import { AppGrid, AppGridItem } from "@techraq/ui-react";
import { fieldColumns, FormDateField, FormSelect, FormTextField } from "@techraq-platform/platform";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { PROJECT_PRIORITIES } from "../model";
import { FormDialog, options } from "./parts";
import { POINTS, TASK_STATUSES, TASK_TYPES, type Task, type Workspace } from "./types";

const schema = z.object({
  title: z.string().trim().min(1, "Enter what needs to be done."),
  type: z.enum(TASK_TYPES),
  status: z.enum(TASK_STATUSES),
  priority: z.enum(PROJECT_PRIORITIES),
  assignee: z.string().nullable(),
  sprintId: z.string().nullable(),
  points: z.string(),
  due: z.string().nullable(),
  description: z.string(),
});
export type TaskForm = z.infer<typeof schema>;

const toForm = (t: Task | null, defaultSprintId: string): TaskForm =>
  t
    ? { title: t.title, type: t.type, status: t.status, priority: t.priority, assignee: t.assignee || null, sprintId: t.sprintId || null, points: String(t.points), due: t.due || null, description: t.description }
    : { title: "", type: "Story", status: "To do", priority: "Medium", assignee: null, sprintId: defaultSprintId || null, points: "3", due: null, description: "" };

/** Creates a task, or edits `task`. */
export function TaskDialog({ open, onOpenChange, task, defaultSprintId = "", ws, onSave }: { open: boolean; onOpenChange: (open: boolean) => void; task: Task | null; defaultSprintId?: string; ws: Workspace; onSave: (values: TaskForm) => void }) {
  const { control, handleSubmit } = useForm<TaskForm>({ resolver: zodResolver(schema), values: toForm(task, defaultSprintId) });
  const sprints = ws.sprints.filter((s) => s.status !== "Completed" || s.id === task?.sprintId).map((s) => ({ value: s.id, label: `${s.name} · ${s.status}` }));

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={task ? `${task.id} · Edit task` : "Create task"}
      submitLabel={task ? "Save changes" : "Create task"}
      size="lg"
      onSubmit={(e) => {
        void handleSubmit((v) => {
          onSave(v);
          onOpenChange(false);
        })(e);
      }}
    >
      <AppGrid columns={12}>
        <AppGridItem span={fieldColumns.full}>
          <FormTextField control={control} name="title" inputType="text" label="Title" placeholder="What needs to be done?" required />
        </AppGridItem>
        <AppGridItem span={fieldColumns.half}>
          <FormSelect control={control} name="type" label="Type" options={options(TASK_TYPES)} />
        </AppGridItem>
        <AppGridItem span={fieldColumns.half}>
          <FormSelect control={control} name="status" label="Status" options={options(TASK_STATUSES)} />
        </AppGridItem>
        <AppGridItem span={fieldColumns.half}>
          <FormSelect control={control} name="priority" label="Priority" options={options(PROJECT_PRIORITIES)} />
        </AppGridItem>
        <AppGridItem span={fieldColumns.half}>
          <FormSelect control={control} name="assignee" label="Assignee" options={ws.members.map((m) => ({ value: m.name, label: m.name }))} placeholder="Unassigned" searchable clearable />
        </AppGridItem>
        <AppGridItem span={fieldColumns.half}>
          <FormSelect control={control} name="sprintId" label="Sprint" options={sprints} placeholder="Backlog" clearable />
        </AppGridItem>
        <AppGridItem span={fieldColumns.half}>
          <FormSelect control={control} name="points" label="Story points" options={options(POINTS)} />
        </AppGridItem>
        <AppGridItem span={fieldColumns.half}>
          <FormDateField control={control} name="due" label="Due date" clearable />
        </AppGridItem>
        <AppGridItem span={fieldColumns.full}>
          <FormTextField control={control} name="description" inputType="multiline" minRows={3} label="Description" placeholder="Details, acceptance criteria…" />
        </AppGridItem>
      </AppGrid>
    </FormDialog>
  );
}

/** Applies a saved task form to the workspace (adds the task, or updates `id`), and logs it. */
export function applyTask(ws: Workspace, projectId: string, values: TaskForm, id?: string) {
  const fields = { title: values.title.trim(), type: values.type, status: values.status, priority: values.priority, assignee: values.assignee ?? "", sprintId: values.sprintId ?? "", points: Number(values.points), due: values.due ?? "", description: values.description };
  if (id) {
    ws.tasks = ws.tasks.map((t) => (t.id === id ? { ...t, ...fields } : t));
    return `updated ${id}`;
  }
  const newId = `${projectId}-${ws.nextTaskNo}`;
  ws.nextTaskNo += 1;
  ws.tasks.push({ id: newId, ...fields, rank: ws.tasks.length });
  return `created ${newId}: ${fields.title}`;
}
