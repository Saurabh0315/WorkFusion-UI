import { zodResolver } from "@hookform/resolvers/zod";
import { AppActionsBar, AppButton, AppGrid, AppGridItem, AppPanel, AppStack, AppTagInput, AppText } from "@techraq/ui-react";
import { appToast, ConfirmDialog, fieldColumns, FormDateField, FormSelect, FormTextField, useHasPermission } from "@techraq-platform/platform";
import { useQueryClient } from "@tanstack/react-query";
import { Check, Trash2 } from "lucide-react";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useNavigate } from "react-router";
import { z } from "zod";
import { PEOPLE_NAMES, PROJECT_HEALTH, PROJECT_PRIORITIES, PROJECT_STATUSES } from "../model";
import { deleteStaticProject, setStaticProjectArchived, updateStaticProject } from "../staticData";
import { FormDialog, SectionHead, options } from "./parts";
import type { TabProps } from "./tab";
import { dropWorkspace, logActivity } from "./useWorkspace";

const schema = z
  .object({
    name: z.string().trim().min(1, "Enter the project name."),
    description: z.string(),
    objectives: z.string(),
    tags: z.array(z.string()),
    priority: z.enum(PROJECT_PRIORITIES),
    status: z.enum(PROJECT_STATUSES),
    health: z.enum(PROJECT_HEALTH),
    startDate: z.string().nullable(),
    endDate: z.string().nullable(),
    manager: z.string().nullable().refine((v) => !!v, "Choose the project manager."),
    leadDeveloper: z.string().nullable(),
    qaLead: z.string().nullable(),
  })
  .superRefine((v, ctx) => {
    if (v.startDate && v.endDate && v.endDate < v.startDate) ctx.addIssue({ code: "custom", path: ["endDate"], message: "The end date is before the start date." });
  });
type SettingsForm = z.infer<typeof schema>;

const people = PEOPLE_NAMES.map((n) => ({ value: n, label: n }));

/** Settings: edit the project's details, leadership and health, and the danger zone (archive or restore, delete). */
export function SettingsTab({ project: p, act, canEdit }: TabProps) {
  const canWrite = useHasPermission("pm.projects.write");
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [archiving, setArchiving] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const values: SettingsForm = { name: p.name, description: p.description, objectives: p.objectives, tags: p.tags, priority: p.priority, status: p.status, health: p.health, startDate: p.startDate || null, endDate: p.endDate || null, manager: p.manager, leadDeveloper: p.leadDeveloper || null, qaLead: p.qaLead || null };
  const { control, handleSubmit, reset } = useForm<SettingsForm>({ resolver: zodResolver(schema), values });
  const confirm = useForm<{ typed: string }>({ resolver: zodResolver(z.object({ typed: z.string().refine((v) => v.trim().toUpperCase() === p.id, `Type ${p.id} to confirm.`) })), values: { typed: "" } });

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ["pm-project", p.id] });
    void queryClient.invalidateQueries({ queryKey: ["pm-projects"] });
  };

  const save = handleSubmit(
    (v) => {
      updateStaticProject(p.id, { name: v.name.trim(), tags: v.tags, priority: v.priority, status: v.status, health: v.health, startDate: v.startDate ?? "", endDate: v.endDate ?? "", manager: v.manager ?? p.manager, leadDeveloper: v.leadDeveloper ?? "", qaLead: v.qaLead ?? "" }, { description: v.description, objectives: v.objectives });
      act((w) => logActivity(w, "settings", "updated the project settings"));
      refresh();
      appToast.success("Project updated", { description: v.name });
    },
    () => appToast.warning("Please fix the highlighted fields", { id: "settings-invalid" }),
  );

  return (
    <AppStack gap="md">
      <SectionHead title="Settings" subtitle="Edit project details, leadership and health. The project ID can’t be changed." />
      <AppGrid columns={12}>
        <AppGridItem span={{ base: 12, xl: 8 }}>
          <form noValidate onSubmit={(e) => void save(e)}>
            <AppStack gap="md">
              <AppPanel title="General" subtitle="Name, purpose and tags" headingLevel={2}>
                <AppGrid columns={12}>
                  <AppGridItem span={{ base: 12, sm: 8 }}>
                    <FormTextField control={control} name="name" inputType="text" label="Project name" required disabled={!canEdit} />
                  </AppGridItem>
                  <AppGridItem span={{ base: 12, sm: 4 }}>
                    <AppStack gap="md">
                      <div>
                        <AppText variant="muted">Project ID</AppText>
                        <AppText variant="strong">{p.id}</AppText>
                        <AppText variant="muted">Fixed after creation.</AppText>
                      </div>
                      <div>
                        <AppText variant="muted">Entity Name</AppText>
                        <AppText variant="strong">{p.entityName}</AppText>
                        <AppText variant="muted">Fixed after creation.</AppText>
                      </div>
                    </AppStack>
                  </AppGridItem>
                  <AppGridItem span={fieldColumns.full}>
                    <FormTextField control={control} name="description" inputType="multiline" minRows={3} label="Description" placeholder="What is this project about?" disabled={!canEdit} />
                  </AppGridItem>
                  <AppGridItem span={fieldColumns.full}>
                    <FormTextField control={control} name="objectives" inputType="multiline" minRows={3} label="Objectives" placeholder="What should it achieve?" disabled={!canEdit} />
                  </AppGridItem>
                  <AppGridItem span={fieldColumns.full}>
                    <Controller control={control} name="tags" render={({ field }) => <AppTagInput label="Tags" value={field.value} onValueChange={field.onChange} onBlur={field.onBlur} placeholder="Type a tag and press Enter" helperText="Press Enter after each tag." disabled={!canEdit} />} />
                  </AppGridItem>
                </AppGrid>
              </AppPanel>

              <AppPanel title="Dates and status" subtitle="Priority, status and timeline" headingLevel={2}>
                <AppGrid columns={12}>
                  <AppGridItem span={{ base: 12, sm: 6, xl: 3 }}>
                    <FormSelect control={control} name="priority" label="Priority" options={options(PROJECT_PRIORITIES)} disabled={!canEdit} />
                  </AppGridItem>
                  <AppGridItem span={{ base: 12, sm: 6, xl: 3 }}>
                    <FormSelect control={control} name="status" label="Status" options={options(PROJECT_STATUSES)} disabled={!canEdit} />
                  </AppGridItem>
                  <AppGridItem span={{ base: 12, sm: 6, xl: 3 }}>
                    <FormDateField control={control} name="startDate" label="Start date" clearable disabled={!canEdit} />
                  </AppGridItem>
                  <AppGridItem span={{ base: 12, sm: 6, xl: 3 }}>
                    <FormDateField control={control} name="endDate" label="Target end date" clearable disabled={!canEdit} />
                  </AppGridItem>
                </AppGrid>
              </AppPanel>

              <AppPanel title="Leadership" subtitle="The project belongs to the project manager’s department." headingLevel={2}>
                <AppGrid columns={12}>
                  <AppGridItem span={fieldColumns.third}>
                    <FormSelect control={control} name="manager" label="Project manager" options={people} searchable required disabled={!canEdit} />
                  </AppGridItem>
                  <AppGridItem span={fieldColumns.third}>
                    <FormSelect control={control} name="leadDeveloper" label="Lead developer" options={people} placeholder="Select" searchable clearable disabled={!canEdit} />
                  </AppGridItem>
                  <AppGridItem span={fieldColumns.third}>
                    <FormSelect control={control} name="qaLead" label="QA lead" options={people} placeholder="Select" searchable clearable disabled={!canEdit} />
                  </AppGridItem>
                </AppGrid>
              </AppPanel>

              <AppPanel title="Health" subtitle="How the project is tracking overall" headingLevel={2}>
                <AppGrid columns={12}>
                  <AppGridItem span={fieldColumns.half}>
                    <FormSelect control={control} name="health" label="Health" options={options(PROJECT_HEALTH)} helperText={`Last checked ${p.healthCheckedAt}`} disabled={!canEdit} />
                  </AppGridItem>
                  <AppGridItem span={fieldColumns.half}>
                    <AppText variant="muted">Budget</AppText>
                    <AppText variant="strong">{p.budget || "Not set"}</AppText>
                    <AppText variant="muted">The budget is set by finance.</AppText>
                  </AppGridItem>
                </AppGrid>
              </AppPanel>

              {canEdit ? (
                <AppActionsBar>
                  <AppButton variant="outline" onClick={() => reset(values)}>
                    Discard changes
                  </AppButton>
                  <AppButton type="submit" startIcon={<Check aria-hidden="true" />}>
                    Save changes
                  </AppButton>
                </AppActionsBar>
              ) : null}
            </AppStack>
          </form>
        </AppGridItem>

        <AppGridItem span={{ base: 12, xl: 4 }}>
          {canWrite ? (
            <AppPanel title="Danger zone" subtitle="These actions affect everyone on the project." headingLevel={2}>
              <AppStack gap="lg">
                <AppStack gap="sm">
                  <AppText variant="strong">{p.archived ? "Restore project" : "Archive project"}</AppText>
                  <AppText variant="muted">{p.archived ? "Make the project editable again." : "Make it read-only and hide it from active lists."}</AppText>
                  <AppStack direction="row">
                    <AppButton
                      variant="outline"
                      onClick={() => {
                        if (p.archived) {
                          setStaticProjectArchived(p.id, false);
                          act((w) => logActivity(w, "settings", "restored the project"));
                          refresh();
                          appToast.success("Project restored");
                        } else setArchiving(true);
                      }}
                    >
                      {p.archived ? "Restore" : "Archive"}
                    </AppButton>
                  </AppStack>
                </AppStack>
                <AppStack gap="sm">
                  <AppText variant="strong">Delete project</AppText>
                  <AppText variant="muted">Removes the project, its tasks, sprints and history.</AppText>
                  <AppStack direction="row">
                    <AppButton variant="danger" startIcon={<Trash2 aria-hidden="true" />} onClick={() => setDeleteOpen(true)}>
                      Delete
                    </AppButton>
                  </AppStack>
                </AppStack>
              </AppStack>
            </AppPanel>
          ) : null}
        </AppGridItem>
      </AppGrid>

      <ConfirmDialog
        open={archiving}
        onOpenChange={setArchiving}
        title={`Archive ${p.name}?`}
        message="The project becomes read-only and is hidden from the project list. You can restore it from this page."
        confirmLabel="Archive"
        onConfirm={() => {
          setStaticProjectArchived(p.id, true);
          act((w) => logActivity(w, "settings", "archived the project"));
          refresh();
          appToast.success("Project archived");
        }}
      />
      <FormDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={`Delete ${p.name}?`}
        description="This removes the tasks, sprints and all history. It can’t be undone."
        submitLabel="Delete project"
        onSubmit={(e) => {
          void confirm.handleSubmit(() => {
            deleteStaticProject(p.id);
            dropWorkspace(p.id);
            refresh();
            appToast.success("Project deleted", { description: p.name });
            navigate("/pm/projects");
          })(e);
        }}
      >
        <FormTextField control={confirm.control} name="typed" inputType="text" label={`Type ${p.id} to confirm`} placeholder={p.id} />
      </FormDialog>
    </AppStack>
  );
}
