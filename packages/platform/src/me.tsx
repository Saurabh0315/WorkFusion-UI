import { createContext, use, type ReactNode } from "react";

/** GET /api/infra/me (Access Management, in the Infra module) */
export interface Me {
  userId: string;
  displayName: string;
  email: string;
  employeeId: string | null;
  roles: string[];
  permissions: string[];
  /** Modules whose "<id>.access" permission the user holds. */
  modules: string[];
}

const MeContext = createContext<Me | null>(null);

export function MeProvider({ me, children }: { me: Me; children: ReactNode }) {
  return <MeContext value={me}>{children}</MeContext>;
}

export function useMe(): Me {
  const me = use(MeContext);
  if (!me) throw new Error("useMe() is used outside MeProvider (the shell provides it after sign-in).");
  return me;
}

export function useHasPermission(permission: string | undefined): boolean {
  const me = useMe();
  return permission === undefined || me.permissions.includes(permission);
}
