import { configureStore } from "@reduxjs/toolkit";
import { authReducer } from "./authSlice";
import { saveThemePrefs, themeReducer } from "./themeSlice";

/**
 * The one Redux store, for state that many parts of the app read and that is not a server list:
 * the signed-in user and the person's theme choices. Server data (lists, details) stays in React
 * Query; form state stays in react-hook-form; add a slice here only for client state shared across modules.
 */
export const store = configureStore({
  reducer: {
    auth: authReducer,
    theme: themeReducer,
  },
});

// Keep the theme choices across visits.
let lastTheme = store.getState().theme;
store.subscribe(() => {
  const next = store.getState().theme;
  if (next !== lastTheme) {
    lastTheme = next;
    saveThemePrefs(next);
  }
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
