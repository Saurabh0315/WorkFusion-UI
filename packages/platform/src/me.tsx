import { useAppSelector } from "./store/hooks";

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

/** The signed-in user, from the Redux store (the shell puts it there after sign-in). */
export function useMe(): Me {
  const me = useAppSelector((state) => state.auth.me);
  if (!me) throw new Error("useMe() is used before the shell has loaded the user.");
  return me;
}

export function useHasPermission(permission: string | undefined): boolean {
  const me = useMe();
  return permission === undefined || me.permissions.includes(permission);
}
