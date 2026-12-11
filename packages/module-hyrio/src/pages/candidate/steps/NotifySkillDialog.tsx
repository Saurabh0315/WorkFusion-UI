import { zodResolver } from "@hookform/resolvers/zod";
import { AppButton, AppDialog, AppGrid, AppGridItem } from "@techraq/ui-react";
import { fieldColumns, FormTextField } from "@techraq-platform/platform";
import { useForm } from "react-hook-form";
import { z } from "zod";

const schema = z.object({
  skill: z.string().trim().min(1, "Skill: enter the skill that is missing.").max(100, "Skill: at most 100 characters."),
  comments: z.string().trim().max(500, "Comments: at most 500 characters."),
});
type NotifyForm = z.infer<typeof schema>;

/** Tells the admin about a skill that is missing from the list, so it can be added (its endpoint is not connected yet). */
export function NotifySkillDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { control, handleSubmit } = useForm<NotifyForm>({ resolver: zodResolver(schema), defaultValues: { skill: "", comments: "" } });

  const submit = handleSubmit(() => {});

  return (
    <AppDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Notify new skill to admin"
      footer={
        <>
          <AppButton variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </AppButton>
          <AppButton type="submit" form="notify-skill">
            Submit
          </AppButton>
        </>
      }
    >
      <form id="notify-skill" onSubmit={submit} noValidate>
        <AppGrid columns={12}>
          <AppGridItem span={fieldColumns.full}><FormTextField control={control} name="skill" inputType="text" label="Skill" placeholder="Enter Skill" required /></AppGridItem>
          <AppGridItem span={fieldColumns.full}><FormTextField control={control} name="comments" inputType="multiline" minRows={3} label="Comments" placeholder="Enter Comments" /></AppGridItem>
        </AppGrid>
      </form>
    </AppDialog>
  );
}
