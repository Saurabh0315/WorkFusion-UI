import { AppGrid, AppGridItem, AppText } from "@techraq/ui-react";
import type { ReactNode } from "react";

export interface FormRowProps {
  /** The label shown to the left of the field. */
  label: string;
  /** Adds the red asterisk after the label (the field itself still carries `required`). */
  required?: boolean;
  /** The field: a Form* component with `hideLabel` and no grid span. */
  children: ReactNode;
}

/**
 * One form row with the label on the left and the field on the right (a quarter / three quarters
 * of the row; stacked on phones). Put several in a bordered AppPanel for a classic details card.
 * The field keeps its own label for assistive technology (`hideLabel`), so the label is read once.
 */
export function FormRow({ label, required, children }: FormRowProps) {
  return (
    <AppGridItem span={12}>
      <AppGrid columns={12} align="center">
        <AppGridItem span={{ base: 12, md: 3 }}>
          <AppText>
            {label}
            {required ? <span className="ml-1 text-(--tr-bad-text)">*</span> : null}
          </AppText>
        </AppGridItem>
        <AppGridItem span={{ base: 12, md: 9 }}>
          {children}
        </AppGridItem>
      </AppGrid>
    </AppGridItem>
  );
}
