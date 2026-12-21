import { z } from "zod";

export const newRequestSchema = z
  .object({
    requestType: z.string().min(1, "Choose a request type."),
    resource: z.string().min(1, "Select a resource."),
    accessLevel: z.string().min(1, "Select an access level."),
    neededBy: z.string().nullable().refine((v) => Boolean(v), "Select the date it is needed by."),
    accessUntil: z.string().nullable(),
    project: z.string().min(1, "Select a project."),
    priority: z.string().min(1, "Select a priority."),
    justification: z.string().trim().min(1, "Enter a business justification.").max(500, "Maximum 500 characters allowed."),
  })
  .superRefine((v, ctx) => {
    if (v.neededBy && v.accessUntil && v.accessUntil < v.neededBy) {
      ctx.addIssue({ code: "custom", path: ["accessUntil"], message: "Access until cannot be before the needed-by date." });
    }
  });

export type NewRequestValues = z.infer<typeof newRequestSchema>;
