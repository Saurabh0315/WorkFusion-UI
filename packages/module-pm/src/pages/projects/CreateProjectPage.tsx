import { zodResolver } from "@hookform/resolvers/zod";
import { AppActionsBar, AppButton, AppGrid, AppGridItem, AppKeyValue, AppPageContainer, AppPageHeader, AppPanel, AppStack, AppTagInput, AppText } from "@techraq/ui-react";
import { ApiError, appToast, createProject, fieldColumns, FormDateField, FormSelect, FormTextField, getActiveEmployees, getAssetMasterDropdowns, getClients, getProjectById, getProjectTeam, RequirePermission, updateProject } from "@techraq-platform/platform";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, CirclePlus, Trash2 } from "lucide-react";
import { useEffect } from "react";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import { useNavigate, useParams } from "react-router";
import { autoProjectId, PROJECT_PRIORITIES, PROJECT_STATUSES } from "./model";
import { createProjectSchema, emptyMember, emptyProject, type CreateProjectForm } from "./schema";

const LIST_PATH = "/pm/projects";
const options = (values: readonly string[]) => values.map((value) => ({ value, label: value }));

const useLookup = (type: string) =>
  useQuery({
    queryKey: ["pm-lookup", type],
    queryFn: async ({ signal }) => (await getAssetMasterDropdowns(type, 0, signal)).map((i) => ({ id: String(i.id), name: i.name })),
  });

export function CreateProjectPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const projectId = Number(useParams().projectId) || 0;
  const isEdit = projectId > 0;

  const existing = useQuery({
    queryKey: ["pm-project", projectId],
    enabled: isEdit,
    gcTime: 0,
    queryFn: async ({ signal }): Promise<CreateProjectForm> => {
      const [p, team] = await Promise.all([getProjectById(projectId, signal), getProjectTeam(projectId, signal)]);
      return {
        entityId: String(p.entityId),
        clientId: String(p.clientId),
        name: p.name,
        code: p.code,
        description: p.description ?? "",
        objectives: p.objectives ?? "",
        tags: p.tags ? p.tags.split(",").map((t) => t.trim()).filter(Boolean) : [],
        priority: p.priority as CreateProjectForm["priority"],
        status: p.status,
        startDate: p.startDate,
        dueDate: p.dueDate,
        teamMembers: team.map((m) => ({ userId: String(m.userId), designation: String(m.designation), startDate: m.startDate, endDate: m.endDate, allocation: String(m.allocation) })),
      };
    },
  });

  const { control, handleSubmit, formState, setValue } = useForm<CreateProjectForm>({ resolver: zodResolver(createProjectSchema), defaultValues: emptyProject(), values: existing.data, resetOptions: { keepDirtyValues: true }, mode: "onTouched" });
  const { fields, append, remove } = useFieldArray({ control, name: "teamMembers" });
  const v = useWatch({ control });

  const entities = useLookup("EntityName");
  const designations = useLookup("Designation");
  const clients = useQuery({
    queryKey: ["pm-clients", v.entityId],
    enabled: !!v.entityId,
    queryFn: async ({ signal }) => (await getClients(Number(v.entityId), signal)).map((c) => ({ id: String(c.id), name: c.name })),
  });
  const users = useQuery({
    queryKey: ["pm-users"],
    queryFn: async () => {
      const body: any = await getActiveEmployees();
      const rows: { entityId: number; name: string }[] = body?.result?.[0]?.employees ?? [];
      return rows.map((e) => ({ id: String(e.entityId), name: e.name }));
    },
  });

  // Clear the client only if it does not belong to the chosen entity.
  useEffect(() => {
    if (v.clientId && clients.data && !clients.data.some((c) => c.id === v.clientId)) setValue("clientId", "");
  }, [clients.data, v.clientId, setValue]);

  const byId = (list: { id: string; name: string }[] = []) => list.map((i) => ({ value: i.id, label: i.name }));

  const create = handleSubmit(
    async (f) => {
      try {
        const request = {
          name: f.name.trim(),
          code: (f.code || autoProjectId(f.name)).toUpperCase(),
          description: f.description,
          entityId: Number(f.entityId),
          objectives: f.objectives,
          tags: f.tags.join(","),
          priority: f.priority,
          clientId: Number(f.clientId),
          status: f.status,
          startDate: f.startDate!,
          dueDate: f.dueDate!,
          teamMembers: f.teamMembers.map((m) => ({
            userId: Number(m.userId),
            designation: Number(m.designation),
            startDate: m.startDate!,
            endDate: m.endDate!,
            allocation: Number(m.allocation),
          })),
        };
        if (isEdit) await updateProject(projectId, request);
        else await createProject(request);
        await queryClient.invalidateQueries({ queryKey: ["pm-projects"] });
        appToast.success(isEdit ? "Project updated" : "Project created", { description: f.name });
        navigate(LIST_PATH);
      } catch (error) {
        appToast.error(isEdit ? "Failed to update project" : "Failed to create project", { description: error instanceof ApiError ? (error.detail ?? error.message) : error instanceof Error ? error.message : "Saving the project failed." });
      }
    },
    () => appToast.warning("Please fix the highlighted fields", { id: "project-invalid" }),
  );

  const half = { base: 12, sm: 6 } as const;
  const third = { base: 12, sm: 4 } as const;

  return (
    <AppPageContainer width="wide">
      <AppPageHeader title={isEdit ? "Edit project" : "Create project"} subtitle={isEdit ? "The project code cannot be changed." : "The project code is generated from the name if you leave it empty."} backHref={LIST_PATH} backLabel="Back to projects" />
      <RequirePermission permission="pm.projects.write">
        <form noValidate onSubmit={(e) => void create(e)}>
          <AppGrid columns={12}>
            <AppGridItem span={{ base: 12, xl: 8 }}>
              <AppStack gap="md">
                <AppPanel title="Details" headingLevel={2}>
                  <AppGrid columns={12}>
                    <AppGridItem span={half}><FormSelect control={control} name="entityId" label="Entity Name" options={byId(entities.data)} placeholder="Select" required /></AppGridItem>
                    <AppGridItem span={half}><FormSelect control={control} name="clientId" label="Client Name" options={byId(clients.data)} placeholder="Select" searchable required /></AppGridItem>
                    <AppGridItem span={half}><FormTextField control={control} name="name" inputType="text" label="Project name" required /></AppGridItem>
                    <AppGridItem span={half}><FormTextField control={control} name="code" inputType="text" label="Project code" placeholder={autoProjectId(v.name ?? "") || "Auto"} maxLength={20} disabled={isEdit} /></AppGridItem>
                    <AppGridItem span={fieldColumns.full}><FormTextField control={control} name="description" inputType="multiline" minRows={3} label="Description" /></AppGridItem>
                    <AppGridItem span={fieldColumns.full}><FormTextField control={control} name="objectives" inputType="multiline" minRows={3} label="Objectives" /></AppGridItem>
                    <AppGridItem span={fieldColumns.full}>
                      <Controller control={control} name="tags" render={({ field }) => <AppTagInput label="Tags" value={field.value} onValueChange={field.onChange} onBlur={field.onBlur} placeholder="Type a tag and press Enter" />} />
                    </AppGridItem>
                  </AppGrid>
                </AppPanel>

                <AppPanel title="Dates and status" headingLevel={2}>
                  <AppGrid columns={12}>
                    <AppGridItem span={half}><FormSelect control={control} name="priority" label="Priority" options={options(PROJECT_PRIORITIES)} /></AppGridItem>
                    <AppGridItem span={half}><FormSelect control={control} name="status" label="Status" options={options([...new Set([...PROJECT_STATUSES, ...(v.status ? [v.status] : [])])])} /></AppGridItem>
                    <AppGridItem span={half}><FormDateField control={control} name="startDate" label="Start date" required /></AppGridItem>
                    <AppGridItem span={half}><FormDateField control={control} name="dueDate" label="Due date" required /></AppGridItem>
                  </AppGrid>
                </AppPanel>

                <AppPanel
                  title="Team"
                  headingLevel={2}
                  headerActions={<AppButton variant="ghost" startIcon={<CirclePlus aria-hidden="true" />} onClick={() => append(emptyMember())}>Add member</AppButton>}
                >
                  {fields.length ? (
                    <AppStack gap="md">
                      {fields.map((row, i) => (
                        <AppGrid key={row.id} columns={12}>
                          <AppGridItem span={third}><FormSelect control={control} name={`teamMembers.${i}.userId`} label="Team (user name)" options={byId(users.data)} placeholder="Select" searchable required /></AppGridItem>
                          <AppGridItem span={third}><FormSelect control={control} name={`teamMembers.${i}.designation`} label="Designation" options={byId(designations.data)} placeholder="Select" required /></AppGridItem>
                          <AppGridItem span={third}><FormTextField control={control} name={`teamMembers.${i}.allocation`} inputType="text" label="Allocation %" required /></AppGridItem>
                          <AppGridItem span={third}><FormDateField control={control} name={`teamMembers.${i}.startDate`} label="Start date" required /></AppGridItem>
                          <AppGridItem span={third}><FormDateField control={control} name={`teamMembers.${i}.endDate`} label="End date" required /></AppGridItem>
                          <AppGridItem span={third}>
                            <AppButton variant="ghost" startIcon={<Trash2 aria-hidden="true" />} onClick={() => remove(i)}>Remove</AppButton>
                          </AppGridItem>
                        </AppGrid>
                      ))}
                    </AppStack>
                  ) : (
                    <AppText variant="muted">No team members yet.</AppText>
                  )}
                </AppPanel>

                <AppActionsBar>
                  <AppButton variant="outline" href={LIST_PATH}>Cancel</AppButton>
                  <AppButton type="submit" disabled={formState.isSubmitting || (isEdit && !existing.data)} startIcon={<Check aria-hidden="true" />}>{isEdit ? "Save changes" : "Create project"}</AppButton>
                </AppActionsBar>
              </AppStack>
            </AppGridItem>
            <AppGridItem span={{ base: 12, xl: 4 }}>
              <AppPanel title="Review" headingLevel={2}>
                <AppKeyValue
                  columns="always"
                  labelWidth={120}
                  items={[
                    { label: "Entity", value: entities.data?.find((e) => e.id === v.entityId)?.name ?? "—" },
                    { label: "Client", value: clients.data?.find((c) => c.id === v.clientId)?.name ?? "—" },
                    { label: "Project", value: v.name || "—" },
                    { label: "Status", value: v.status },
                    { label: "Priority", value: v.priority },
                    { label: "Start date", value: v.startDate || "—" },
                    { label: "Due date", value: v.dueDate || "—" },
                    { label: "Members", value: fields.length || "—" },
                  ]}
                />
              </AppPanel>
            </AppGridItem>
          </AppGrid>
        </form>
      </RequirePermission>
    </AppPageContainer>
  );
}