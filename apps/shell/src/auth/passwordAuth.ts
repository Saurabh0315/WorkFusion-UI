import { ApiError, apiGet, apiPost, setTokenProvider, type Me } from "@techraq-platform/platform";
import type { AuthSession, IdentityMe } from "./auth";

// =============================================================================================
// Email + password sign-in: an OPTIONAL second way in, next to "Sign in with Microsoft".
// Shown only when the API says so (GET /api/identity/signin-options -> passwordLogin: true).
// To remove it: delete this file and pages/PasswordSignIn.tsx, and the lines marked "PasswordLogin"
// in auth.ts and pages/LoginPage.tsx.
// =============================================================================================

/** The WorkFusion token from POST /api/identity/login, kept for this browser tab only. */
interface PasswordToken {
  accessToken: string;
  expiresAt: string;
}

const TOKEN_KEY = "wf-password-token";

function readToken(): PasswordToken | null {
  try {
    const json = sessionStorage.getItem(TOKEN_KEY);
    return json ? (JSON.parse(json) as PasswordToken) : null;
  } catch {
    return null;
  }
}

function storeToken(token: PasswordToken | null) {
  try {
    if (token) sessionStorage.setItem(TOKEN_KEY, JSON.stringify(token));
    else sessionStorage.removeItem(TOKEN_KEY);
  } catch {
    /* storage unavailable: the user signs in again on the next page load */
  }
}

/**
 * Login form: checks the email and password with the API. Wrong credentials, an email outside the company domains or
 * too many attempts come back as field errors (shown under the field by the form); success reloads the app signed in.
 */
export async function passwordSignIn(email: string, password: string): Promise<void> {
  const token = await apiPost<PasswordToken>("/identity/login", { email, password });
  storeToken(token);
  window.location.assign("/");
}

/**
 * On page load: a stored password token -> the API decides, exactly as for Microsoft sign-in, whether this person may
 * use WorkFusion (GET /api/identity/me). Returns null when there is no password sign-in in this tab.
 */
export async function startPasswordSession(
  signedOut: (error?: string) => AuthSession,
  toMe: (me: IdentityMe) => Me,
): Promise<AuthSession | null> {
  const token = readToken();
  if (!token) return null;

  if (Date.parse(token.expiresAt) <= Date.now()) {
    storeToken(null);
    return signedOut("Your sign-in has expired. Please sign in again.");
  }

  setTokenProvider(async () => token.accessToken);

  let user: Me;
  try {
    user = toMe(await apiGet<IdentityMe>("/identity/me"));
  } catch (error) {
    if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
      storeToken(null);
      setTokenProvider(async () => null);
      return signedOut(error.detail ?? error.message);
    }
    throw error;
  }

  return {
    mode: "entra",
    signedIn: true,
    user,
    signIn: async () => {},
    signOut: () => {
      storeToken(null);
      window.location.assign("/");
    },
  };
}
