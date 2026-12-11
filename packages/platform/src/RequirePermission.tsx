import type { ReactNode } from "react";
import { AppEmptyState } from "@techraq/ui-react";
import { ShieldOff } from "lucide-react";
import { useHasPermission } from "./me";

/** Shows its children only to users with the permission; others get a calm "no access" state. */
export function RequirePermission({ permission, children }: { permission: string; children: ReactNode }) {
  const allowed = useHasPermission(permission);
  if (allowed) return children;
  return (
    <AppEmptyState
      icon={<ShieldOff aria-hidden="true" />}
      title="You don't have access to this page"
      description={`Ask an access manager for the "${permission}" permission in Access Management.`}
      headingLevel={2}
    />
  );
}
