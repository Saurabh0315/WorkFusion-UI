import { createContext, use } from "react";
import type { AuthSession } from "../auth/auth";

export const AuthSessionContext = createContext<AuthSession | null>(null);

export function useAuthSession(): AuthSession {
  const session = use(AuthSessionContext);
  if (!session) throw new Error("useAuthSession() is used outside the shell.");
  return session;
}
