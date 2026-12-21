import { AppAvatar, AppBadge, AppButton, AppDialog, AppStack, AppTable, AppText, type AppTableColumn } from "@techraq/ui-react";
import type React from "react";
import { Pencil, Plus } from "lucide-react";
import { availabilityTone, openTaskList, projects, upcomingWeeks, weeklyLoad, type Assignment, type ResourceRow } from "./resourceData";

const SectionTitle = ({ children }: { children: React.ReactNode }) => (
  <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{children}</span>
);

const project = (code: string) => projects.find((p) => p.code === code);
const loadTone = (v: number) => (v > 100 ? "bad" : v >= 100 ? "info" : v > 0 ? "warn" : "ok");
const taskTone = { "To do": "mute", "In progress": "info", "In review": "warn" } as const;

const columns: AppTableColumn<Assignment>[] = [
  { id: "project", header: "Project", enableSorting: false, cell: ({ row }) => <AppText variant="strong">{project(row.original.projectCode)?.name ?? row.original.projectCode}</AppText> },
  { id: "role", header: "Role", accessorKey: "role", enableSorting: false },
  { id: "alloc", header: "Allocation", enableSorting: false, cell: ({ row }) => `${row.original.alloc}%` },
  { id: "from", header: "From", enableSorting: false, cell: ({ row }) => project(row.original.projectCode)?.startsOn ?? "—" },
  { id: "ends", header: "Project ends", enableSorting: false, cell: ({ row }) => project(row.original.projectCode)?.endsOn ?? "—" },
  {
    id: "edit",
    header: "",
    enableSorting: false,
    align: "right",
    cell: ({ row }) => (
      <AppButton iconOnly size="sm" variant="ghost" ariaLabel={`Edit ${project(row.original.projectCode)?.name ?? row.original.projectCode} assignment`}>
        <Pencil aria-hidden="true" />
      </AppButton>
    ),
  },
];

interface ResourceDetailDialogProps {
  /** The person to show; null keeps the pop-up closed. */
  person: ResourceRow | null;
  onClose: () => void;
  onAssign: (personId: string) => void;
}

/** The pop-up behind a row of Resources: who they are, their next eight weeks, assignments and open tasks. */
export function ResourceDetailDialog({ person, onClose, onAssign }: ResourceDetailDialogProps) {
  const weekly = person ? weeklyLoad(person) : [];
  const tasks = person ? openTaskList(person) : [];

  return (
    <AppDialog
      open={person !== null}
      onOpenChange={(open) => !open && onClose()}
      size="xl"
      title={person?.name ?? "Resource"}
      headerIcon={person ? <AppAvatar name={person.name} size="lg" /> : undefined}
      description={
        person ? (
          <div className="flex flex-col gap-2">
            <span>
              {person.role} · {person.department}
            </span>
            <span className="flex flex-wrap items-center gap-3">
              <AppBadge tone={availabilityTone[person.availability]} dot>
                {person.availability}
              </AppBadge>
              <span>
                {person.load}% allocated · free from {person.freeFrom}
              </span>
            </span>
          </div>
        ) : undefined
      }
      footer={
        <>
          <AppButton variant="outline" onClick={onClose}>
            Close
          </AppButton>
          {person ? (
            <AppButton startIcon={<Plus aria-hidden />} onClick={() => onAssign(person.id)}>
              Assign to project
            </AppButton>
          ) : null}
        </>
      }
    >
      {person ? (
        <AppStack gap="lg">
          <AppStack gap="sm">
            <SectionTitle>Next 8 weeks</SectionTitle>
            <AppStack direction="row" gap="md" wrap>
              {upcomingWeeks.map((week, i) => (
                <AppStack key={week} gap="sm" align="center">
                  <AppText variant="muted">{week}</AppText>
                  <AppBadge tone={loadTone(weekly[i])}>{weekly[i]}%</AppBadge>
                </AppStack>
              ))}
            </AppStack>
          </AppStack>

          <AppStack gap="sm">
            <SectionTitle>Assignments</SectionTitle>
            {person.assignments.length ? (
              <AppTable<Assignment> id="resource-assignments" label={`${person.name} assignments`} hideCaption columns={columns} data={person.assignments} getRowId={(a) => a.projectCode} density="compact" enablePagination={false} />
            ) : (
              <AppText variant="muted">Not assigned to any project.</AppText>
            )}
          </AppStack>

          <AppStack gap="sm">
            <SectionTitle>Open tasks · {person.openTasks}</SectionTitle>
            {tasks.length ? (
              tasks.map((t) => (
                <AppStack key={t.id} direction="row" justify="between" align="center" gap="md">
                  <div>
                    <div>
                      <AppText variant="strong">{t.title}</AppText>
                    </div>
                    <div>
                      <AppText variant="muted">
                        {t.id} · {t.project} · due {t.due}
                      </AppText>
                    </div>
                  </div>
                  <AppBadge tone={taskTone[t.status]}>{t.status}</AppBadge>
                </AppStack>
              ))
            ) : (
              <AppText variant="muted">No open tasks.</AppText>
            )}
          </AppStack>
        </AppStack>
      ) : null}
    </AppDialog>
  );
}
