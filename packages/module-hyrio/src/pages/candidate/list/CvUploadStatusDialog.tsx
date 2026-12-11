import { zodResolver } from "@hookform/resolvers/zod";
import { AppButton, AppDialog, AppGrid, AppGridItem } from "@techraq/ui-react";
import { fieldColumns, FormTextField } from "@techraq-platform/platform";
import { useForm } from "react-hook-form";
import { z } from "zod";

const schema = z.object({ reference: z.string().trim().min(1, "Batch reference: enter the reference you were given.") });
type StatusForm = z.infer<typeof schema>;

/** "View CV Upload Status": how far a bulk upload has got, looked up by its batch reference (its endpoint is not connected yet). */
export function CvUploadStatusDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { control, handleSubmit } = useForm<StatusForm>({ resolver: zodResolver(schema), defaultValues: { reference: "" } });

  const check = handleSubmit(() => {});

  return (
    <AppDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Upload Status"
      size="lg"
      footer={
        <>
          <AppButton variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </AppButton>
          <AppButton type="submit" form="cv-status">
            Check Status
          </AppButton>
        </>
      }
    >
      <form id="cv-status" onSubmit={check} noValidate>
        <AppGrid columns={12}>
          <AppGridItem span={fieldColumns.full}><FormTextField control={control} name="reference" inputType="text" label="Batch Reference" placeholder="Enter the batch reference" /></AppGridItem>
        </AppGrid>
      </form>
    </AppDialog>
  );
}
