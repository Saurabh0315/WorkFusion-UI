import { AppBadge, AppButton, AppSearchInput, AppStack, AppTagGroup, FormatDataType, useUiTime, type AppTableColumn } from "@techraq/ui-react";
import { appToast, ConfirmDialog, DataTable } from "@techraq-platform/platform";
import { CirclePlus, Filter } from "lucide-react";
import { useState } from "react";
import { PROJECT_PRIORITIES } from "../model";
import { FilterDialog, PersonCell, PriorityBadge, SectionHead, TwoLine, pointsOf, sprintName, taskStatusTone, taskTypeTone, useClientPaged } from "./parts";
import type { TabProps } from "./tab";
import { applyTask, TaskDialog, type TaskForm } from "./TaskDialog";
import { TASK_STATUSES, TASK_TYPES, type Task } from "./types";
import { logActivity } from "./useWorkspace";

const filterLabels = { status: "Status", type: "Type", priority: "Priority", assignee: "Assignee", sprint: "Sprint" } as const;
type FilterKey = keyof typeof filterLabels;
const noFilters: Record<FilterKey, string | null> = { status: null, type: null, priority: null, assignee: null, sprint: null };

/** Tasks: every task of the project, with search, filters, sorting and paging. */
export function TasksTab({ project, ws, act, today, canEdit }: TabProps) {
  const time = useUiTime();
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState(noFilters);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<Task | null>(null);

  const text = search.trim().toLowerCase();
  const rows = ws.tasks.filter(
    (t) =>
      (!text || `${t.id}${t.title}`.toLowerCase().includes(text)) &&
      (!filters.status || t.status === filters.status) &&
      (!filters.type || t.type === filters.type) &&
      (!filters.priority || t.priority === filters.priority) &&
      (!filters.assignee || t.assignee === filters.assignee) &&
      (!filters.sprint || sprintName(ws, t.sprintId) === filters.sprint),
  );

  const paged = useClientPaged(rows, (a, b, id) => {
    if (id === "priority") return PROJECT_PRIORITIES.indexOf(a.priority) - PROJECT_PRIORITIES.indexOf(b.priority);
    if (id === "points") return a.points - b.points;
    if (id === "title") return a.title.localeCompare(b.title);
    return String(a[id as keyof Task]).localeCompare(String(b[id as keyof Task]));
  });

  const columns: AppTableColumn<Task>[] = [
    { id: "title", header: "Task", minSize: 260, cell: ({ row }) => <TwoLine title={row.original.title} sub={row.original.id} /> },
    { id: "type", header: "Type", enableSorting: false, minSize: 100, cell: ({ row }) => <AppBadge tone={taskTypeTone[row.original.type]}>{row.original.type}</AppBadge> },
    { id: "status", header: "Status", minSize: 130, cell: ({ row }) => <AppBadge tone={taskStatusTone[row.original.status]} dot>{row.original.status}</AppBadge> },
    { id: "priority", header: "Priority", minSize: 120, cell: ({ row }) => <PriorityBadge priority={row.original.priority} /> },
    { id: "assignee", header: "Assignee", minSize: 180, cell: ({ row }) => <PersonCell name={row.original.assignee} /> },
    { id: "sprint", header: "Sprint", enableSorting: false, minSize: 110, cell: ({ row }) => sprintName(ws, row.original.sprintId) },
    { id: "points", header: "Points", align: "right", minSize: 90, cell: ({ row }) => row.original.points },
    {
      id: "due",
      header: "Due",
      minSize: 120,
      cell: ({ row }) => {
        const t = row.original;
        if (!t.due) return "—";
        const late = t.status !== "Done" && t.due < today;
        const label = time.formatData(FormatDataType.Date, t.due);
        return late ? <AppBadge tone="bad">{label}</AppBadge> : label;
      },
    },
  ];

  const chips = (Object.keys(filterLabels) as FilterKey[]).filter((k) => filters[k]).map((k) => ({ value: k, label: `${filterLabels[k]}: ${filters[k]}` }));
  const count = chips.length;
  const save = (values: TaskForm) => act((w) => logActivity(w, "tasks", applyTask(w, project.id, values, editing?.id)));

  return (
    <AppStack gap="md">
      <SectionHead
        title="Tasks"
        subtitle={`${ws.tasks.length} tasks · ${pointsOf(ws.tasks.filter((t) => t.status === "Done"))} of ${pointsOf(ws.tasks)} points done`}
        actions={
          canEdit ? (
            <AppButton startIcon={<CirclePlus aria-hidden="true" />} onClick={() => setCreating(true)}>
              Create task
            </AppButton>
          ) : undefined
        }
      />
      <AppStack direction="row" gap="sm" align="center" wrap>
        <AppSearchInput label="Search tasks" hideLabel placeholder="Search by task ID or title" defaultValue={search} onSearch={setSearch} width="md" />
        <AppButton variant="outline" startIcon={<Filter aria-hidden="true" />} badgeCount={count || undefined} onClick={() => setFiltersOpen(true)}>
          {count ? `Filters · ${count}` : "Filters"}
        </AppButton>
        {chips.length ? <AppTagGroup label="Applied filters" items={chips} onRemove={(k) => setFilters({ ...filters, [k]: null })} /> : null}
        {chips.length ? (
          <AppButton variant="ghost" onClick={() => setFilters(noFilters)}>
            Clear all
          </AppButton>
        ) : null}
      </AppStack>
      <DataTable<Task>
        id="pm-tasks"
        label="Tasks"
        itemName="tasks"
        columns={columns}
        paged={paged}
        getRowId={(t) => t.id}
        getRowLabel={(t) => t.title}
        density="comfortable"
        actions={canEdit ? (t) => [{ id: "edit", label: `Edit ${t.id}`, kind: "edit", onSelect: () => setEditing(t) }, { id: "delete", label: `Delete ${t.id}`, kind: "delete", onSelect: () => setDeleting(t) }] : undefined}
        emptyState={{ title: "No tasks match", description: "Try another search or clear the filters." }}
      />
      <FilterDialog
        open={filtersOpen}
        onOpenChange={setFiltersOpen}
        title="Filter tasks"
        fields={[
          { key: "status", label: "Status", options: TASK_STATUSES },
          { key: "type", label: "Type", options: TASK_TYPES },
          { key: "priority", label: "Priority", options: PROJECT_PRIORITIES },
          { key: "assignee", label: "Assignee", options: ws.members.map((m) => m.name) },
          { key: "sprint", label: "Sprint", options: ["Backlog", ...ws.sprints.map((s) => s.name)] },
        ]}
        values={filters}
        onApply={(v) => setFilters(v as typeof filters)}
      />
      <TaskDialog open={creating || editing !== null} onOpenChange={(o) => !o && (setCreating(false), setEditing(null))} task={editing} ws={ws} onSave={save} />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete ${deleting?.id ?? "this task"}?`}
        message="This task will be removed from the project. This cannot be undone."
        tone="danger"
        confirmLabel="Delete"
        onConfirm={() => {
          if (!deleting) return;
          act((w) => {
            w.tasks = w.tasks.filter((t) => t.id !== deleting.id);
            logActivity(w, "tasks", `deleted ${deleting.id}`);
          });
          appToast.success("Task deleted");
        }}
      />
    </AppStack>
  );
}
