import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

/**
 * The person's own theme choices (Settings > Appearance). `null` means "the app's default". The shell
 * turns these into a theme with defineTheme (apps/shell/src/theme.ts), so the colours themselves are
 * written in one place only.
 */
export type ControlSize = "compact" | "comfortable" | "spacious";

export interface ThemePrefs {
  /** Brand colour (buttons, links, the active sidebar item), as #RRGGBB. */
  primary: string | null;
  /** Sidebar background, as #RRGGBB. */
  navBg: string | null;
  /** Corner radius of controls and cards, in px. */
  radius: number | null;
  /** Height of inputs and buttons. */
  controlSize: ControlSize | null;
}

const STORAGE_KEY = "wf-theme";

export const defaultThemePrefs: ThemePrefs = { primary: null, navBg: null, radius: null, controlSize: null };

/** The choices saved by an earlier visit (localStorage), or the defaults. */
export function loadThemePrefs(): ThemePrefs {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? { ...defaultThemePrefs, ...(JSON.parse(raw) as Partial<ThemePrefs>) } : defaultThemePrefs;
  } catch {
    return defaultThemePrefs;
  }
}

export function saveThemePrefs(prefs: ThemePrefs) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    /* storage unavailable: the choice lasts until reload */
  }
}

const themeSlice = createSlice({
  name: "theme",
  initialState: loadThemePrefs(),
  reducers: {
    setThemePrefs(state, action: PayloadAction<Partial<ThemePrefs>>) {
      Object.assign(state, action.payload);
    },
    resetThemePrefs() {
      return defaultThemePrefs;
    },
  },
});

export const { setThemePrefs, resetThemePrefs } = themeSlice.actions;
export const themeReducer = themeSlice.reducer;
