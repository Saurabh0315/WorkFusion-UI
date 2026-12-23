import { zodResolver } from "@hookform/resolvers/zod";
import { AppActionsBar, AppAvatar, AppBadge, AppButton, AppGrid, AppGridItem, AppKeyValue, AppNote, AppPageContainer, AppPageHeader, AppPanel, AppStack, AppTagInput, AppText, FormatDataType, useUiTime } from "@techraq/ui-react";
import { appToast, fieldColumns, FormDateField, FormSelect, FormTextField, RequirePermission } from "@techraq-platform/platform";
import { useQueryClient } from "@tanstack/react-query";
import { Check, CirclePlus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { useNavigate } from "react-router";
import { AddMemberDialog } from "./AddMemberDialog";
import { autoProjectId, CURRENT_USER, PEOPLE, PEOPLE_NAMES, PROJECT_PRIORITIES, PROJECT_STATUSES, statusTone } from "./model";
import { createProjectSchema, emptyProject, type CreateProjectForm } from "./schema";
import { addStaticProject, staticProjectIdTaken } from "./staticData";

const LIST_PATH = "/pm/projects";
const options = (values: readonly string[]) => values.map((value) => ({ value, label: value }));
const people = PEOPLE_NAMES.map((n) => ({ value: n, label: n }));

/** The review card beside the form: the choices so far, as the project will be created. */
function Review({ control }: { control: ReturnType<typeof useForm<CreateProjectForm>>["control"] }) {
  const time = useUiTime();
  const v = useWatch({ control });
  const id = (v.id || autoProjectId(v.name ?? "")).toUpperCase();
  const date = (d?: string | null) => (d ? time.formatData(FormatDataType.Date, d) : "—");
  const team = v.team ?? [];
  return (
    <AppKeyValue
      columns="always"
      labelWidth={120}
      items={[
        { label: "Project", value: v.name ? `${v.name}${id ? ` (${id})` : ""}` : "—" },
        { label: "Status", value: v.status ? <AppBadge tone={statusTone[v.status]} dot>{v.status}</AppBadge> : "—" },
        { label: "Priority", value: v.priority },
        { label: "Dates", value: v.startDate || v.endDate ? `${date(v.startDate)} → ${date(v.endDate)}` : "— → —" },
        { label: "Project manager", value: v.manager },
        { label: "Department", value: v.manager ? PEOPLE[v.manager]?.department : "—" },
        { label: "Lead developer", value: v.leadDeveloper },
        { label: "QA lead", value: v.qaLead },
        { label: "Members", value: team.length ? `${team.length} member${team.length > 1 ? "s" : ""}` : "—" },
      ]}
    />
  );
}

/** Create project: details, dates and status, leadership and team, with a review of the choices beside the form (static data for now). */
export function CreateProjectPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const form = useForm<CreateProjectForm>({ resolver: zodResolver(createProjectSchema), defaultValues: emptyProject(CURRENT_USER), mode: "onTouched" });
  const { control, handleSubmit, setValue, setError, getValues } = form;
  const name = useWatch({ control, name: "name" });
  const team = useWatch({ control, name: "team" });
  const [addOpen, setAddOpen] = useState(false);

  const create = handleSubmit(
    async (values) => {
      const id = (values.id || autoProjectId(values.name)).toUpperCase();
      if (staticProjectIdTaken(id)) {
        setError("id", { message: `The ID ${id} is already used.` });
        return;
      }
      addStaticProject({
        id,
        name: values.name.trim(),
        manager: values.manager ?? CURRENT_USER,
        status: values.status,
        priority: values.priority,
        health: "Not measured",
        startDate: values.startDate ?? "",
        endDate: values.endDate ?? "",
        tags: values.tags,
        leadDeveloper: values.leadDeveloper ?? "",
        qaLead: values.qaLead ?? "",
        members: values.team,
      }, { description: values.description, objectives: values.objectives, healthCheckedAt: "—" });
      await queryClient.invalidateQueries({ queryKey: ["pm-projects"] });
      appToast.warning("Preview created", { description: "Not saved to the backend or shown in the project list." });
      navigate(LIST_PATH);
    },
    () => appToast.warning("Please fix the highlighted fields", { id: "project-invalid" }),
  );

  const taken = [getValues("manager"), getValues("leadDeveloper"), getValues("qaLead"), ...team].filter((n): n is string => !!n);

  return (
    <AppPageContainer width="wide">
      <AppPageHeader title="Create project" subtitle="Leaders and team members become project members. The project ID is generated from the name if you leave it empty." backHref={LIST_PATH} backLabel="Back to projects" />
      <RequirePermission permission="pm.projects.write">
        <AppNote variant="amber">This form is a preview. Projects created here are not saved to the backend and will not appear in the project list.</AppNote>
        <form noValidate onSubmit={(e) => void create(e)}>
          <AppGrid columns={12}>
            <AppGridItem span={{ base: 12, xl: 8 }}>
              <AppStack gap="md">
                <AppPanel title="Details" subtitle="Name, purpose and tags" headingLevel={2}>
                  <AppGrid columns={12}>
                    <AppGridItem span={{ base: 12, sm: 8 }}>
                      <FormTextField control={control} name="name" inputType="text" label="Project name" placeholder="e.g. Atlas Platform" required />
                    </AppGridItem>
                    <AppGridItem span={{ base: 12, sm: 4 }}>
                      <FormTextField control={control} name="id" inputType="text" label="Project ID" placeholder={autoProjectId(name) || "Auto"} maxLength={6} helperText="e.g. ATL. Fixed after creation." />
                    </AppGridItem>
                    <AppGridItem span={fieldColumns.full}>
                      <FormTextField control={control} name="description" inputType="multiline" minRows={3} label="Description" placeholder="What is this project about?" />
                    </AppGridItem>
                    <AppGridItem span={fieldColumns.full}>
                      <FormTextField control={control} name="objectives" inputType="multiline" minRows={3} label="Objectives" placeholder="What should it achieve?" />
                    </AppGridItem>
                    <AppGridItem span={fieldColumns.full}>
                      <Controller control={control} name="tags" render={({ field }) => <AppTagInput label="Tags" value={field.value} onValueChange={field.onChange} onBlur={field.onBlur} placeholder="Type a tag and press Enter" helperText="Press Enter after each tag." />} />
                    </AppGridItem>
                  </AppGrid>
                </AppPanel>

                <AppPanel title="Dates and status" subtitle="Priority, status and timeline" headingLevel={2}>
                  <AppGrid columns={12}>
                    <AppGridItem span={{ base: 12, sm: 6, xl: 3 }}>
                      <FormSelect control={control} name="priority" label="Priority" options={options(PROJECT_PRIORITIES)} />
                    </AppGridItem>
                    <AppGridItem span={{ base: 12, sm: 6, xl: 3 }}>
                      <FormSelect control={control} name="status" label="Status" options={options(PROJECT_STATUSES)} />
                    </AppGridItem>
                    <AppGridItem span={{ base: 12, sm: 6, xl: 3 }}>
                      <FormDateField control={control} name="startDate" label="Start date" clearable />
                    </AppGridItem>
                    <AppGridItem span={{ base: 12, sm: 6, xl: 3 }}>
                      <FormDateField control={control} name="endDate" label="Target end date" clearable />
                    </AppGridItem>
                  </AppGrid>
                </AppPanel>

                <AppPanel title="Leadership" subtitle="The project belongs to the project manager’s department." headingLevel={2}>
                  <AppGrid columns={12}>
                    <AppGridItem span={fieldColumns.third}>
                      <FormSelect control={control} name="manager" label="Project manager" options={people} placeholder="Select" searchable required />
                    </AppGridItem>
                    <AppGridItem span={fieldColumns.third}>
                      <FormSelect control={control} name="leadDeveloper" label="Lead developer" options={people} placeholder="Select" searchable clearable />
                    </AppGridItem>
                    <AppGridItem span={fieldColumns.third}>
                      <FormSelect control={control} name="qaLead" label="QA lead" options={people} placeholder="Select" searchable clearable />
                    </AppGridItem>
                  </AppGrid>
                </AppPanel>

                <AppPanel
                  title="Team"
                  subtitle="Members can also be added later on the Team tab."
                  headingLevel={2}
                  headerActions={
                    <AppButton variant="ghost" startIcon={<CirclePlus aria-hidden="true" />} onClick={() => setAddOpen(true)}>
                      Add member
                    </AppButton>
                  }
                >
                  {team.length ? (
                    <AppStack gap="md">
                      {team.map((member) => (
                        <AppStack key={member} direction="row" gap="sm" align="center" justify="between">
                          <AppStack direction="row" gap="sm" align="center">
                            <AppAvatar name={member} size="sm" decorative />
                            <AppStack gap="sm">
                              <AppText variant="strong">{member}</AppText>
                              <AppText variant="muted">
                                {PEOPLE[member]?.role} · {PEOPLE[member]?.department}
                              </AppText>
                            </AppStack>
                          </AppStack>
                          <AppButton iconOnly size="sm" variant="ghost" ariaLabel={`Remove ${member}`} onClick={() => setValue("team", team.filter((m) => m !== member), { shouldDirty: true })}>
                            <Trash2 aria-hidden="true" />
                          </AppButton>
                        </AppStack>
                      ))}
                    </AppStack>
                  ) : (
                    <AppText variant="muted">No other members yet.</AppText>
                  )}
                </AppPanel>

                <AppActionsBar>
                  <AppButton variant="outline" href={LIST_PATH}>
                    Cancel
                  </AppButton>
                  <AppButton type="submit" startIcon={<Check aria-hidden="true" />}>
                    Create project
                  </AppButton>
                </AppActionsBar>
              </AppStack>
            </AppGridItem>
            <AppGridItem span={{ base: 12, xl: 4 }}>
              <AppPanel title="Review" subtitle="The budget is set by finance after the project is created." headingLevel={2}>
                <Review control={control} />
              </AppPanel>
            </AppGridItem>
          </AppGrid>
        </form>
      </RequirePermission>
      <AddMemberDialog open={addOpen} onOpenChange={setAddOpen} taken={taken} onAdd={(names) => setValue("team", [...team, ...names], { shouldDirty: true })} />
    </AppPageContainer>
  );
}
