import { zodResolver } from "@hookform/resolvers/zod";
import { AppAlert, AppBadge, AppButton, AppDivider, AppEmptyState, AppErrorState, AppGrid, AppGridItem, AppLoadingState, AppNote, AppPanel, AppProgressBar, AppStack, AppText, formatCalendarDate, FormatDataType, useUiTime } from "@techraq/ui-react";
import { ApiError, appToast, ConfirmDialog, createMilestone, deleteMilestone, fieldColumns, FormDateField, FormSelect, FormTextField, getMilestone, updateMilestone } from "@techraq-platform/platform";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, CirclePlus, SquarePen, Trash2 } from "lucide-react";
import { Fragment } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import type { MilestoneWrite, ProjectMilestone } from "../model";
import { FormDialog, SectionHead, options } from "./parts";
import type { TabProps } from "./tab";
import { MILESTONE_STATUSES } from "./types";
import { milestoneDate, milestoneKey, milestoneStatusTone, useMilestones } from "./useMilestones";
import { useProjectAction } from "./useProjectAction";

const schema = z.object({
  name: z.string().trim().min(1, "Enter the milestone name."),
  date: z.string({ error: "Choose the target date." }).min(1, "Choose the target date."),
  status: z.string().trim().min(1, "Choose the status.").max(50),
  description: z.string(),
});
type MilestoneForm = z.infer<typeof schema>;

function errorText(error: unknown) {
  if (error instanceof ApiError) return error.detail || error.message;
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}

function MilestoneDialog({ open, onOpenChange, milestone, onSave, loading, error }: { open: boolean; onOpenChange: (open: boolean) => void; milestone: ProjectMilestone | null; onSave: (v: MilestoneForm) => void; loading: boolean; error: unknown }) {
  const status = milestone?.status || "Planned";
  const statuses: readonly string[] = MILESTONE_STATUSES.some((value) => value === status) ? MILESTONE_STATUSES : [...MILESTONE_STATUSES, status];
  const { control, handleSubmit } = useForm<MilestoneForm>({
    resolver: zodResolver(schema),
    values: milestone ? { name: milestone.milestoneName, date: milestoneDate(milestone.targetDate), status, description: milestone.description ?? "" } : { name: "", date: "", status: "Planned", description: "" },
  });
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={milestone ? "Edit milestone" : "Add milestone"}
      submitLabel={milestone ? "Save changes" : "Add milestone"}
      loading={loading}
      onSubmit={(e) => void handleSubmit(onSave)(e)}
    >
      <AppStack gap="md">
        {error ? <AppAlert tone="error" title="Couldn't save milestone" live>{errorText(error)}</AppAlert> : null}
        <AppGrid columns={12}>
          <AppGridItem span={fieldColumns.full}>
            <FormTextField control={control} name="name" inputType="text" label="Milestone name" placeholder="e.g. Beta release" required />
          </AppGridItem>
          <AppGridItem span={fieldColumns.half}>
            <FormDateField control={control} name="date" label="Target date" required />
          </AppGridItem>
          <AppGridItem span={fieldColumns.half}>
            <FormSelect control={control} name="status" label="Status" options={options(statuses)} />
          </AppGridItem>
          <AppGridItem span={fieldColumns.full}>
            <FormTextField control={control} name="description" inputType="multiline" minRows={2} label="Description" placeholder="What does done look like?" />
          </AppGridItem>
        </AppGrid>
      </AppStack>
    </FormDialog>
  );
}

/** Milestones for the selected backend project. */
export function MilestonesTab({ projectId, today, canEditMilestones }: TabProps) {
  const time = useUiTime();
  const queryClient = useQueryClient();
  const query = useMilestones(projectId);
  const refresh = () => queryClient.invalidateQueries({ queryKey: milestoneKey(projectId) });
  const action = useProjectAction("milestones", projectId, canEditMilestones, async (id, signal) => {
    const milestone = await getMilestone<ProjectMilestone>(id, signal);
    if (milestone.projectId !== projectId || milestone.milestoneId !== id) throw new Error("The milestone does not belong to this project.");
    return milestone;
  });
  const editing = action.action === "edit" ? action.item : null;
  const deleting = action.action === "delete" ? action.item : null;
  const completing = action.action === "complete" ? action.item : null;

  const save = useMutation({
    mutationKey: ["pm-milestone-save", action.key],
    mutationFn: async (values: MilestoneForm) => {
      const dismiss = action.dismiss;
      if (projectId === null) throw new Error("A saved project is required.");
      const body: MilestoneWrite = { milestoneName: values.name, targetDate: values.date, status: values.status, description: values.description };
      if (editing) await updateMilestone(editing.milestoneId, body);
      else await createMilestone({ ...body, projectId });
      return { dismiss, edited: editing !== null };
    },
    onSuccess: async ({ dismiss, edited }) => {
      await refresh();
      appToast.success(edited ? "Milestone updated" : "Milestone added");
      dismiss();
    },
  });

  const complete = useMutation({
    mutationKey: ["pm-milestone-complete", action.key],
    mutationFn: async (id: number) => {
      const milestone = await getMilestone<ProjectMilestone>(id);
      if (milestone.projectId !== projectId || milestone.milestoneId !== id) throw new Error("The milestone does not belong to this project.");
      const body: MilestoneWrite = { milestoneName: milestone.milestoneName, targetDate: milestoneDate(milestone.targetDate), status: "Completed", description: milestone.description };
      await updateMilestone(id, body);
    },
    onSuccess: async () => {
      await refresh();
      appToast.success("Milestone completed");
    },
  });

  if (projectId === null) return <AppNote variant="amber">Milestones are available only for projects saved in the backend.</AppNote>;

  const list = query.data ?? [];
  const done = list.filter((m) => m.status === "Completed").length;
  const percent = list.length ? Math.round((done / list.length) * 100) : 0;
  const busy = save.isPending || complete.isPending || action.loading;

  return (
    <AppStack gap="md">
      <SectionHead
        title="Milestones"
        subtitle={query.data ? `${done} of ${list.length} completed` : undefined}
        actions={canEditMilestones ? (
          <AppButton startIcon={<CirclePlus aria-hidden="true" />} disabled={busy} onClick={() => action.open("add")}>
            Add milestone
          </AppButton>
        ) : undefined}
      />
      {action.loading ? <AppLoadingState label="Loading milestone details" /> : null}
      {action.error ? <AppAlert tone="error" title="Couldn't open milestone action">
        <AppStack gap="sm">
          <AppText>{errorText(action.error)}</AppText>
          <AppStack direction="row" gap="sm">
            {action.retry ? <AppButton variant="outline" onClick={action.retry}>Retry</AppButton> : null}
            <AppButton variant="ghost" onClick={action.dismiss}>Back to milestones</AppButton>
          </AppStack>
        </AppStack>
      </AppAlert> : null}
      <AppPanel>
        {query.isPending ? <AppLoadingState label="Loading milestones" /> : query.error ? (
          <AppErrorState error={query.error} onRetry={() => void query.refetch()} />
        ) : list.length ? (
          <AppStack gap="md">
            <AppStack direction="row" gap="sm" align="center">
              <div className="min-w-0 flex-1">
                <AppProgressBar label="Milestones completed" hideLabel value={percent} valueText={`${percent}%`} />
              </div>
              <AppText variant="strong">{percent}%</AppText>
            </AppStack>
            <AppStack gap="sm">
              {list.map((m, index) => {
                const date = milestoneDate(m.targetDate);
                const late = m.status !== "Completed" && date < today;
                const dateTone = m.status === "Completed" ? "bg-(--tr-ok-bg) text-(--tr-ok-text)" : late ? "bg-(--tr-bad-bg) text-(--tr-bad-text)" : "bg-(--tr-primary-tint) text-(--tr-primary-text)";
                return (
                  <Fragment key={m.milestoneId}>
                    <AppStack direction="row" gap="md" align="center" justify="between" wrap>
                      <AppStack direction="row" gap="sm" align="center">
                        <time dateTime={date} aria-hidden="true" className={`flex size-12 shrink-0 flex-col items-center justify-center rounded-md leading-none ${dateTone}`}>
                          <span className="text-base font-semibold">{formatCalendarDate(date, time.locale, { format: { date: { day: "numeric" } } })}</span>
                          <span className="text-xs font-semibold text-muted-foreground">{formatCalendarDate(date, time.locale, { format: { date: { month: "short" } } }).toLocaleUpperCase(time.locale)}</span>
                        </time>
                        <div className="flex min-w-0 flex-col text-sm leading-tight">
                          <AppText variant="strong">{m.milestoneName}</AppText>
                          <span className="text-caption">
                            <AppText variant="muted">
                              <time dateTime={date}>{time.formatData(FormatDataType.Date, date)}</time>
                              {m.description ? ` · ${m.description}` : ""}
                              {late ? <> · <span className="text-(--tr-bad-text)">overdue</span></> : null}
                            </AppText>
                          </span>
                        </div>
                      </AppStack>
                      <AppStack direction="row" gap="sm" align="center">
                        <AppBadge tone={m.status === "Planned" ? "mute" : milestoneStatusTone(m.status)} icon={<span className="block size-1.5 rounded-full bg-current" />}>{m.status || "—"}</AppBadge>
                        {canEditMilestones ? (
                          <>
                            {m.status !== "Completed" ? (
                              <AppButton iconOnly size="sm" variant="ghost" ariaLabel={`Mark ${m.milestoneName} complete`} disabled={busy} onClick={() => action.open("complete", m.milestoneId)}>
                                <Check aria-hidden="true" />
                              </AppButton>
                            ) : null}
                            <AppButton iconOnly size="sm" variant="ghost" ariaLabel={`Edit ${m.milestoneName}`} disabled={busy} onClick={() => action.open("edit", m.milestoneId)}>
                              <SquarePen aria-hidden="true" />
                            </AppButton>
                            <AppButton iconOnly size="sm" variant="ghost" ariaLabel={`Delete ${m.milestoneName}`} disabled={busy} onClick={() => action.open("delete", m.milestoneId)}>
                              <Trash2 aria-hidden="true" />
                            </AppButton>
                          </>
                        ) : null}
                      </AppStack>
                    </AppStack>
                    {index < list.length - 1 ? <AppDivider decorative /> : null}
                  </Fragment>
                );
              })}
            </AppStack>
          </AppStack>
        ) : (
          <AppEmptyState title="No milestones yet" description="Add key dates like Beta release or Go-live." icon={false} />
        )}
      </AppPanel>
      <MilestoneDialog
        key={action.key}
        open={action.action === "add" || editing !== null}
        onOpenChange={(open) => { if (!open && !save.isPending) action.dismiss(); }}
        milestone={editing}
        onSave={(values) => { if (!save.isPending) save.mutate(values); }}
        loading={save.isPending}
        error={save.error}
      />
      <ConfirmDialog
        key={`complete-${action.key}`}
        open={completing !== null}
        onOpenChange={(open) => { if (!open) action.dismiss(); }}
        title={`Complete ${completing?.milestoneName ?? "this milestone"}?`}
        message="This milestone will be marked as completed."
        confirmLabel="Mark complete"
        onConfirm={async () => {
          if (!completing) throw new Error("Choose a milestone to complete.");
          await complete.mutateAsync(completing.milestoneId);
        }}
      />
      <ConfirmDialog
        key={`delete-${action.key}`}
        open={deleting !== null}
        onOpenChange={(open) => { if (!open) action.dismiss(); }}
        title={`Delete ${deleting?.milestoneName ?? "this milestone"}?`}
        message="This milestone will be removed. This cannot be undone."
        tone="danger"
        confirmLabel="Delete"
        onConfirm={async () => {
          if (!deleting) throw new Error("Choose a milestone to delete.");
          await deleteMilestone(deleting.milestoneId);
          await refresh();
          appToast.success("Milestone deleted");
        }}
      />
    </AppStack>
  );
}
