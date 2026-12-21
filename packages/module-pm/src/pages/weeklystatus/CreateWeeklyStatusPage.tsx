import { zodResolver } from "@hookform/resolvers/zod";
import { AppAlert, AppButton, AppGrid, AppGridItem, AppPageContainer, AppPageHeader, AppPanel, AppStack, AppText } from "@techraq/ui-react";
import { appToast, fieldColumns, FormCheckbox, FormDateField, FormSelect, FormTextField } from "@techraq-platform/platform";
import { Check, Plus, Trash2 } from "lucide-react";
import { useEffect, useRef } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { useNavigate, useSearchParams } from "react-router";
import { FormPills, FormTextArea, outcomePills, ragPills } from "./FormExtras";
import { reportSchema, type ReportValues } from "./schema";
import { areas, currentWeek, dueOf, findProject, helpFromOptions, ME, projectInfo, projectOptions, weekLabel, weekOptions, type ProjectInfo } from "./weeklyStatusData";

const LIST_PATH = "/pm/weekly-status";
const FORM_ID = "weekly-report-form";
const myProjects = projectInfo.filter((p) => p.pm === ME || p.lead === ME);
const projectChoices = projectOptions.filter((o) => myProjects.some((p) => p.code === o.value));

/** The project-specific parts of a blank report. */
function projectParts(p: ProjectInfo) {
  return {
    tasks: p.doneTasks.map((t) => ({ id: t.id, label: `${t.title} · ${t.id} · ${t.pts} pts · ${t.sprint}`, include: true })),
    risks: p.risks.map((r) => ({ id: r.id, label: `${r.title} · ${r.id} · ${r.kind} · ${r.severity} · owner ${r.owner}`, include: true })),
    leave: p.members.map((name) => ({ name, away: false })),
    next: p.nextPlan.length ? p.nextPlan.map((value) => ({ value })) : [{ value: "" }],
  };
}

function blankReport(projectCode: string, week: string): ReportValues {
  const p = findProject(projectCode);
  return {
    projectCode,
    week,
    rag: "On track",
    why: "",
    summary: "",
    areas: areas.map((area) => ({ area, rag: "On track", note: "" })),
    last: p.nextPlan.slice(0, 3).map((item) => ({ item, status: "Done" })),
    highlights: [{ value: "" }],
    help: [],
    teamNote: "",
    ...projectParts(p),
  };
}

/** Create weekly status: the user's own report for a project and week, in eight short sections. */
export function CreateWeeklyStatusPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const initialProject = myProjects.find((p) => p.code === params.get("project"))?.code ?? myProjects[0]?.code ?? projectInfo[0].code;
  const initialWeek = weekOptions.find((w) => w.value === params.get("week"))?.value ?? currentWeek;

  const {
    control,
    handleSubmit,
    getValues,
    setValue,
    formState: { isSubmitting },
  } = useForm<ReportValues>({ resolver: zodResolver(reportSchema), mode: "onTouched", defaultValues: blankReport(initialProject, initialWeek) });

  const highlights = useFieldArray({ control, name: "highlights" });
  const next = useFieldArray({ control, name: "next" });
  const help = useFieldArray({ control, name: "help" });

  const [projectCode, week, rag, areaValues, last] = useWatch({ control, name: ["projectCode", "week", "rag", "areas", "last"] });
  const project = findProject(projectCode);

  // Changing the project swaps the parts that belong to it (completed tasks, risks, team, next-week plan).
  const previous = useRef(projectCode);
  useEffect(() => {
    if (previous.current === projectCode) return;
    previous.current = projectCode;
    const parts = projectParts(findProject(projectCode));
    setValue("tasks", parts.tasks);
    setValue("risks", parts.risks);
    setValue("leave", parts.leave);
    next.replace(parts.next);
    setValue("last", findProject(projectCode).nextPlan.slice(0, 3).map((item) => ({ item, status: "Done" })));
  }, [projectCode, setValue, next]);

  const goBack = () => void navigate(LIST_PATH);
  const saveDraft = () => {
    appToast.success("Draft saved", { description: `${project.name} · ${weekLabel(getValues("week"))}. You can finish it later.` });
    goBack();
  };
  const submit = handleSubmit(() => {
    appToast.success("Report submitted", { description: `${project.name} · ${weekLabel(week)}. Sent to review.` });
    goBack();
  });

  return (
    <AppPageContainer width="wide">
      <AppPageHeader
        title="Create weekly status"
        subtitle={`Your report as ${project.pm === ME ? "Project Manager" : "Team Lead"} for ${project.name} · ${weekLabel(week)} · due ${dueOf(week)}`}
        backHref={LIST_PATH}
        backLabel="Back to weekly status"
      />
      <form id={FORM_ID} onSubmit={submit} noValidate>
        <AppGrid columns={{ base: 1, xl: 3 }}>
          <AppGridItem span={{ base: 1, xl: 2 }}>
            <AppStack gap="lg">
              {/* 1 */}
              <AppPanel title="1 · Project, week and overall status" subtitle="Pick the project and week. Your own report opens; team leads’ reports stay separate.">
                <AppGrid columns={12}>
                  <AppGridItem span={fieldColumns.half}>
                    <FormSelect control={control} name="projectCode" label="Project" options={projectChoices} required />
                  </AppGridItem>
                  <AppGridItem span={fieldColumns.half}>
                    <FormSelect control={control} name="week" label="Week" options={weekOptions} required />
                  </AppGridItem>
                  <AppGridItem span={fieldColumns.full}>
                    <FormPills control={control} name="rag" label="Overall status" options={ragPills} required />
                  </AppGridItem>
                  {rag !== "On track" ? (
                    <AppGridItem span={fieldColumns.full}>
                      <FormTextArea control={control} name="why" label={`Why is it ${rag.toLowerCase()}?`} placeholder="What is the problem and what are you doing about it?" rows={3} maxLength={500} required />
                    </AppGridItem>
                  ) : null}
                  <AppGridItem span={fieldColumns.full}>
                    <FormTextArea control={control} name="summary" label="Summary" placeholder="Two or three lines a director can read in 10 seconds" rows={3} maxLength={500} required />
                  </AppGridItem>
                </AppGrid>
              </AppPanel>

              {/* 2 */}
              <AppPanel title="2 · Status by area" subtitle="Rate each area. A comment is needed for anything not on track.">
                <AppStack gap="md">
                  {areas.map((area, i) => (
                    <AppGrid key={area} columns={12}>
                      <AppGridItem span={{ base: 12, md: 2 }}>
                        <AppText variant="strong">{area}</AppText>
                      </AppGridItem>
                      <AppGridItem span={{ base: 12, md: 5 }}>
                        <FormPills control={control} name={`areas.${i}.rag`} label={`${area} status`} hideLabel options={ragPills} />
                      </AppGridItem>
                      <AppGridItem span={{ base: 12, md: 5 }}>
                        <FormTextField control={control} name={`areas.${i}.note`} inputType="text" label={`${area} comment`} hideLabel placeholder={areaValues?.[i]?.rag === "On track" ? "Optional comment" : "What is wrong? (required)"} />
                      </AppGridItem>
                    </AppGrid>
                  ))}
                </AppStack>
              </AppPanel>

              {/* 3 */}
              <AppPanel title="3 · Last week’s plan" subtitle={last.length ? "What was planned last week. Mark how each item went." : "No report last week, so there is nothing to follow up."}>
                <AppStack gap="md">
                  {last.map((l, i) => (
                    <AppGrid key={l.item} columns={12}>
                      <AppGridItem span={{ base: 12, md: 6 }}>
                        <AppText>{l.item}</AppText>
                      </AppGridItem>
                      <AppGridItem span={{ base: 12, md: 6 }}>
                        <FormPills control={control} name={`last.${i}.status`} label={`Outcome of ${l.item}`} hideLabel options={outcomePills} />
                      </AppGridItem>
                    </AppGrid>
                  ))}
                </AppStack>
              </AppPanel>

              {/* 4 */}
              <AppPanel title="4 · Delivered this week" subtitle="Completed tasks come from the project. Tick what to include, then add highlights.">
                <AppStack gap="md">
                  {project.doneTasks.length ? project.doneTasks.map((t, i) => <FormCheckbox key={t.id} control={control} name={`tasks.${i}.include`} label={t.title} description={`${t.id} · ${t.pts} pts · ${t.sprint}`} />) : <AppText variant="muted">No completed tasks yet.</AppText>}
                  <AppText variant="strong">Highlights</AppText>
                  {highlights.fields.map((f, i) => (
                    <AppStack key={f.id} direction="row" gap="sm" align="end">
                      <AppGridItem span={12}>
                        <FormTextField control={control} name={`highlights.${i}.value`} inputType="text" label={`Highlight ${i + 1}`} hideLabel placeholder="e.g. Client demo accepted" />
                      </AppGridItem>
                      {highlights.fields.length > 1 ? (
                        <AppButton iconOnly variant="ghost" ariaLabel={`Remove highlight ${i + 1}`} onClick={() => highlights.remove(i)}>
                          <Trash2 aria-hidden />
                        </AppButton>
                      ) : null}
                    </AppStack>
                  ))}
                  <AppStack direction="row">
                    <AppButton variant="outline" size="sm" startIcon={<Plus aria-hidden />} onClick={() => highlights.append({ value: "" })}>
                      Add a row
                    </AppButton>
                  </AppStack>
                </AppStack>
              </AppPanel>

              {/* 5 */}
              <AppPanel title="5 · Plan for next week" subtitle="One item per row.">
                <AppStack gap="md">
                  {next.fields.map((f, i) => (
                    <AppStack key={f.id} direction="row" gap="sm" align="end">
                      <AppGridItem span={12}>
                        <FormTextField control={control} name={`next.${i}.value`} inputType="text" label={`Next week item ${i + 1}`} hideLabel placeholder="e.g. Start Sprint 4 · finish SSO hardening" />
                      </AppGridItem>
                      {next.fields.length > 1 ? (
                        <AppButton iconOnly variant="ghost" ariaLabel={`Remove item ${i + 1}`} onClick={() => next.remove(i)}>
                          <Trash2 aria-hidden />
                        </AppButton>
                      ) : null}
                    </AppStack>
                  ))}
                  <AppStack direction="row">
                    <AppButton variant="outline" size="sm" startIcon={<Plus aria-hidden />} onClick={() => next.append({ value: "" })}>
                      Add a row
                    </AppButton>
                  </AppStack>
                </AppStack>
              </AppPanel>

              {/* 6 */}
              <AppPanel title="6 · Risks & issues" subtitle="Open items from the project’s risks list. Tick to include.">
                <AppStack gap="md">
                  {project.risks.length ? project.risks.map((r, i) => <FormCheckbox key={r.id} control={control} name={`risks.${i}.include`} label={r.title} description={`${r.id} · ${r.kind} · ${r.severity} · owner ${r.owner}`} />) : <AppText variant="muted">No open risks or issues.</AppText>}
                </AppStack>
              </AppPanel>

              {/* 7 */}
              <AppPanel title="7 · Help needed" subtitle="Decisions or support you need. Say from whom and by when.">
                <AppStack gap="md">
                  {help.fields.map((f, i) => (
                    <AppGrid key={f.id} columns={12}>
                      <AppGridItem span={{ base: 12, md: 5 }}>
                        <FormTextField control={control} name={`help.${i}.what`} inputType="text" label={`Request ${i + 1}`} hideLabel placeholder="What do you need?" />
                      </AppGridItem>
                      <AppGridItem span={{ base: 12, md: 3 }}>
                        <FormSelect control={control} name={`help.${i}.from`} label="From whom?" hideLabel placeholder="From whom?" clearable options={helpFromOptions} />
                      </AppGridItem>
                      <AppGridItem span={{ base: 9, md: 3 }}>
                        <FormDateField control={control} name={`help.${i}.by`} label="Needed by" hideLabel />
                      </AppGridItem>
                      <AppGridItem span={{ base: 3, md: 1 }}>
                        <AppButton iconOnly variant="ghost" ariaLabel={`Remove request ${i + 1}`} onClick={() => help.remove(i)}>
                          <Trash2 aria-hidden />
                        </AppButton>
                      </AppGridItem>
                    </AppGrid>
                  ))}
                  <AppStack direction="row">
                    <AppButton variant="outline" size="sm" startIcon={<Plus aria-hidden />} onClick={() => help.append({ what: "", from: "", by: null })}>
                      Add a request
                    </AppButton>
                  </AppStack>
                </AppStack>
              </AppPanel>

              {/* 8 */}
              <AppPanel title="8 · Team" subtitle="Who is away next week, and any changes the reviewer should know about.">
                <AppStack gap="md">
                  <AppText variant="strong">On leave next week</AppText>
                  <AppStack direction="row" gap="lg" wrap>
                    {project.members.map((name, i) => (
                      <FormCheckbox key={name} control={control} name={`leave.${i}.away`} label={name} />
                    ))}
                  </AppStack>
                  <FormTextArea control={control} name="teamNote" label="Team notes" placeholder="e.g. New QA engineer joins on Monday" rows={3} maxLength={500} />
                </AppStack>
              </AppPanel>

              <AppStack direction="row" gap="md" justify="end">
                <AppButton variant="outline" href={LIST_PATH}>
                  Cancel
                </AppButton>
                <AppButton variant="outline" onClick={saveDraft}>
                  Save draft
                </AppButton>
                <AppButton type="submit" startIcon={<Check aria-hidden />} loading={isSubmitting}>
                  Submit report
                </AppButton>
              </AppStack>
            </AppStack>
          </AppGridItem>

          <div className="xl:sticky xl:top-20 xl:self-start">
            <AppPanel title={project.name} subtitle="Live numbers attached to your report">
              <AppStack gap="md">
                <AppStack direction="row" justify="between">
                  <AppText variant="muted">Tasks done</AppText>
                  <AppText variant="strong">{project.numbers.tasksDone}</AppText>
                </AppStack>
                <AppStack direction="row" justify="between">
                  <AppText variant="muted">Sprint</AppText>
                  <AppText variant="strong">{project.numbers.sprint}</AppText>
                </AppStack>
                <AppStack direction="row" justify="between">
                  <AppText variant="muted">Open risks & issues</AppText>
                  <AppText variant="strong">{project.numbers.openRisks}</AppText>
                </AppStack>
                <AppStack direction="row" justify="between">
                  <AppText variant="muted">Next milestone</AppText>
                  <AppText variant="strong">{project.numbers.milestone}</AppText>
                </AppStack>
                <AppStack direction="row" justify="between">
                  <AppText variant="muted">Due</AppText>
                  <AppText variant="strong">{dueOf(week)}</AppText>
                </AppStack>
                <AppAlert tone="info">Goes to {project.pm === ME ? "the delivery head" : project.pm} for review. Team leads’ reports stay separate.</AppAlert>
              </AppStack>
            </AppPanel>
          </div>
        </AppGrid>
      </form>
    </AppPageContainer>
  );
}
