import { zodResolver } from "@hookform/resolvers/zod";
import {
  AppButton,
  AppGrid,
  AppGridItem,
  AppPageContainer,
  AppPageHeader,
  AppPanel,
  AppRadioGroup,
  AppStack,
  AppStepper,
  AppText,
  AppTextArea,
} from "@techraq/ui-react";
import { appToast, fieldColumns, FormDateField, FormSelect } from "@techraq-platform/platform";
import { Check } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { useNavigate } from "react-router";
import { accessLevelOptions, approvalFlow, priorityOptions, projectOptions, requestTypes, resourceOptions } from "./requestData";
import { newRequestSchema, type NewRequestValues } from "./schema";

const LIST_PATH = "/infra/requests";

/** Raise a request: choose a type, fill in the details, and see the approval flow it will follow. */
export function NewRequestPage() {
  const navigate = useNavigate();
  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<NewRequestValues>({
    resolver: zodResolver(newRequestSchema),
    mode: "onTouched",
    defaultValues: {
      requestType: "Azure Access",
      resource: "",
      accessLevel: "",
      neededBy: null,
      accessUntil: null,
      project: "",
      priority: "Normal",
      justification: "",
    },
  });

  const submit = handleSubmit(async () => {
    appToast.success("Request submitted", { description: "Sent to Arjun Mehta for approval." });
    void navigate(LIST_PATH);
  });

  return (
    <AppPageContainer width="wide">
      <AppPageHeader
        title="Raise a request"
        subtitle="Pick a request type. It's routed to your Delivery Manager, then IT Admin for provisioning."
        backHref={LIST_PATH}
        backLabel="Back to my requests"
      />
      <form onSubmit={submit} noValidate>
        <AppGrid columns={{ base: 1, xl: 3 }}>
          <AppGridItem span={{ base: 1, xl: 2 }}>
            <AppStack gap="lg">
              <AppPanel title="1 · Choose request type">
                <Controller
                  control={control}
                  name="requestType"
                  render={({ field, fieldState }) => (
                    <AppRadioGroup
                      name={field.name}
                      label="Request type"
                      hideLabel
                      appearance="cards"
                      columns={3}
                      options={requestTypes.map((t) => ({ value: t.value, label: t.value, description: t.description }))}
                      value={field.value}
                      onValueChange={field.onChange}
                      onBlur={field.onBlur}
                      error={fieldState.error?.message ?? null}
                    />
                  )}
                />
              </AppPanel>

              <AppPanel title="2 · Details">
                <AppGrid columns={12}>
                  <AppGridItem span={fieldColumns.half}>
                    <FormSelect control={control} name="resource" label="Resource / environment" options={resourceOptions} required />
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
                    <FormSelect control={control} name="project" label="Project" options={projectOptions} required />
                  </AppGridItem>
                  <AppGridItem span={fieldColumns.half}>
                    <FormSelect control={control} name="priority" label="Priority" options={priorityOptions} required />
                  </AppGridItem>
                  <AppGridItem span={fieldColumns.full}>
                    <Controller
                      control={control}
                      name="justification"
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
                <AppButton variant="outline" href={LIST_PATH}>
                  Cancel
                </AppButton>
                <AppButton type="button" variant="outline" onClick={() => appToast.success("Draft saved", { description: "You can finish it later." })}>
                  Save draft
                </AppButton>
                <AppButton type="submit" startIcon={<Check aria-hidden />} loading={isSubmitting}>
                  Submit request
                </AppButton>
              </AppStack>
            </AppStack>
          </AppGridItem>

          <AppPanel title="Approval flow">
            <AppStack gap="md">
              <AppStepper label="Approval flow" orientation="vertical" currentIndex={0} steps={approvalFlow.map((s, i) => ({ id: String(i), label: `${s.label} · ${s.detail}` }))} />
              <AppText variant="muted">Every request follows the same path: Requester → Delivery Manager → IT Admin → Access provisioned → Notification.</AppText>
            </AppStack>
          </AppPanel>
        </AppGrid>
      </form>
    </AppPageContainer>
  );
}
