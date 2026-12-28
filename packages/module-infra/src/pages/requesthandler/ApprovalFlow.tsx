import { AppBadge, AppText } from "@techraq/ui-react";
import { Check, Clock3 } from "lucide-react";

const steps = [
  { label: "Requester", detail: "You · draft" },
  { label: "Delivery Manager", detail: "Arjun Mehta · approves business need" },
  { label: "IT Admin", detail: "Kiran Rao · validates & provisions" },
  { label: "Access provisioned", detail: "Credentials / device issued" },
  { label: "Notification", detail: "Requester notified by email & in-app" },
];

interface ApprovalFlowProps {
  currentStep?: number;
  requesterDetail?: string;
}

export function ApprovalFlow({ currentStep = 0, requesterDetail = "You · draft" }: ApprovalFlowProps) {
  return (
    <div>
      <ol aria-label="Approval flow" className="m-0 list-none p-0">
        {steps.map((step, index) => (
          <li key={step.label} className="relative flex min-h-12 items-start gap-3">
            {index < steps.length - 1 ? (
              <span
                className={`absolute left-[11px] top-6 h-6 w-px ${index < currentStep ? "bg-primary" : "bg-border"}`}
                aria-hidden="true"
              />
            ) : null}
            <span
              className={`relative z-10 flex size-6 shrink-0 items-center justify-center rounded-full border text-xs ${
                index < currentStep
                  ? "border-primary bg-primary text-primary-foreground"
                  : index === currentStep
                    ? "border-[var(--tr-warn-solid)] text-[var(--tr-warn-solid)]"
                    : "border-border text-muted-foreground"
              }`}
              aria-hidden="true"
            >
              {index < currentStep ? <Check className="size-3.5" aria-hidden="true" /> : index + 1}
            </span>
            <div className="min-w-0 pb-2">
              <div className="flex flex-wrap items-center gap-2">
                <AppText variant="strong">{step.label}</AppText>
                {index === 0 && currentStep > 0 ? <AppBadge tone="ok" dot>Done</AppBadge> : null}
                {index === currentStep ? <AppBadge tone="warn" dot>Pending</AppBadge> : null}
              </div>
              <AppText variant="muted">{index === 0 ? requesterDetail : step.detail}</AppText>
            </div>
          </li>
        ))}
      </ol>
      <div className="mt-2 flex items-center gap-2 rounded-md bg-primary/10 px-3 py-2.5 text-primary">
        <Clock3 className="size-4 shrink-0" aria-hidden="true" />
        <AppText>SLA: provisioned within 1 business day.</AppText>
      </div>
    </div>
  );
}
