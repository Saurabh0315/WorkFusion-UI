import { z } from "zod";
import { PROJECT_PRIORITIES, PROJECT_STATUSES } from "./model";

const member = z.object({
  userId: z.string().min(1, "Select a user."),
  designation: z.string().min(1, "Select a designation."),
  startDate: z.string().nullable().refine((v) => !!v, "Choose a start date."),
  endDate: z.string().nullable().refine((v) => !!v, "Choose an end date."),
  allocation: z.string().refine((v) => Number.isInteger(Number(v)) && Number(v) >= 1 && Number(v) <= 100, "Enter a whole number from 1 to 100."),
});

export const createProjectSchema = z
  .object({
    entityId: z.string().min(1, "Select an entity."),
    clientId: z.string().min(1, "Select a client."),
    name: z.string().trim().min(1, "Enter the project name."),
    code: z.string().trim().regex(/^[A-Za-z0-9-]{0,20}$/, "Use up to 20 letters, digits or hyphens."),
    description: z.string(),
    objectives: z.string(),
    tags: z.array(z.string()),
    priority: z.enum(PROJECT_PRIORITIES),
    status: z.enum(PROJECT_STATUSES),
    startDate: z.string().nullable().refine((v) => !!v, "Choose a start date."),
    dueDate: z.string().nullable().refine((v) => !!v, "Choose a due date."),
    teamMembers: z.array(member),
  })
  .superRefine((v, ctx) => {
    const issue = (path: (string | number)[], message: string) => ctx.addIssue({ code: "custom", path, message });
    if (v.startDate && v.dueDate && v.dueDate < v.startDate) issue(["dueDate"], "The due date is before the start date.");
    v.teamMembers.forEach((m, i) => {
      if (m.startDate && m.endDate && m.endDate < m.startDate) issue(["teamMembers", i, "endDate"], "The end date is before the start date.");
      if (m.userId && v.teamMembers.findIndex((x) => x.userId === m.userId) !== i) issue(["teamMembers", i, "userId"], "This user is already in the team.");
    });
  });

export type CreateProjectForm = z.infer<typeof createProjectSchema>;

export const emptyMember = (): CreateProjectForm["teamMembers"][number] => ({ userId: "", designation: "", startDate: null, endDate: null, allocation: "100" });

export const emptyProject = (): CreateProjectForm => ({
  entityId: "",
  clientId: "",
  name: "",
  code: "",
  description: "",
  objectives: "",
  tags: [],
  priority: "Medium",
  status: "Planning",
  startDate: null,
  dueDate: null,
  teamMembers: [],
});