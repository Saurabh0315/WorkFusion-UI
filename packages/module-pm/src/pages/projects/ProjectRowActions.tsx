import { AppButton, AppDialog, AppStack, AppText } from "@techraq/ui-react";
import { ApiError, appToast, deleteProject, type ProjectDto } from "@techraq-platform/platform";
import { useQueryClient } from "@tanstack/react-query";
import { SquarePen, Trash2 } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";

const errorText = (error: unknown) => (error instanceof ApiError ? (error.detail ?? error.message) : error instanceof Error ? error.message : "Something went wrong.");

function DeleteDialog({ project, onClose }: { project: ProjectDto; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);

  const remove = async () => {
    setBusy(true);
    try {
      await deleteProject(project.projectId);
      await queryClient.invalidateQueries({ queryKey: ["pm-projects"] });
      appToast.success("Project deleted", { description: project.name });
      onClose();
    } catch (error) {
      appToast.error("Failed to delete project", { description: errorText(error) });
      setBusy(false);
    }
  };

  return (
    <AppDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title="Delete project"
      footer={
        <>
          <AppButton variant="outline" onClick={onClose}>Cancel</AppButton>
          <AppButton disabled={busy} onClick={() => void remove()}>Delete</AppButton>
        </>
      }
    >
      <AppText>Delete “{project.name}” ({project.code})? This cannot be undone.</AppText>
    </AppDialog>
  );
}

export function ProjectRowActions({ project }: { project: ProjectDto }) {
  const navigate = useNavigate();
  const [confirming, setConfirming] = useState(false);

  return (
    <AppStack direction="row" gap="sm" align="center">
      <AppButton iconOnly size="sm" variant="ghost" ariaLabel={`Edit ${project.name}`} onClick={() => navigate(`/pm/projects/${project.projectId}/edit`)}>
        <SquarePen aria-hidden="true" />
      </AppButton>
      <AppButton iconOnly size="sm" variant="ghost" ariaLabel={`Delete ${project.name}`} onClick={() => setConfirming(true)}>
        <Trash2 aria-hidden="true" />
      </AppButton>
      {confirming ? <DeleteDialog project={project} onClose={() => setConfirming(false)} /> : null}
    </AppStack>
  );
}