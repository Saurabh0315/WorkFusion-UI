import { zodResolver } from "@hookform/resolvers/zod";
import { AppBadge, AppButton, AppEmptyState, AppGrid, AppGridItem, AppPanel, AppProgressBar, AppStack, AppText, FormatDataType, useUiTime } from "@techraq/ui-react";
import { appToast, ConfirmDialog, fieldColumns, FormDateField, FormSelect, FormTextField } from "@techraq-platform/platform";
import { Check, CirclePlus, SquarePen, Trash2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { FormDialog, SectionHead, milestoneTone, options } from "./parts";
import type { TabProps } from "./tab";
import { MILESTONE_STATUSES, type WorkMilestone } from "./types";
import { logActivity } from "./useWorkspace";

const schema = z.object({ name: z.string().trim().min(1, "Enter the milestone name."), date: z.string({ error: "Choose the target date." }).min(1, "Choose the target date."), status: z.enum(MILESTONE_STATUSES), description: z.string() });
type MilestoneForm = z.infer<typeof schema>;

function MilestoneDialog({ open, onOpenChange, milestone, onSave }: { open: boolean; onOpenChange: (open: boolean) => void; milestone: WorkMilestone | null; onSave: (v: MilestoneForm) => void }) {
  const { control, handleSubmit } = useForm<MilestoneForm>({ resolver: zodResolver(schema), values: milestone ? { name: milestone.name, date: milestone.date, status: milestone.status, description: milestone.description } : { name: "", date: "", status: "Planned", description: "" } });
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={milestone ? "Edit milestone" : "Add milestone"}
      submitLabel={milestone ? "Save changes" : "Add milestone"}
      onSubmit={(e) => {
        void handleSubmit((v) => {
          onSave(v);
          onOpenChange(false);
        })(e);
      }}
    >
      <AppGrid columns={12}>
        <AppGridItem span={fieldColumns.full}>
          <FormTextField control={control} name="name" inputType="text" label="Milestone name" placeholder="e.g. Beta release" required />
        </AppGridItem>
        <AppGridItem span={fieldColumns.half}>
          <FormDateField control={control} name="date" label="Target date" required />
        </AppGridItem>
        <AppGridItem span={fieldColumns.half}>
          <FormSelect control={control} name="status" label="Status" options={options(MILESTONE_STATUSES)} />
        </AppGridItem>
        <AppGridItem span={fieldColumns.full}>
          <FormTextField control={control} name="description" inputType="multiline" minRows={2} label="Description" placeholder="What does done look like?" />
        </AppGridItem>
      </AppGrid>
    </FormDialog>
  );
}

/** Milestones: key dates with their status and overall progress; add, edit, complete and delete. */
export function MilestonesTab({ ws, act, today, canEdit }: TabProps) {
  const time = useUiTime();
  const day = (d: string) => time.formatData(FormatDataType.Date, d);
  const [editing, setEditing] = useState<WorkMilestone | null>(null);
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState<WorkMilestone | null>(null);

  const list = [...ws.milestones].sort((a, b) => a.date.localeCompare(b.date));
  const done = list.filter((m) => m.status === "Completed").length;
  const percent = list.length ? Math.round((done / list.length) * 100) : 0;

  const save = (v: MilestoneForm) =>
    act((w) => {
      if (editing) {
        w.milestones = w.milestones.map((m) => (m.id === editing.id ? { ...m, ...v } : m));
        logActivity(w, "milestones", `updated milestone ${v.name}`);
      } else {
        w.milestones.push({ id: `M${Date.now()}`, ...v });
        logActivity(w, "milestones", `added milestone ${v.name}`);
      }
    });

  return (
    <AppStack gap="md">
      <SectionHead
        title="Milestones"
        subtitle={`${done} of ${list.length} completed`}
        actions={
          canEdit ? (
            <AppButton startIcon={<CirclePlus aria-hidden="true" />} onClick={() => setAdding(true)}>
              Add milestone
            </AppButton>
          ) : undefined
        }
      />
      <AppPanel>
        {list.length ? (
          <AppStack gap="md">
            <AppProgressBar label="Milestones completed" value={percent} valueText={`${percent}%`} />
            {list.map((m) => {
              const late = m.status !== "Completed" && m.date < today;
              return (
                <AppStack key={m.id} direction="row" gap="md" align="center" justify="between" wrap>
                  <AppStack direction="row" gap="sm" align="center">
                    <AppBadge tone={m.status === "Completed" ? "ok" : late ? "bad" : "info"}>{day(m.date)}</AppBadge>
                    <div className="flex flex-col leading-tight">
                      <AppText variant="strong">{m.name}</AppText>
                      <AppText variant="muted">
                        {m.description || "No description"}
                        {late ? " · overdue" : ""}
                      </AppText>
                    </div>
                  </AppStack>
                  <AppStack direction="row" gap="sm" align="center">
                    <AppBadge tone={milestoneTone[m.status]}>{m.status}</AppBadge>
                    {canEdit ? (
                      <>
                        {m.status !== "Completed" ? (
                          <AppButton
                            iconOnly
                            size="sm"
                            variant="ghost"
                            ariaLabel={`Mark ${m.name} complete`}
                            onClick={() =>
                              act((w) => {
                                w.milestones = w.milestones.map((x) => (x.id === m.id ? { ...x, status: "Completed" } : x));
                                logActivity(w, "milestones", `completed milestone ${m.name}`);
                              })
                            }
                          >
                            <Check aria-hidden="true" />
                          </AppButton>
                        ) : null}
                        <AppButton iconOnly size="sm" variant="ghost" ariaLabel={`Edit ${m.name}`} onClick={() => setEditing(m)}>
                          <SquarePen aria-hidden="true" />
                        </AppButton>
                        <AppButton iconOnly size="sm" variant="ghost" ariaLabel={`Delete ${m.name}`} onClick={() => setDeleting(m)}>
                          <Trash2 aria-hidden="true" />
                        </AppButton>
                      </>
                    ) : null}
                  </AppStack>
                </AppStack>
              );
            })}
          </AppStack>
        ) : (
          <AppEmptyState title="No milestones yet" description="Add key dates like Beta release or Go-live." icon={false} />
        )}
      </AppPanel>
      <MilestoneDialog open={adding || editing !== null} onOpenChange={(o) => !o && (setAdding(false), setEditing(null))} milestone={editing} onSave={save} />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete ${deleting?.name ?? "this milestone"}?`}
        message="This milestone will be removed. This cannot be undone."
        tone="danger"
        confirmLabel="Delete"
        onConfirm={() => {
          if (!deleting) return;
          act((w) => {
            w.milestones = w.milestones.filter((m) => m.id !== deleting.id);
            logActivity(w, "milestones", `deleted milestone ${deleting.name}`);
          });
          appToast.success("Milestone deleted");
        }}
      />
    </AppStack>
  );
}
