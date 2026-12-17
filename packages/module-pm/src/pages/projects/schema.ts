import { z } from "zod";
import { PROJECT_PRIORITIES, PROJECT_STATUSES, type ProjectPriority, type ProjectStatus } from "./model";

export const createProjectSchema = z
  .object({
    name: z.string().trim().min(1, "Enter the project name."),
    id: z.string().trim().regex(/^[A-Za-z0-9]{0,6}$/, "Use up to 6 letters or digits."),
    description: z.string(),
    objectives: z.string(),
    tags: z.array(z.string()),
    priority: z.enum(PROJECT_PRIORITIES),
    status: z.enum(PROJECT_STATUSES),
    startDate: z.string().nullable(),
    endDate: z.string().nullable(),
    manager: z.string().nullable().refine((v) => !!v, "Choose the project manager."),
    leadDeveloper: z.string().nullable(),
    qaLead: z.string().nullable(),
    team: z.array(z.string()),
  })
  .superRefine((v, ctx) => {
    if (v.startDate && v.endDate && v.endDate < v.startDate) ctx.addIssue({ code: "custom", path: ["endDate"], message: "The end date is before the start date." });
  });

export type CreateProjectForm = z.infer<typeof createProjectSchema>;

export const emptyProject = (manager: string): CreateProjectForm => ({
  name: "",
  id: "",
  description: "",
  objectives: "",
  tags: [],
  priority: "Medium" satisfies ProjectPriority,
  status: "Planning" satisfies ProjectStatus,
  startDate: null,
  endDate: null,
  manager,
  leadDeveloper: null,
  qaLead: null,
  team: [],
});
