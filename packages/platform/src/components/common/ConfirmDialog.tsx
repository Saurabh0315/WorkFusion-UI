import { AppAlert, AppConfirmDialog, AppStack, AppText } from "@techraq/ui-react";
import { useCallback, useState, type ReactNode } from "react";

export interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  /** The question or explanation under the title. */
  message?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  /** "danger" gives a red confirm button (delete, deactivate). */
  tone?: "danger" | "primary";
  /** A sentence the person must type before the button works, for actions that cannot be undone. */
  confirmText?: string;
  /**
   * The action to run on confirm. The dialog shows it busy until it settles, closes on success and
   * shows the error inside the dialog (so the person can retry or cancel) when it rejects.
   */
  onConfirm: () => Promise<unknown> | void;
}

/** The text of a failed action: the API's detail when it has one. */
function errorText(error: unknown): string {
  if (error && typeof error === "object") {
    const e = error as { detail?: unknown; message?: unknown };
    if (typeof e.detail === "string") return e.detail;
    if (typeof e.message === "string") return e.message;
  }
  return "Something went wrong. Please try again.";
}

/**
 * The application's confirmation pop-up (built on the library's AppConfirmDialog). Use it for any
 * action that changes data: it handles the busy state and the error for you.
 *
 *   <ConfirmDialog open={open} onOpenChange={setOpen} title="Delete LAP-0042?" tone="danger"
 *     confirmLabel="Delete" message="This cannot be undone." onConfirm={() => remove.mutateAsync(id)} />
 */
export function ConfirmDialog({ open, onOpenChange, title, message, confirmLabel = "Confirm", cancelLabel, tone = "primary", confirmText, onConfirm }: ConfirmDialogProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async () => {
    setLoading(true);
    setError(null);
    try {
      await onConfirm();
      onOpenChange(false);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppConfirmDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) setError(null);
        onOpenChange(next);
      }}
      title={title}
      tone={tone}
      confirmLabel={confirmLabel}
      cancelLabel={cancelLabel}
      confirmText={confirmText}
      loading={loading}
      onConfirm={() => void run()}
    >
      <AppStack gap="md">
        {typeof message === "string" ? <AppText>{message}</AppText> : message}
        {error ? (
          <AppAlert tone="error" title="Couldn't complete the action">
            {error}
          </AppAlert>
        ) : null}
      </AppStack>
    </AppConfirmDialog>
  );
}

type AskOptions = Omit<ConfirmDialogProps, "open" | "onOpenChange">;

/**
 * Ask from an event handler without holding the open state yourself:
 *
 *   const { ask, dialog } = useConfirmDialog();
 *   <AppButton onClick={() => ask({ title: "Delete?", tone: "danger", confirmLabel: "Delete", onConfirm: remove })}>Delete</AppButton>
 *   {dialog}
 */
export function useConfirmDialog() {
  const [options, setOptions] = useState<AskOptions | null>(null);
  const [open, setOpen] = useState(false);

  const ask = useCallback((next: AskOptions) => {
    setOptions(next);
    setOpen(true);
  }, []);

  const dialog = options ? <ConfirmDialog {...options} open={open} onOpenChange={setOpen} /> : null;
  return { ask, dialog };
}
