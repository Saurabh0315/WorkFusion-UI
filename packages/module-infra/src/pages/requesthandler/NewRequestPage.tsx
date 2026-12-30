import { zodResolver } from "@hookform/resolvers/zod";
import {
  AppButton,
  AppErrorState,
  AppGrid,
  AppGridItem,
  AppLoadingState,
  AppPageContainer,
  AppPageHeader,
  AppPanel,
  AppRadioGroup,
  AppSelect,
  AppStack,
  AppText,
  AppTextArea,
} from "@techraq/ui-react";
import { ApiError, appToast, fieldColumns, FormDateField, FormSelect, FormTextField } from "@techraq-platform/platform";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check } from "lucide-react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { useNavigate } from "react-router";
import { ApprovalFlow } from "./ApprovalFlow";
import { accessLevelOptions, getRequestTypeIcon, priorityOptions } from "./requestData";
import { createRequest, getRequestCategories, getRequestProjects, getRequestTypes, MY_REQUESTS_QUERY_KEY } from "./requestApi";
import { newRequestSchema, type NewRequestValues } from "./schema";

const LIST_PATH = "/infra/requests";

const requestTypes = [
  { value: "Biomatrix Access", description: "Office biometric / door access" },
  { value: "Azure Access", description: "Subscriptions, resource groups, roles" },
  { value: "Database Access", description: "PostgreSQL, SQL Server, MongoDB" },
  { value: "IONOS Access", description: "IONOS cloud & hosting panel" },
  { value: "Laptop/System Request", description: "New, replacement or upgrade" },
  { value: "Active Directory Access", description: "AD groups, shared drives, mail lists" },
  { value: "Local Server Access", description: "On-prem servers & file shares" },
  { value: "Software Installation", description: "Install approved software" },
  { value: "Software License Request", description: "Paid licences & seats" },
];

export function NewRequestPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const categoriesQuery = useQuery({
    queryKey: ["infra-request-categories"],
    queryFn: ({ signal }) => getRequestCategories(signal),
  });
  const projectsQuery = useQuery({
    queryKey: ["infra-request-projects"],
    queryFn: ({ signal }) => getRequestProjects(signal),
  });
  const {
    control,
    handleSubmit,
    setValue,
    formState: { isSubmitting },
  } = useForm<NewRequestValues>({
    resolver: zodResolver(newRequestSchema),
    mode: "onTouched",
    defaultValues: {
      requestCategoryId: "",
      requestTypeId: "",
      resourceEnvironment: "",
      accessLevel: "",
      neededBy: null,
      accessUntil: null,
      projectId: "",
      priority: "Normal",
      businessJustification: "",
    },
  });

  const categoryId = useWatch({ control, name: "requestCategoryId" });
  const typesQuery = useQuery({
    queryKey: ["infra-request-types", categoryId],
    queryFn: ({ signal }) => getRequestTypes(Number(categoryId), signal),
    enabled: /^[1-9]\d*$/.test(categoryId) && Number.isSafeInteger(Number(categoryId)),
  });

  const submit = handleSubmit(async (values) => {
    try {
      if (!values.neededBy) throw new Error("Select the date it is needed by.");
      const created = await createRequest({
        requestCategoryId: Number(values.requestCategoryId),
        requestTypeId: Number(values.requestTypeId),
        resourceEnvironment: values.resourceEnvironment,
        accessLevel: values.accessLevel,
        neededBy: values.neededBy,
        accessUntil: values.accessUntil,
        projectId: Number(values.projectId),
        priority: values.priority,
        businessJustification: values.businessJustification,
      });
      await queryClient.invalidateQueries({ queryKey: MY_REQUESTS_QUERY_KEY });
      appToast.success("Request saved", { description: `${created.requestNumber} was saved as a draft.` });
      void navigate(LIST_PATH);
    } catch (error) {
      appToast.error(
        error instanceof ApiError && error.detail
          ? error.detail
          : error instanceof Error ? error.message : "Could not save the request.",
      );
    }
  });

  return (
    <AppPageContainer width="wide">
      <AppPageHeader
        title="Raise a request"
        subtitle="Choose a request type and enter its details. New requests are saved as drafts."
        backHref={LIST_PATH}
        backLabel="Back to my requests"
      />
      <form onSubmit={submit} noValidate>
        <AppGrid columns={{ base: 1, xl: 12 }}>
          <AppGridItem span={{ base: 1, xl: 9 }}>
            <AppStack gap="lg">
              <AppPanel title="1 · Choose request type">
                <AppStack gap="md">
                  {categoriesQuery.isPending ? <AppLoadingState label="Loading request teams..." /> : null}
                  {categoriesQuery.isError ? (
                    <AppErrorState error={categoriesQuery.error} title="Could not load request teams" onRetry={() => void categoriesQuery.refetch()} />
                  ) : null}
                  {categoriesQuery.isSuccess ? (
                    <Controller
                      control={control}
                      name="requestCategoryId"
                      render={({ field, fieldState }) => (
                        <AppSelect
                          label="Request team"
                          name={field.name}
                          value={field.value || null}
                          options={categoriesQuery.data.map(({ id, name }) => ({ value: String(id), label: name }))}
                          onValueChange={(value) => {
                            field.onChange(value ?? "");
                            setValue("requestTypeId", "", { shouldDirty: true, shouldValidate: true });
                          }}
                          onBlur={field.onBlur}
                          error={fieldState.error?.message ?? null}
                          required
                        />
                      )}
                    />
                  ) : null}
                  {categoriesQuery.isSuccess && categoriesQuery.data.length === 0 ? (
                    <AppText variant="muted">No request teams are configured.</AppText>
                  ) : null}
                  {categoryId && typesQuery.isPending ? <AppLoadingState label="Loading request types..." /> : null}
                  {typesQuery.isError ? (
                    <AppErrorState error={typesQuery.error} title="Could not load request types" onRetry={() => void typesQuery.refetch()} />
                  ) : null}
                  {categoryId && typesQuery.isSuccess && typesQuery.data.length === 0 ? (
                    <AppText variant="muted">No request types are configured for this team.</AppText>
                  ) : null}
                  <Controller
                    control={control}
                    name="requestTypeId"
                    render={({ field, fieldState }) => (
                      <AppRadioGroup
                        name={field.name}
                        label="Request type"
                        hideLabel
                        appearance="cards"
                        columns={3}
                        options={(typesQuery.data ?? []).map((type) => {
                          const Icon = getRequestTypeIcon(type.name);
                          return {
                            value: String(type.id),
                            label: type.name,
                            description: requestTypes.find((item) => item.value === type.name)?.description,
                            icon: <Icon aria-hidden="true" />,
                          };
                        })}
                        value={field.value}
                        onValueChange={field.onChange}
                        onBlur={field.onBlur}
                        error={fieldState.error?.message ?? null}
                      />
                    )}
                  />
                </AppStack>
              </AppPanel>

              <AppPanel title="2 · Details">
                <AppGrid columns={12}>
                  <AppGridItem span={fieldColumns.half}>
                    <FormTextField control={control} name="resourceEnvironment" label="Resource / environment" inputType="text" maxLength={250} required />
                  </AppGridItem>
                  <AppGridItem span={fieldColumns.half}>
                    <FormSelect control={control} name="accessLevel" label="Access level" options={accessLevelOptions} required />
                  </AppGridItem>
                  <AppGridItem span={fieldColumns.half}>
                    <FormDateField control={control} name="neededBy" label="Needed by" required />
                  </AppGridItem>
                  <AppGridItem span={fieldColumns.half}>
                    <FormDateField control={control} name="accessUntil" label="Access until" />
                  </AppGridItem>
                  <AppGridItem span={fieldColumns.half}>
                    {projectsQuery.isPending ? <AppLoadingState label="Loading projects..." /> : null}
                    {projectsQuery.isError ? (
                      <AppStack gap="sm">
                        <AppErrorState error={projectsQuery.error} title="Could not load projects" />
                        <AppButton type="button" variant="outline" onClick={() => void projectsQuery.refetch()}>Retry loading projects</AppButton>
                      </AppStack>
                    ) : null}
                    {projectsQuery.isSuccess ? (
                      <>
                        <FormSelect control={control} name="projectId" label="Project Name" options={projectsQuery.data.map((project) => ({ value: String(project.projectId), label: project.name }))} required />
                        {projectsQuery.data.length === 0 ? <AppText variant="muted">No projects are available.</AppText> : null}
                      </>
                    ) : null}
                  </AppGridItem>
                  <AppGridItem span={fieldColumns.half}>
                    <FormSelect control={control} name="priority" label="Priority" options={priorityOptions} required />
                  </AppGridItem>
                  <AppGridItem span={fieldColumns.full}>
                    <Controller
                      control={control}
                      name="businessJustification"
                      render={({ field, fieldState }) => (
                        <AppTextArea
                          name={field.name}
                          label="Business justification"
                          required
                          rows={4}
                          maxLength={500}
                          value={field.value}
                          onValueChange={field.onChange}
                          onBlur={field.onBlur}
                          error={fieldState.error?.message ?? null}
                        />
                      )}
                    />
                  </AppGridItem>
                </AppGrid>
              </AppPanel>

              <AppStack direction="row" gap="md" justify="end">
                <AppButton variant="outline" href={LIST_PATH}>Cancel</AppButton>
                <AppButton type="submit" startIcon={<Check aria-hidden />} loading={isSubmitting} disabled={categoriesQuery.isPending || categoriesQuery.isError || typesQuery.isFetching || typesQuery.isError || projectsQuery.isPending || projectsQuery.isError}>
                  Save draft
                </AppButton>
              </AppStack>
            </AppStack>
          </AppGridItem>
          <AppGridItem span={{ base: 1, xl: 3 }}>
            <AppPanel title="Approval flow">
              <AppStack gap="md">
                <AppText variant="muted">Example flow only. Approval details are not provided by the API.</AppText>
                <ApprovalFlow />
              </AppStack>
            </AppPanel>
          </AppGridItem>
        </AppGrid>
      </form>
    </AppPageContainer>
  );
}
