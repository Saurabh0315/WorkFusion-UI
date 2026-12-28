import { z } from "zod";
import { AREAS, PLAN_STATUSES, RAG_STATUSES, type ReportContent } from "./model";

const flags = z.record(z.string(), z.boolean().optional());
const row = z.object({ text: z.string() });

/** What a report needs before it can be submitted. A draft is saved without these checks. */
export const weeklyReportSchema = z
  .object({
    projectId: z.string().min(1, "Select a project."),
    week: z.string().min(1, "Select a week."),
    rag: z.enum(RAG_STATUSES),
    why: z.string(),
    summary: z.string().trim().min(1, "Write a short summary."),
    areas: z.array(z.object({ area: z.enum(AREAS), rag: z.enum(RAG_STATUSES), note: z.string() })),
    lastPlan: z.array(z.object({ item: z.string(), status: z.enum(PLAN_STATUSES) })),
    tasks: flags,
    highlights: z.array(row),
    nextPlan: z.array(row),
    risks: flags,
    help: z.array(z.object({ request: z.string(), from: z.string().nullable(), by: z.string().nullable() })),
    onLeave: z.array(z.string()),
    teamNote: z.string(),
  })
  .superRefine((v, ctx) => {
    const issue = (path: (string | number)[], message: string) => ctx.addIssue({ code: "custom", path, message });
    if (v.rag !== "On track" && !v.why.trim()) issue(["why"], `Say why it is ${v.rag.toLowerCase()}.`);
    v.areas.forEach((a, i) => {
      if (a.rag !== "On track" && !a.note.trim()) issue(["areas", i, "note"], `Say what is wrong with ${a.area.toLowerCase()}.`);
    });
    if (!v.nextPlan.some((x) => x.text.trim())) issue(["nextPlan", 0, "text"], "Add at least one item for next week.");
    if (!v.highlights.some((x) => x.text.trim()) && !Object.values(v.tasks).some(Boolean)) issue(["highlights", 0, "text"], "Tick a completed task or add a highlight.");
  });

export type WeeklyReportForm = z.infer<typeof weeklyReportSchema>;

const toFlags = (ids: string[]) => Object.fromEntries(ids.map((id) => [id, true]));
const fromFlags = (values: Record<string, boolean | undefined>) => Object.keys(values).filter((id) => values[id]);
const toRows = (items: string[]) => (items.length ? items : [""]).map((text) => ({ text }));
const fromRows = (rows: { text: string }[]) => rows.map((r) => r.text.trim()).filter(Boolean);

export const toForm = (c: ReportContent): WeeklyReportForm => ({
  projectId: c.projectId,
  week: c.week,
  rag: c.rag,
  why: c.why,
  summary: c.summary,
  areas: c.areas,
  lastPlan: c.lastPlan,
  tasks: toFlags(c.taskIds),
  highlights: toRows(c.highlights),
  nextPlan: toRows(c.nextPlan),
  risks: toFlags(c.riskIds),
  help: c.help.map((h) => ({ request: h.request, from: h.from || null, by: h.by || null })),
  onLeave: c.onLeave,
  teamNote: c.teamNote,
});

/** The report as it is saved and previewed: empty rows dropped, and no reason when it is on track. */
export const toContent = (f: WeeklyReportForm): ReportContent => ({
  projectId: f.projectId,
  week: f.week,
  rag: f.rag,
  why: f.rag === "On track" ? "" : f.why.trim(),
  summary: f.summary.trim(),
  areas: f.areas,
  lastPlan: f.lastPlan,
  taskIds: fromFlags(f.tasks),
  highlights: fromRows(f.highlights),
  nextPlan: fromRows(f.nextPlan),
  riskIds: fromFlags(f.risks),
  help: f.help.filter((h) => h.request.trim()).map((h) => ({ request: h.request.trim(), from: h.from ?? "", by: h.by ?? "" })),
  onLeave: f.onLeave,
  teamNote: f.teamNote.trim(),
});
