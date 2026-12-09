import type { CSSProperties, ReactNode } from "react";
import type { FieldCss } from "../uistyles";

/** Applies a field kind's own CSS tokens (`css` in fieldStyles.ts) to the field inside; adds no box of its own. */
export function FieldBox({
  css,
  children,
}: {
  css: FieldCss;
  children: ReactNode;
}) {
  if (Object.keys(css).length === 0) return <>{children}</>;
  return (
    <div style={{ display: "contents", ...(css as CSSProperties) }}>
      {children}
    </div>
  );
}
