import { AppButton, AppPanel, AppSelect, AppStack, AppTextBox, type AppTableColumn } from "@techraq/ui-react";
import { appToast, ConfirmDialog, DataTable } from "@techraq-platform/platform";
import { ArrowDown, ArrowUp, CirclePlus } from "lucide-react";
import { useState } from "react";
import { PriorityBadge, PersonCell, SectionHead, TwoLine, options, pointsOf, useClientPaged } from "./parts";
import type { TabProps } from "./tab";
import { applyTask, TaskDialog, type TaskForm } from "./TaskDialog";
import { POINTS, TASK_TYPES, type Task, type TaskType } from "./types";
import { logActivity } from "./useWorkspace";

/** Backlog: the tasks not in a sprint, in the order they will be picked up. Rank them, size them and move them into a sprint. */
export function BacklogTab({ project, ws, act, canEdit, goTab }: TabProps) {
  const [title, setTitle] = useState("");
  const [type, setType] = useState<string | null>("Story");
  const [editing, setEditing] = useState<Task | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<Task | null>(null);

  const items = ws.tasks.filter((t) => !t.sprintId).sort((a, b) => a.rank - b.rank);
  const open = ws.sprints.filter((s) => s.status !== "Completed");
  const paged = useClientPaged(items, () => 0, 50);

  const move = (id: string, delta: -1 | 1) =>
    act((w) => {
      const list = w.tasks.filter((t) => !t.sprintId).sort((a, b) => a.rank - b.rank);
      const i = list.findIndex((t) => t.id === id);
      const j = i + delta;
      if (i < 0 || j < 0 || j >= list.length) return;
      const a = list[i]!;
      const b = list[j]!;
      [a.rank, b.rank] = [b.rank, a.rank];
    });

  const columns: AppTableColumn<Task>[] = [
    {
      id: "rank",
      header: "Rank",
      enableSorting: false,
      minSize: 130,
      cell: ({ row }) => {
        const index = items.findIndex((t) => t.id === row.original.id);
        return (
          <AppStack direction="row" gap="sm" align="center">
            <span>{index + 1}</span>
            {canEdit ? (
              <>
                <AppButton iconOnly size="sm" variant="ghost" ariaLabel={`Move ${row.original.id} up`} disabled={index === 0} onClick={() => move(row.original.id, -1)}>
                  <ArrowUp aria-hidden="true" />
                </AppButton>
                <AppButton iconOnly size="sm" variant="ghost" ariaLabel={`Move ${row.original.id} down`} disabled={index === items.length - 1} onClick={() => move(row.original.id, 1)}>
                  <ArrowDown aria-hidden="true" />
                </AppButton>
              </>
            ) : null}
          </AppStack>
        );
      },
    },
    { id: "title", header: "Item", enableSorting: false, minSize: 260, cell: ({ row }) => <TwoLine title={row.original.title} sub={row.original.id} /> },
    { id: "type", header: "Type", enableSorting: false, minSize: 90, cell: ({ row }) => row.original.type },
    { id: "priority", header: "Priority", enableSorting: false, minSize: 120, cell: ({ row }) => <PriorityBadge priority={row.original.priority} /> },
    { id: "assignee", header: "Assignee", enableSorting: false, minSize: 180, cell: ({ row }) => <PersonCell name={row.original.assignee} /> },
    {
      id: "points",
      header: "Points",
      enableSorting: false,
      minSize: 110,
      cell: ({ row }) =>
        canEdit ? (
          <AppSelect
            label={`Points for ${row.original.id}`}
            hideLabel
            options={options(POINTS)}
            value={String(row.original.points)}
            width="xs"
            onValueChange={(v) =>
              act((w) => {
                w.tasks = w.tasks.map((t) => (t.id === row.original.id ? { ...t, points: Number(v) } : t));
              })
            }
          />
        ) : (
          row.original.points
        ),
    },
    ...(canEdit && open.length
      ? [
          {
            id: "sprint",
            header: "Move to sprint",
            enableSorting: false,
            minSize: 180,
            cell: ({ row }) => (
              <AppSelect
                label={`Move ${row.original.id} to a sprint`}
                hideLabel
                options={open.map((s) => ({ value: s.id, label: `${s.name} · ${s.status}` }))}
                value={null}
                placeholder="Move to…"
                width="sm"
                onValueChange={(sprintId) => {
                  if (!sprintId) return;
                  act((w) => {
                    w.tasks = w.tasks.map((t) => (t.id === row.original.id ? { ...t, sprintId } : t));
                    logActivity(w, "tasks", `moved ${row.original.id} to ${w.sprints.find((s) => s.id === sprintId)?.name ?? "a sprint"}`);
                  });
                  appToast.success("Moved to sprint", { description: row.original.id });
                }}
              />
            ),
          } satisfies AppTableColumn<Task>,
        ]
      : []),
  ];

  const addQuick = () => {
    const name = title.trim();
    if (!name) return;
    act((w) => {
      const id = `${project.id}-${w.nextTaskNo}`;
      w.nextTaskNo += 1;
      w.tasks.push({ id, title: name, type: (type ?? "Story") as TaskType, status: "To do", priority: "Medium", assignee: "", sprintId: "", points: 3, due: "", description: "", rank: w.tasks.length });
      logActivity(w, "tasks", `created ${id}: ${name}`);
    });
    setTitle("");
  };
  const save = (values: TaskForm) => act((w) => logActivity(w, "tasks", applyTask(w, project.id, values, editing?.id)));

  return (
    <AppStack gap="md">
      <SectionHead
        title="Backlog"
        subtitle={`${items.length} items · ${pointsOf(items)} points not in a sprint. Order by priority — top items go into the next sprint.`}
        actions={
          canEdit ? (
            <>
              <AppButton variant="outline" onClick={() => goTab("sprints")}>
                Create sprint
              </AppButton>
              <AppButton startIcon={<CirclePlus aria-hidden="true" />} onClick={() => setCreating(true)}>
                Create task
              </AppButton>
            </>
          ) : undefined
        }
      />
      {canEdit ? (
        <AppPanel>
          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              addQuick();
            }}
          >
            <AppStack direction="row" gap="sm" align="end" wrap>
              <AppTextBox label="New backlog item" hideLabel inputType="text" placeholder="Add a backlog item and press Enter" value={title} onValueChange={(v) => setTitle(v ?? "")} width="lg" />
              <AppSelect label="Type" hideLabel options={options(TASK_TYPES)} value={type} onValueChange={setType} width="xs" />
              <AppButton type="submit" variant="outline" startIcon={<CirclePlus aria-hidden="true" />}>
                Add
              </AppButton>
            </AppStack>
          </form>
        </AppPanel>
      ) : null}
      <DataTable<Task>
        id="pm-backlog"
        label="Backlog"
        itemName="items"
        columns={columns}
        paged={paged}
        getRowId={(t) => t.id}
        getRowLabel={(t) => t.title}
        density="comfortable"
        pageSizeOptions={[50]}
        actions={canEdit ? (t) => [{ id: "edit", label: `Edit ${t.id}`, kind: "edit", onSelect: () => setEditing(t) }, { id: "delete", label: `Delete ${t.id}`, kind: "delete", onSelect: () => setDeleting(t) }] : undefined}
        emptyState={{ title: "The backlog is empty", description: "Add an item above." }}
      />
      <TaskDialog open={creating || editing !== null} onOpenChange={(o) => !o && (setCreating(false), setEditing(null))} task={editing} ws={ws} onSave={save} />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete ${deleting?.id ?? "this task"}?`}
        message="This item will be removed from the backlog. This cannot be undone."
        tone="danger"
        confirmLabel="Delete"
        onConfirm={() => {
          if (!deleting) return;
          act((w) => {
            w.tasks = w.tasks.filter((t) => t.id !== deleting.id);
            logActivity(w, "tasks", `deleted ${deleting.id}`);
          });
          appToast.success("Item deleted");
        }}
      />
    </AppStack>
  );
}
