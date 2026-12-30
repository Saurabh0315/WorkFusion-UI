import { z } from "zod";

export const newRequestSchema = z
  .object({
    requestCategoryId: z.string().regex(/^[1-9]\d*$/, "Choose a request team."),
    requestTypeId: z.string().regex(/^[1-9]\d*$/, "Choose a request type."),
    resourceEnvironment: z.string().trim().min(1, "Enter a resource.").max(250),
    accessLevel: z.string().min(1, "Select an access level."),
    neededBy: z.string().nullable().refine((v) => Boolean(v), "Select the date it is needed by."),
    accessUntil: z.string().nullable(),
    projectId: z.string().regex(/^[1-9]\d*$/, "Enter a valid project ID.")
      .refine((value) => Number.isSafeInteger(Number(value)) && Number(value) <= 2147483647, "Enter a valid project ID."),
    priority: z.string().min(1, "Select a priority."),
    businessJustification: z.string().trim().min(1, "Enter a business justification.").max(500, "Maximum 500 characters allowed."),
  })
  .superRefine((v, ctx) => {
    if (v.neededBy && v.accessUntil && v.accessUntil < v.neededBy) {
      ctx.addIssue({ code: "custom", path: ["accessUntil"], message: "Access until cannot be before the needed-by date." });
    }
  });

export type NewRequestValues = z.infer<typeof newRequestSchema>;
