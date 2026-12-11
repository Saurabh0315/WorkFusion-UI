import { zodResolver } from "@hookform/resolvers/zod";
import { AppButton, AppDialog, AppGrid, AppGridItem } from "@techraq/ui-react";
import { FormFileUpload, fieldColumns } from "@techraq-platform/platform";
import { useForm } from "react-hook-form";
import { z } from "zod";

const schema = z.object({ files: z.array(z.instanceof(File)).min(1, "CVs: choose at least one file.").max(20, "CVs: at most 20 files at a time.") });
type BulkForm = z.infer<typeof schema>;

/** "Upload CVs": add many CVs at once (its endpoint is not connected yet). */
export function BulkUploadDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { control, handleSubmit, reset } = useForm<BulkForm>({ resolver: zodResolver(schema), defaultValues: { files: [] } });

  const close = (next: boolean) => {
    if (!next) reset();
    onOpenChange(next);
  };

  const submit = handleSubmit(() => {});

  return (
    <AppDialog
      open={open}
      onOpenChange={close}
      title="Bulk Upload CVs"
      description="Add several CVs at once. Each one becomes a draft candidate profile."
      footer={
        <>
          <AppButton variant="outline" onClick={() => close(false)}>
            Cancel
          </AppButton>
          <AppButton type="submit" form="bulk-upload">
            Upload
          </AppButton>
        </>
      }
    >
      <form id="bulk-upload" onSubmit={submit} noValidate>
        <AppGrid columns={12}>
          <AppGridItem span={fieldColumns.full}><FormFileUpload control={control} name="files" multiple label="CVs" accept={[".pdf", ".doc", ".docx"]} maxSize={1024 * 1024} helperText="PDF or Word, up to 1 MB each, 20 files at most" required /></AppGridItem>
        </AppGrid>
      </form>
    </AppDialog>
  );
}
