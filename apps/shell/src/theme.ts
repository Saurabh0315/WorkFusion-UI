import { defineTheme } from "@techraq/ui-react";

/**
 * The one place brand colours are written. Every module uses the theme's tokens only.
 * Swap the values for TechRaq's brand; check `theme.warnings` for contrast adjustments.
 */
export const theme = defineTheme({
  name: "techraq",
  primary: "#1F5FD6",
  neutral: "#64748B",
});

if (import.meta.env.DEV && theme.warnings.length > 0) {
  console.warn("Theme contrast adjustments:", theme.warnings);
}
