import { zodResolver } from "@hookform/resolvers/zod";
import { AppButton, AppDialog, AppGrid, AppGridItem } from "@techraq/ui-react";
import { FormFileUpload, fieldColumns } from "@techraq-platform/platform";
import { useForm } from "react-hook-form";
import { z } from "zod";

const schema = z.object({ cv: z.custom<File | null>((v) => v === null || v instanceof File).refine((v): boolean => v !== null, "CV: choose a file.") });
type CvForm = z.infer<typeof schema>;

/** "Upload CV and extract": reads a CV to pre-fill the profile (its endpoint is not connected yet). */
export function UploadCvDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { control, handleSubmit } = useForm<CvForm>({ resolver: zodResolver(schema), defaultValues: { cv: null } });

  const submit = handleSubmit(() => {});

  return (
    <AppDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Upload CV & Extract Details"
      description="The details found in the CV fill in the form. You can change anything afterwards."
      footer={
        <>
          <AppButton variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </AppButton>
          <AppButton type="submit" form="upload-cv">
            Extract details
          </AppButton>
        </>
      }
    >
      <form id="upload-cv" onSubmit={submit} noValidate>
        <AppGrid columns={12}>
          <AppGridItem span={fieldColumns.full}><FormFileUpload control={control} name="cv" label="CV" accept={[".pdf", ".doc", ".docx"]} maxSize={1024 * 1024} helperText="PDF or Word, up to 1 MB" required /></AppGridItem>
        </AppGrid>
      </form>
    </AppDialog>
  );
}
