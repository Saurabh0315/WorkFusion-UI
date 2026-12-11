import { defineTheme, type AppSwatch } from "@techraq/ui-react";
import type { ControlSize, ThemePrefs } from "@techraq-platform/platform";

/**
 * The one place brand colours are written. Every module uses the theme's tokens only.
 * Teal-blue brand on a deep navy sidebar (the TechRaq One Platform look). A person's own choices
 * (Settings > Appearance, kept in the Redux theme slice) are applied on top by `buildTheme`.
 */
const DEFAULT_PRIMARY = "#0A7EA4";
const DEFAULT_NAV = "#0C1E45";
const DEFAULT_NAV_DARK = "#071330";
const DEFAULT_RADIUS = 10;

const controlHeight: Record<ControlSize, string> = {
  compact: "2.25rem",
  comfortable: "2.875rem",
  spacious: "3.25rem",
};

/** The colours offered in Settings. */
export const primaryChoices: AppSwatch[] = [
  { value: DEFAULT_PRIMARY, label: "TechRAQ teal" },
  { value: "#2563EB", label: "Blue" },
  { value: "#4F46E5", label: "Indigo" },
  { value: "#7C3AED", label: "Violet" },
  { value: "#059669", label: "Emerald" },
  { value: "#E11D48", label: "Rose" },
  { value: "#EA580C", label: "Orange" },
];

export const sidebarChoices: AppSwatch[] = [
  { value: DEFAULT_NAV, label: "Deep navy" },
  { value: "#0F172A", label: "Midnight" },
  { value: "#1F2937", label: "Charcoal" },
  { value: "#134E4A", label: "Forest teal" },
  { value: "#3B0764", label: "Plum" },
  { value: "#7F1D1D", label: "Wine" },
];

/** Ready-made looks: a brand colour with a matching sidebar. */
export const themePresets = [
  { id: "ocean", label: "Ocean", primary: DEFAULT_PRIMARY, navBg: DEFAULT_NAV },
  { id: "midnight", label: "Midnight", primary: "#4F46E5", navBg: "#0F172A" },
  { id: "forest", label: "Forest", primary: "#059669", navBg: "#134E4A" },
  { id: "sunset", label: "Sunset", primary: "#EA580C", navBg: "#1F2937" },
  { id: "berry", label: "Berry", primary: "#E11D48", navBg: "#3B0764" },
] as const;

export const radiusChoices = [
  { value: "4", label: "Sharp" },
  { value: String(DEFAULT_RADIUS), label: "Default" },
  { value: "16", label: "Round" },
];

export const controlSizeChoices: { value: ControlSize; label: string }[] = [
  { value: "compact", label: "Compact" },
  { value: "comfortable", label: "Default" },
  { value: "spacious", label: "Spacious" },
];

/** What "no choice made" means, for showing the current selection in Settings. */
export const defaults = { primary: DEFAULT_PRIMARY, navBg: DEFAULT_NAV, radius: DEFAULT_RADIUS, controlSize: "comfortable" as ControlSize };

/** The app's theme with the person's choices applied (all `null` = the default look). */
export function buildTheme(prefs?: ThemePrefs) {
  const primary = prefs?.primary ?? DEFAULT_PRIMARY;
  return defineTheme({
    name: "techraq",
    primary,
    // The default link colour is a darker teal; a chosen brand colour derives its own.
    ...(prefs?.primary ? {} : { accent: "#086A8D" }),
    neutral: "#64748B",
    fontSans: '"DM Sans", "Segoe UI", system-ui, sans-serif',
    radius: prefs?.radius ?? DEFAULT_RADIUS,
    overrides: {
      // Roomy form controls with generous side padding.
      "control-height": controlHeight[prefs?.controlSize ?? "comfortable"],
      "control-padding-x": "1rem",
      "nav-bg": prefs?.navBg ?? DEFAULT_NAV,
      "nav-text": "#DCE4F5",
      "nav-text-muted": "#8FA0C4",
      "nav-active-bg": primary,
      "nav-active-text": "#FFFFFF",
      "nav-focus": "#7CD4F2",
    },
    dark: {
      overrides: {
        "nav-bg": prefs?.navBg ?? DEFAULT_NAV_DARK,
        "nav-active-bg": primary,
        "nav-active-text": "#FFFFFF",
      },
    },
  });
}

export const theme = buildTheme();

if (import.meta.env.DEV && theme.warnings.length > 0) {
  console.warn("Theme contrast adjustments:", theme.warnings);
}
