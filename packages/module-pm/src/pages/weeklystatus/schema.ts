import { z } from "zod";
import { areas, planOutcomes, ragOptions, type Rag } from "./weeklyStatusData";

const rag = z.enum(ragOptions as [Rag, ...Rag[]]);

export const reportSchema = z
  .object({
    projectCode: z.string().min(1, "Select a project."),
    week: z.string().min(1, "Select a week."),
    rag,
    why: z.string().trim().max(500, "Maximum 500 characters allowed."),
    summary: z.string().trim().min(1, "Enter a short summary.").max(500, "Maximum 500 characters allowed."),
    areas: z.array(z.object({ area: z.enum(areas), rag, note: z.string().trim().max(300, "Maximum 300 characters allowed.") })),
    last: z.array(z.object({ item: z.string(), status: z.enum(planOutcomes as [string, ...string[]]) })),
    tasks: z.array(z.object({ id: z.string(), label: z.string(), include: z.boolean() })),
    highlights: z.array(z.object({ value: z.string().trim().max(200, "Maximum 200 characters allowed.") })),
    next: z.array(z.object({ value: z.string().trim().max(200, "Maximum 200 characters allowed.") })),
    risks: z.array(z.object({ id: z.string(), label: z.string(), include: z.boolean() })),
    help: z.array(z.object({ what: z.string().trim().max(300, "Maximum 300 characters allowed."), from: z.string(), by: z.string().nullable() })),
    leave: z.array(z.object({ name: z.string(), away: z.boolean() })),
    teamNote: z.string().trim().max(500, "Maximum 500 characters allowed."),
  })
  .superRefine((v, ctx) => {
    if (v.rag !== "On track" && !v.why) {
      ctx.addIssue({ code: "custom", path: ["why"], message: `Explain why the project is ${v.rag.toLowerCase()}.` });
    }
    v.areas.forEach((a, i) => {
      if (a.rag !== "On track" && !a.note) ctx.addIssue({ code: "custom", path: ["areas", i, "note"], message: "Say what is wrong." });
    });
    if (!v.next.some((n) => n.value)) {
      ctx.addIssue({ code: "custom", path: ["next", 0, "value"], message: "Add at least one item for next week." });
    }
    v.help.forEach((h, i) => {
      if (!h.what) ctx.addIssue({ code: "custom", path: ["help", i, "what"], message: "Describe what you need, or remove the row." });
    });
  });

export type ReportValues = z.infer<typeof reportSchema>;
