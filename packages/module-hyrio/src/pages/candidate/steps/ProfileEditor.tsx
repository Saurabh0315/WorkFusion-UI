import { zodResolver } from "@hookform/resolvers/zod";
import { AppAlert, AppButton, AppPageHeader, AppPanel, AppStack, AppStepper, useUiTime } from "@techraq/ui-react";
import { Check, ChevronLeft, ChevronRight, Download, Eye, Upload } from "lucide-react";
import { addUpdateCandidate, ApiError, appToast } from "@techraq-platform/platform";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { FormProvider, useForm, type FieldErrors } from "react-hook-form";
import { toPayload, SubmitStatus, type SubmitStatusId } from "../mapping";
import { COMMON } from "../options";
import { useCommonOptions } from "../useCommonOptions";
import { CertificationsStep } from "./CertificationsStep";
import { EducationStep } from "./EducationStep";
import { ProfessionalDetailsStep } from "./ProfessionalDetailsStep";
import { ProfilePreview } from "../view/ProfilePreview";
import { makeProfileSchema, stepFields, type ProfileForm } from "../schema";
import { SkillsStep } from "./SkillsStep";
import { UploadCvDialog } from "./UploadCvDialog";
import { WorkExperienceStep } from "./WorkExperienceStep";

const steps = [
  { id: "details", label: "Professional Details", reachable: true },
  { id: "education", label: "Education", reachable: true },
  { id: "experience", label: "Work Experience", reachable: true },
  { id: "certifications", label: "Professional Certifications", reachable: true },
  { id: "skills", label: "Skills", reachable: true },
];
const LIST_PATH = "/hyrio/candidates";

/** The steps that hold at least one of the fields with errors. */
function stepsWithErrors(errors: FieldErrors<ProfileForm>): number[] {
  const bad = new Set(Object.keys(errors));
  return Object.entries(stepFields)
    .filter(([, fields]) => fields.some((f) => bad.has(f)))
    .map(([index]) => Number(index));
}

/** The five-step candidate form, shared by the add and edit pages. Save a draft at any point; Submit checks every step. */
export function ProfileEditor({ initial, initialId }: { initial: ProfileForm; initialId?: string }) {
  const { today } = useUiTime();
  const schema = useMemo(() => makeProfileSchema(today()), [today]);
  const form = useForm<ProfileForm>({ resolver: zodResolver(schema), defaultValues: initial, mode: "onTouched" });
  const { control, handleSubmit, trigger, getValues } = form;

  const [step, setStep] = useState(0);
  const [errorSteps, setErrorSteps] = useState<number[]>([]);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);

  const navigate = useNavigate();
  const entityId = Number(initialId ?? 0) || 0;
  const [saving, setSaving] = useState(false);
  const locations = useCommonOptions(COMMON.location).options;
  const qualifications = useCommonOptions(COMMON.qualification).options;
  const proficiencyLevels = useCommonOptions(COMMON.proficiency).options;

  /** Sends the profile to addUpdateCandidate: a new candidate has entityId 0, an existing one its own id. */
  const save = async (values: ProfileForm, status: SubmitStatusId) => {
    setSaving(true);
    try {
      const res = await addUpdateCandidate<{ statusCode?: number; message?: string; result?: unknown } | number | undefined>(await toPayload(values, status, entityId, { locations, qualifications, proficiencyLevels }));
      const body = typeof res === "object" && res !== null ? res : undefined;
      if (body?.statusCode !== undefined && body.statusCode !== 200) {
        appToast.error("The profile was not saved", { id: "profile-save-failed", description: body.message });
        return;
      }
      appToast.success(status === SubmitStatus.Submitted ? (entityId ? "Profile updated" : "Profile submitted") : "Draft saved");
      if (status === SubmitStatus.Submitted) {
        navigate(LIST_PATH);
        return;
      }
      const saved = typeof res === "number" ? res : typeof body?.result === "number" ? body.result : entityId;
      if (!entityId && saved) navigate(`/hyrio/candidates/${saved}/edit`, { replace: true });
    } catch (error) {
      appToast.error("The profile was not saved", { id: "profile-save-failed", description: error instanceof ApiError ? (error.detail ?? error.message) : "Try again." });
    } finally {
      setSaving(false);
    }
  };

  const saveDraft = async () => {
    // A draft only needs a name, an email and a mobile number, so work can be saved before the rest is known.
    if (!(await trigger(["candidateName", "candidateEmail", "candidateMobileNumber"]))) {
      setStep(0);
      appToast.warning("Enter the name, email and mobile number to save a draft", { id: "draft-needs-contact" });
      return;
    }
    await save(getValues(), SubmitStatus.Draft);
  };

  const submit = handleSubmit(
    async (values) => {
      setErrorSteps([]);
      await save(values, SubmitStatus.Submitted);
    },
    (errors) => {
      const bad = stepsWithErrors(errors);
      setErrorSteps(bad);
      if (bad.length > 0) setStep(bad[0]!);
      appToast.warning("Please complete the highlighted steps", { id: "profile-invalid", description: `${bad.length} ${bad.length === 1 ? "step needs" : "steps need"} attention.` });
    },
  );

  const downloadCv = () => {
    const file = getValues("candidateResume");
    if (!file) {
      appToast.warning("No CV available to download", { id: "no-cv" });
      return;
    }
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = file.name;
    link.click();
    URL.revokeObjectURL(url);
  };

  const last = steps.length - 1;
  const goTo = (index: number) => setStep(Math.max(0, Math.min(last, index)));

  return (
    <FormProvider {...form}>
      <AppPageHeader
        title={initialId ? "Edit Candidate" : "Add Candidate"}
        subtitle={initialId ? undefined : "Complete the 5 sections below, then submit"}
        backHref={LIST_PATH}
        backLabel="Back to candidates"
        actions={
          <>
            <AppButton startIcon={<Upload aria-hidden="true" />} onClick={() => setUploadOpen(true)}>
              Upload CV &amp; Extract
            </AppButton>
            <AppButton variant="outline" startIcon={<Eye aria-hidden="true" />} onClick={() => setPreviewOpen(true)}>
              Profile Preview
            </AppButton>
            <AppButton variant="outline" startIcon={<Download aria-hidden="true" />} onClick={downloadCv}>
              Download CV
            </AppButton>
          </>
        }
      />
      <AppStack gap="md">
        {errorSteps.length > 0 ? (
          <AppAlert tone="error" live>
            Please fill required fields in {errorSteps.map((i) => steps[i]?.label).join(", ")}
          </AppAlert>
        ) : null}
        <AppStepper
          label="Candidate profile steps"
          steps={steps.map((s, i) => (errorSteps.includes(i) ? { ...s, status: "error" as const } : s))}
          currentIndex={step}
          onStepClick={(id) => setStep(steps.findIndex((s) => s.id === id))}
          equalWidth
        />
        {step === 0 ? <ProfessionalDetailsStep control={control} /> : null}
        {step === 1 ? <EducationStep control={control} /> : null}
        {step === 2 ? <WorkExperienceStep control={control} /> : null}
        {step === 3 ? <CertificationsStep control={control} /> : null}
        {step === 4 ? <SkillsStep control={control} /> : null}
        <AppPanel>
          <AppStack direction="row" gap="sm" align="center" justify="between" wrap>
            <AppStack direction="row" gap="sm">
              {step > 0 ? (
                <AppButton variant="ghost" startIcon={<ChevronLeft aria-hidden="true" />} onClick={() => goTo(step - 1)}>
                  {steps[step - 1]?.label}
                </AppButton>
              ) : null}
            </AppStack>
            <AppStack direction="row" gap="sm" align="center" wrap>
              <AppButton variant="outline" loading={saving} onClick={() => void saveDraft()}>
                Save As Draft
              </AppButton>
              {step < last ? (
                <AppButton endIcon={<ChevronRight aria-hidden="true" />} onClick={() => goTo(step + 1)}>
                  Next: {steps[step + 1]?.label}
                </AppButton>
              ) : (
                <AppButton startIcon={<Check aria-hidden="true" />} loading={saving} onClick={() => void submit()}>
                  {initialId ? "Update" : "Submit"}
                </AppButton>
              )}
            </AppStack>
          </AppStack>
        </AppPanel>
      </AppStack>
      <ProfilePreview open={previewOpen} onOpenChange={setPreviewOpen} values={getValues()} />
      <UploadCvDialog open={uploadOpen} onOpenChange={setUploadOpen} />
    </FormProvider>
  );
}
