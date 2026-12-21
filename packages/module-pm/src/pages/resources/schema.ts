import { z } from "zod";

export const assignSchema = z.object({
  personId: z.string().min(1, "Select a person."),
  projectCode: z.string().min(1, "Select a project."),
  role: z.string().min(1, "Select a project role."),
  alloc: z.string().min(1, "Select an allocation."),
  startDate: z.string().nullable().refine((v) => Boolean(v), "Select a start date."),
});

export type AssignValues = z.infer<typeof assignSchema>;
