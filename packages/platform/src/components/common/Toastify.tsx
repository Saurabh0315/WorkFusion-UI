import type { UiToastOptions, UiToastService } from "@techraq/ui-react";
import { AlertTriangle, CheckCircle2, Info, XCircle } from "lucide-react";
import { toast, ToastContainer, type Id, type ToastContentProps, type ToastOptions, type TypeOptions } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

/**
 * Custom toast messages built on react-toastify.
 *
 *   - `<AppToastContainer />` is mounted once (in the shell) and styled from the theme tokens
 *     (see the `.wf-toast` rules in apps/shell/src/index.css), so toasts follow the brand colour and dark mode.
 *   - `appToast` is the same API for code outside React: appToast.success("Saved", { description: "..." }).
 *   - `toastService` is handed to UiProvider (`services.toast`), so the library's own
 *     `useUiToast().success("Saved")` calls (and every page that already uses them) show up as these toasts.
 */

const icons: Record<Exclude<TypeOptions, "default">, NonNullable<ToastOptions["icon"]>> = {
  success: <CheckCircle2 aria-hidden="true" />,
  error: <XCircle aria-hidden="true" />,
  warning: <AlertTriangle aria-hidden="true" />,
  info: <Info aria-hidden="true" />,
};

/** The message body: a bold title, an optional description and an optional action button. */
function ToastBody({ title, description, action, closeToast }: { title: string; description?: string; action?: UiToastOptions["action"] } & Partial<ToastContentProps>) {
  return (
    <div className="wf-toast-body">
      <p className="wf-toast-title">{title}</p>
      {description ? <p className="wf-toast-description">{description}</p> : null}
      {action ? (
        <button
          type="button"
          className="wf-toast-action"
          onClick={() => {
            action.onClick();
            closeToast?.();
          }}
        >
          {action.label}
        </button>
      ) : null}
    </div>
  );
}

function show(type: Exclude<TypeOptions, "default">, message: string, options: UiToastOptions = {}): string {
  const { description, id, action, duration, onClose } = options;
  const config: ToastOptions = {
    type,
    toastId: id,
    icon: icons[type],
    // Errors and toasts with an action stay until dismissed; the rest close on their own.
    autoClose: action || type === "error" ? false : (duration ?? 5000),
    onClose: onClose ? (reason) => onClose(reason === true ? "dismiss" : "timeout") : undefined,
  };
  const content = (props: ToastContentProps) => <ToastBody title={message} description={description} action={action} closeToast={props.closeToast} />;
  // An id that is already showing is updated in place instead of stacking.
  if (id && toast.isActive(id)) {
    toast.update(id, { ...config, render: content });
    return id;
  }
  return String(toast(content, config));
}

function loading(message: string, options: UiToastOptions = {}): string {
  const id = options.id ?? `loading-${Date.now()}`;
  const content = <ToastBody title={message} description={options.description} />;
  return String(toast.loading(content, { toastId: id }));
}

/** Toasts for code outside React. Every call returns the toast's id. */
export const appToast = {
  success: (message: string, options?: UiToastOptions) => show("success", message, options),
  error: (message: string, options?: UiToastOptions) => show("error", message, options),
  warning: (message: string, options?: UiToastOptions) => show("warning", message, options),
  info: (message: string, options?: UiToastOptions) => show("info", message, options),
  loading,
  dismiss: (id?: Id) => toast.dismiss(id),
};

/** The service passed to UiProvider so `useUiToast()` renders these toasts. */
export const toastService: UiToastService = {
  success: appToast.success,
  error: appToast.error,
  warning: appToast.warning,
  info: appToast.info,
  loading: appToast.loading,
  promise: (promise, messages, options) => {
    const id = appToast.loading(messages.loading, { ...options, description: messages.description });
    promise.then(
      (value) => {
        toast.dismiss(id);
        appToast.success(typeof messages.success === "function" ? messages.success(value) : messages.success, { ...options, description: messages.description });
      },
      (error: unknown) => {
        toast.dismiss(id);
        appToast.error(typeof messages.error === "function" ? messages.error(error) : messages.error, { ...options, description: messages.description });
      },
    );
  },
  dismiss: (id) => appToast.dismiss(id),
};

/** Mount once, inside the app's providers. */
export function AppToastContainer() {
  return (
    <ToastContainer
      position="top-right"
      limit={4}
      newestOnTop
      closeOnClick={false}
      pauseOnFocusLoss
      pauseOnHover
      draggable
      theme="colored"
      toastClassName="wf-toast"
      aria-label="Notifications"
    />
  );
}
