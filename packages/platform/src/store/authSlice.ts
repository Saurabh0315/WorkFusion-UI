import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { Me } from "../me";

/**
 * Who is signed in, for the whole application. The shell loads GET /api/infra/me once and puts the
 * result here; modules read it through `useMe()` / `useHasPermission()` (me.tsx).
 */
export interface AuthState {
  /** The signed-in user with their roles and permissions; null until the shell has loaded it. */
  me: Me | null;
}

const initialState: AuthState = { me: null };

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setMe(state, action: PayloadAction<Me>) {
      state.me = action.payload;
    },
    clearMe(state) {
      state.me = null;
    },
  },
});

export const { setMe, clearMe } = authSlice.actions;
export const authReducer = authSlice.reducer;
