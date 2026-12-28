import { zodResolver } from "@hookform/resolvers/zod";
import { AppActionsBar, AppBadge, AppButton, AppDialog, AppEmptyState, AppErrorState, AppGrid, AppGridItem, AppLoadingState, AppNote, AppPageContainer, AppPageHeader, AppPanel, AppSegmentedChoice, AppSelect, AppStack, AppText, AppToggleButton, type ChoiceOption } from "@techraq/ui-react";
import { appToast, fieldColumns, FormCheckbox, FormDateField, FormSelect, FormTextField, RequirePermission } from "@techraq-platform/platform";
import { Check, CirclePlus, Eye, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Controller, useFieldArray, useForm, useWatch, type Control, type FieldErrors, type Path } from "react-hook-form";
import { useNavigate, useParams, useSearchParams } from "react-router";
import { CURRENT_USER, PEOPLE_NAMES } from "../projects/model";
import { options, severityTone, sprintName } from "../projects/workspace/parts";
import { addDays } from "../projects/workspace/seed";
import { RISK_KINDS, RISK_STATUSES, SEVERITIES, type RiskKind, type RiskStatus, type Severity } from "../projects/workspace/types";
import { AREAS, dueDate, editorPath, LIST_PATH, reportPath, type ReportProject, type WeeklyReport } from "./model";
import { ItemRow, ProjectNumbers, ReportBody, useReportDates } from "./parts";
import { toContent, toForm, weeklyReportSchema, type WeeklyReportForm } from "./schema";
import { canReport, isMine, myReport, newReport, previousPlan, roleIn, useWeeklyReports } from "./staticReports";

type FormControl = Control<WeeklyReportForm>;

const HELP_FROM = options([...PEOPLE_NAMES, "Client", "Account lead", "Finance", "Delivery head"]);
const ragOptions: ChoiceOption[] = [
  { value: "On track", label: "On track", tone: "positive" },
  { value: "At risk", label: "At risk", tone: "warning" },
  { value: "Off track", label: "Off track", tone: "negative" },
];
const planOptions: ChoiceOption[] = [
  { value: "Done", label: "Done", tone: "positive" },
  { value: "Carried over", label: "Carried over", tone: "warning" },
  { value: "Dropped", label: "Dropped", tone: "negative" },
];

/** A row of pills bound to the form. */
function FormSegments({ control, name, label, choices, hideLabel, required, size }: { control: FormControl; name: Path<WeeklyReportForm>; label: string; choices: ChoiceOption[]; hideLabel?: boolean; required?: boolean; size?: "sm" }) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => <AppSegmentedChoice id={field.name} name={field.name} label={label} hideLabel={hideLabel} required={required} size={size} options={choices} value={field.value as string} onValueChange={field.onChange} onBlur={field.onBlur} />}
    />
  );
}

/** One text box per row, with add and remove. */
function RowsEditor({ control, name, label, placeholder }: { control: FormControl; name: "highlights" | "nextPlan"; label: string; placeholder: string }) {
  const { fields, append, remove } = useFieldArray({ control, name });
  return (
    <AppStack gap="sm">
      {fields.map((f, i) => (
        <div key={f.id} className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <FormTextField control={control} name={`${name}.${i}.text`} inputType="text" label={`${label} ${i + 1}`} hideLabel placeholder={placeholder} />
          </div>
          {fields.length > 1 ? (
            <AppButton iconOnly variant="ghost" ariaLabel={`Remove ${label.toLowerCase()} ${i + 1}`} onClick={() => remove(i)}>
              <Trash2 aria-hidden="true" />
            </AppButton>
          ) : null}
        </div>
      ))}
      <div>
        <AppButton size="sm" variant="ghost" startIcon={<CirclePlus aria-hidden="true" />} onClick={() => append({ text: "" })}>
          Add a row
        </AppButton>
      </div>
    </AppStack>
  );
}

function HelpEditor({ control }: { control: FormControl }) {
  const { fields, append, remove } = useFieldArray({ control, name: "help" });
  return (
    <AppStack gap="sm">
      {fields.map((f, i) => (
        <div key={f.id} className="grid grid-cols-[1fr_auto] items-start gap-2 border-b border-border pb-3 md:grid-cols-[minmax(0,1fr)_12rem_11rem_auto] md:border-b-0 md:pb-0">
          <FormTextField control={control} name={`help.${i}.request`} inputType="text" label={`Request ${i + 1}`} hideLabel placeholder="What do you need?" />
          <div className="md:order-last">
            <AppButton iconOnly variant="ghost" ariaLabel={`Remove request ${i + 1}`} onClick={() => remove(i)}>
              <Trash2 aria-hidden="true" />
            </AppButton>
          </div>
          <div className="col-span-2 md:col-span-1">
            <FormSelect control={control} name={`help.${i}.from`} label={`Request ${i + 1}: from whom`} hideLabel placeholder="From whom?" options={HELP_FROM} />
          </div>
          <div className="col-span-2 md:col-span-1">
            <FormDateField control={control} name={`help.${i}.by`} label={`Request ${i + 1}: needed by`} hideLabel />
          </div>
        </div>
      ))}
      <div>
        <AppButton size="sm" variant="ghost" startIcon={<CirclePlus aria-hidden="true" />} onClick={() => append({ request: "", from: null, by: null })}>
          Add a request
        </AppButton>
      </div>
    </AppStack>
  );
}

interface NewRisk {
  kind: RiskKind;
  title: string;
  severity: Severity;
}

function RaiseRisk({ onRaise }: { onRaise: (risk: NewRisk) => void }) {
  const { control, getValues, setValue, setFocus } = useForm<{ raiseKind: RiskKind; raiseTitle: string; raiseSeverity: Severity }>({ defaultValues: { raiseKind: "Risk", raiseTitle: "", raiseSeverity: "Medium" } });
  const raise = () => {
    const v = getValues();
    const title = v.raiseTitle.trim();
    if (!title) {
      appToast.warning("Type the risk or issue first", { id: "weekly-risk-empty" });
      setFocus("raiseTitle");
      return;
    }
    onRaise({ kind: v.raiseKind, title, severity: v.raiseSeverity });
    setValue("raiseTitle", "");
  };
  return (
    <div className="grid items-start gap-2 md:grid-cols-[8rem_minmax(0,1fr)_9rem_auto]">
      <FormSelect control={control} name="raiseKind" label="New item type" hideLabel clearable={false} options={options(RISK_KINDS)} />
      <FormTextField control={control} name="raiseTitle" inputType="text" label="New risk or issue" hideLabel placeholder="Raise a new risk or issue" />
      <FormSelect control={control} name="raiseSeverity" label="New item severity" hideLabel clearable={false} options={options(SEVERITIES)} />
      <AppButton variant="outline" startIcon={<CirclePlus aria-hidden="true" />} onClick={raise}>
        Raise
      </AppButton>
    </div>
  );
}

/** The parts still missing, in the words of the toast. */
function missingParts(errors: FieldErrors<WeeklyReportForm>) {
  return [
    errors.summary && "summary",
    errors.why && "reason for status",
    ...AREAS.map((area, i) => errors.areas?.[i]?.note && `comment for ${area}`),
    errors.highlights && "what was delivered",
    errors.nextPlan && "plan for next week",
  ]
    .filter(Boolean)
    .join(", ");
}

interface EditorProps {
  rp: ReportProject;
  /** Every project the user reports on. */
  mine: ReportProject[];
  reports: WeeklyReport[];
  week: string;
  api: ReturnType<typeof useWeeklyReports>;
}

function Editor({ rp, mine, reports, week, api }: EditorProps) {
  const navigate = useNavigate();
  const dates = useReportDates();
  const { project, ws } = rp;
  const existing = myReport(reports, project.id, week);
  const submitted = existing?.status === "Submitted";
  const role = roleIn(rp);
  const planFrom = previousPlan(reports, project.id, week)?.author;
  const [previewing, setPreviewing] = useState(false);

  const { control, handleSubmit, getValues, setValue } = useForm<WeeklyReportForm>({ resolver: zodResolver(weeklyReportSchema), defaultValues: toForm(existing ?? newReport(rp, reports, week)) });
  const [projectId, selectedWeek, rag, areas, lastPlan, risksTicked] = useWatch({ control, name: ["projectId", "week", "rag", "areas", "lastPlan", "risks"] });

  // Choosing another project or week opens the user's report for it.
  useEffect(() => {
    if (projectId === project.id && selectedWeek === week) return;
    const name = mine.find((m) => m.project.id === projectId)?.project.name ?? projectId;
    appToast.info(myReport(reports, projectId, selectedWeek) ? "Opened your existing report" : "New report", { id: "weekly-switch", description: `${name} · ${dates.week(selectedWeek)}` });
    void navigate(editorPath(projectId, selectedWeek), { replace: true });
    // Runs only for a new choice.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId, selectedWeek]);

  const save = (values: WeeklyReportForm, status: WeeklyReport["status"]) => {
    const id = api.save(toContent(values), role, status);
    appToast.success(status === "Submitted" ? (submitted ? "Weekly report updated" : "Weekly report submitted") : "Draft saved", { description: `${project.name} · ${dates.week(week)}` });
    void navigate(reportPath(id));
  };
  const submit = () => {
    setPreviewing(false);
    void handleSubmit(
      (values) => save(values, "Submitted"),
      (errors) => appToast.warning("Some required parts are missing", { id: "weekly-invalid", description: missingParts(errors) }),
    )();
  };

  const weeks = [...new Set([week, addDays(api.thisWeek, -7), api.thisWeek])].sort();
  const doneTasks = ws.tasks.filter((t) => t.status === "Done");
  const risks = ws.risks.filter((r) => r.status !== "Closed" || risksTicked[r.id]);
  const submitLabel = submitted ? "Update report" : "Submit report";
  const due = `${dates.day(dueDate(week))}, 6:00 pm`;

  return (
    <AppStack gap="md">
      <AppPageHeader
        title={!existing ? "Create weekly report" : submitted ? "Update your weekly report" : "Continue your weekly report"}
        subtitle={`Your report as ${role} for ${project.name} · ${dates.week(week)} · due ${due}`}
        backHref={LIST_PATH}
        backLabel="Back to weekly reports"
      />
      <AppGrid columns={12}>
        <AppGridItem span={{ base: 12, xl: 9 }}>
          <AppStack gap="md">
            <AppPanel title="1 · Project, week and overall status" subtitle="Pick the project and week. Your own report opens — team leads’ reports stay separate." headingLevel={2}>
              <AppGrid columns={12}>
                <AppGridItem span={fieldColumns.half}>
                  <FormSelect control={control} name="projectId" label="Project" required clearable={false} options={mine.map((m) => ({ value: m.project.id, label: m.project.name }))} />
                </AppGridItem>
                <AppGridItem span={fieldColumns.half}>
                  <FormSelect control={control} name="week" label="Week" required clearable={false} options={weeks.map((w) => ({ value: w, label: dates.week(w) }))} />
                </AppGridItem>
                <AppGridItem span={fieldColumns.full}>
                  <FormSegments control={control} name="rag" label="Overall status" required choices={ragOptions} />
                </AppGridItem>
                {rag !== "On track" ? (
                  <AppGridItem span={fieldColumns.full}>
                    <FormTextField control={control} name="why" inputType="multiline" minRows={3} label={`Why is it ${rag.toLowerCase()}?`} required placeholder="What is the problem and what are you doing about it?" />
                  </AppGridItem>
                ) : null}
                <AppGridItem span={fieldColumns.full}>
                  <FormTextField control={control} name="summary" inputType="multiline" minRows={3} label="Summary" required placeholder="Two or three lines a director can read in 10 seconds" />
                </AppGridItem>
              </AppGrid>
            </AppPanel>

            <AppPanel title="2 · Status by area" subtitle="Rate each area. A comment is needed for anything not on track." headingLevel={2}>
              {areas.map((a, i) => (
                <div key={a.area} className="grid items-center gap-3 border-b border-border py-3 last:border-b-0 lg:grid-cols-[6rem_auto_minmax(0,1fr)]">
                  <AppText variant="strong">{a.area}</AppText>
                  <FormSegments control={control} name={`areas.${i}.rag`} label={`${a.area} status`} hideLabel size="sm" choices={ragOptions} />
                  <FormTextField control={control} name={`areas.${i}.note`} inputType="text" label={`${a.area} comment`} hideLabel placeholder={a.rag === "On track" ? "Optional comment" : "What is wrong? (required)"} />
                </div>
              ))}
            </AppPanel>

            <AppPanel
              title="3 · Last week’s plan"
              subtitle={lastPlan.length ? `What was planned last week${planFrom && planFrom !== CURRENT_USER ? ` (from ${planFrom}’s report)` : ""} — mark how each item went.` : undefined}
              headingLevel={2}
            >
              {lastPlan.length ? (
                lastPlan.map((x, i) => (
                  <ItemRow key={i} end={<FormSegments control={control} name={`lastPlan.${i}.status`} label={`${x.item}: how it went`} hideLabel size="sm" choices={planOptions} />}>
                    <AppText>{x.item}</AppText>
                  </ItemRow>
                ))
              ) : (
                <AppText variant="muted">No report last week, so there is nothing to follow up.</AppText>
              )}
            </AppPanel>

            <AppPanel title="4 · Delivered this week" subtitle="Completed tasks are listed from the project — tick what to include, then add highlights." headingLevel={2}>
              <AppStack gap="md">
                {doneTasks.length ? (
                  <div>
                    {doneTasks.map((t) => (
                      <ItemRow key={t.id}>
                        <FormCheckbox control={control} name={`tasks.${t.id}`} label={t.title} description={`${t.id} · ${t.type} · ${t.points} pts · ${sprintName(ws, t.sprintId)}`} />
                      </ItemRow>
                    ))}
                  </div>
                ) : (
                  <AppText variant="muted">No completed tasks yet.</AppText>
                )}
                <AppText variant="strong">Highlights</AppText>
                <RowsEditor control={control} name="highlights" label="Highlight" placeholder="e.g. Client demo accepted" />
              </AppStack>
            </AppPanel>

            <AppPanel title="5 · Plan for next week" subtitle="One item per row." headingLevel={2}>
              <RowsEditor control={control} name="nextPlan" label="Plan item" placeholder="e.g. Start Sprint 4 · finish SSO hardening" />
            </AppPanel>

            <AppPanel title="6 · Risks & issues" subtitle="Open items from the project’s Risks & issues list. Tick to include; you can update the status here." headingLevel={2}>
              <AppStack gap="md">
                {risks.length ? (
                  <div>
                    {risks.map((r) => (
                      <ItemRow
                        key={r.id}
                        end={
                          <AppStack direction="row" gap="sm" align="center">
                            <AppBadge tone={severityTone[r.severity]}>{r.severity}</AppBadge>
                            <div className="w-36">
                              <AppSelect
                                id={`risk-status-${r.id}`}
                                label={`${r.id} status`}
                                hideLabel
                                size="sm"
                                options={options(RISK_STATUSES)}
                                value={r.status}
                                onValueChange={(status) => {
                                  if (!status) return;
                                  api.setRiskStatus(project.id, r.id, status as RiskStatus);
                                  appToast.success(`${r.id} · ${status}`, { description: "Risk register updated" });
                                }}
                              />
                            </div>
                          </AppStack>
                        }
                      >
                        <FormCheckbox control={control} name={`risks.${r.id}`} label={r.title} description={`${r.id} · ${r.kind} · owner ${r.owner}`} />
                      </ItemRow>
                    ))}
                  </div>
                ) : (
                  <AppText variant="muted">No open risks or issues.</AppText>
                )}
                <RaiseRisk
                  onRaise={(risk) => {
                    const id = api.raiseRisk(project.id, risk);
                    setValue(`risks.${id}`, true, { shouldDirty: true });
                    appToast.success(`${id} raised`, { description: "Added to the project’s Risks & issues and to your report" });
                  }}
                />
              </AppStack>
            </AppPanel>

            <AppPanel title="7 · Help needed" subtitle="Decisions or support you need — say from whom and by when." headingLevel={2}>
              <HelpEditor control={control} />
            </AppPanel>

            <AppPanel title="8 · Team" subtitle="Who is away next week, and any changes the reviewer should know about." headingLevel={2}>
              <AppStack gap="md">
                <AppText variant="strong">On leave next week</AppText>
                <Controller
                  control={control}
                  name="onLeave"
                  render={({ field }) => (
                    <div role="group" aria-label="On leave next week" className="flex flex-wrap gap-2">
                      {ws.members.map((m) => {
                        const away = field.value.includes(m.name);
                        return (
                          <AppToggleButton key={m.name} size="sm" pressed={away} startIcon={away ? <Check aria-hidden="true" /> : undefined} onPressedChange={(on) => field.onChange(on ? [...field.value, m.name] : field.value.filter((n) => n !== m.name))}>
                            {m.name}
                          </AppToggleButton>
                        );
                      })}
                    </div>
                  )}
                />
                <FormTextField control={control} name="teamNote" inputType="multiline" minRows={3} label="Team notes" placeholder="e.g. New QA engineer joins on Monday" />
              </AppStack>
            </AppPanel>

            <AppActionsBar align="between">
              <AppButton variant="outline" href={LIST_PATH}>
                Cancel
              </AppButton>
              <AppStack direction="row" gap="sm" wrap>
                {/* A submitted report stays submitted, so it can only be updated. */}
                {submitted ? null : (
                  <AppButton variant="outline" onClick={() => save(getValues(), "Draft")}>
                    Save draft
                  </AppButton>
                )}
                <AppButton variant="outline" startIcon={<Eye aria-hidden="true" />} onClick={() => setPreviewing(true)}>
                  Preview
                </AppButton>
                <AppButton startIcon={<Check aria-hidden="true" />} onClick={submit}>
                  {submitLabel}
                </AppButton>
              </AppStack>
            </AppActionsBar>
          </AppStack>
        </AppGridItem>

        <AppGridItem span={{ base: 12, xl: 3 }}>
          <div className="xl:sticky xl:top-[calc(var(--tr-top-bar-height)+1rem)]">
            <AppPanel title={project.name} subtitle="Live numbers attached to your report" headingLevel={2}>
              <AppStack gap="md">
                <ProjectNumbers ws={ws} due={due} />
                <AppNote>Goes to {project.manager === CURRENT_USER ? "the delivery head" : project.manager} for review. Team leads’ reports stay separate.</AppNote>
              </AppStack>
            </AppPanel>
          </div>
        </AppGridItem>
      </AppGrid>

      <AppDialog
        open={previewing}
        onOpenChange={setPreviewing}
        size="xl"
        title="Preview"
        description={`${project.name} · ${dates.week(week)} · this is what your reviewer sees`}
        footer={
          <>
            <AppButton variant="outline" onClick={() => setPreviewing(false)}>
              Back to editing
            </AppButton>
            <AppButton startIcon={<Check aria-hidden="true" />} onClick={submit}>
              {submitLabel}
            </AppButton>
          </>
        }
      >
        {previewing ? <ReportBody report={toContent(getValues())} ws={ws} headingLevel={3} /> : null}
      </AppDialog>
    </AppStack>
  );
}

/** Routes /pm/weeklystatus/new?project=&week= and /pm/weeklystatus/:id/edit: always the signed-in user's own report. */
export function CreateWeeklyReportPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const api = useWeeklyReports();
  const { data, isPending, error, refetch } = api.query;

  const report = id ? data?.reports.find((r) => r.id === id && isMine(r)) : undefined;
  const mine = data?.projects.filter(canReport) ?? [];
  const askedProject = id ? report?.projectId : params.get("project");
  const rp = askedProject ? mine.find((m) => m.project.id === askedProject) : id ? undefined : mine[0];
  const askedWeek = params.get("week");
  // A week must be a Monday that has started; anything else opens the current week.
  const week = report?.week ?? (askedWeek && /^\d{4}-\d{2}-\d{2}$/.test(askedWeek) && new Date(`${askedWeek}T00:00:00Z`).getUTCDay() === 1 && askedWeek <= api.thisWeek ? askedWeek : api.thisWeek);

  return (
    <AppPageContainer width="wide">
      <RequirePermission permission="pm.projects.write">
        {isPending ? <AppLoadingState label="Loading weekly report" /> : null}
        {error ? <AppErrorState error={error} onRetry={() => void refetch()} backHref={LIST_PATH} backLabel="Back to weekly reports" /> : null}
        {data && rp ? <Editor key={`${rp.project.id}|${week}`} rp={rp} mine={mine} reports={data.reports} week={week} api={api} /> : null}
        {data && !rp ? (
          <AppEmptyState title="You can’t write this report" description="Only the project manager or a team lead of an active project writes its weekly report." action={<AppButton href={LIST_PATH}>Back to weekly reports</AppButton>} />
        ) : null}
      </RequirePermission>
    </AppPageContainer>
  );
}
