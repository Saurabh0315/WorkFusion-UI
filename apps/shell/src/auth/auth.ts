import { PublicClientApplication, InteractionRequiredAuthError, type AccountInfo } from "@azure/msal-browser";
import { ApiError, apiGet, setTokenProvider, type Me } from "@techraq-platform/platform";
import { currentUser } from "../currentUser";
import { startPasswordSession } from "./passwordAuth"; // PasswordLogin

export interface AuthSession {
  mode: "dev" | "entra";
  /** False on the login page: development mode before sign-in, or Entra before / after a refused sign-in. */
  signedIn: boolean;
  /** Entra: the signed-in user from GET /api/identity/me. Development: not set (the shell uses the demo user). */
  user?: Me;
  /** Why the last Entra sign-in was refused (e.g. "Your WorkFusion account is inactive."), shown on the login page. */
  error?: string;
  /** Development: mock sign-in. Entra: opens Microsoft sign-in ("Sign in with Microsoft"). */
  signIn: () => Promise<void>;
  signOut: () => void;
}

// ---------------------------------------------------------------------------------------------
// Development mode
// ---------------------------------------------------------------------------------------------

/** Where the development sign-in keeps its token. */
const TOKEN_KEY = "wf-token";

const readToken = (): string | null => {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
};

/**
 * Development: signing in stores a random token in localStorage (no backend call yet); the token is
 * what makes the user "signed in" and is sent as the bearer token.
 */
function startDevAuth(): AuthSession {
  setTokenProvider(async () => readToken());
  return {
    mode: "dev",
    signedIn: readToken() !== null,
    signIn: async () => {
      try {
        localStorage.setItem(TOKEN_KEY, crypto.randomUUID());
      } catch {
        /* storage unavailable: nothing is stored */
      }
      window.location.assign("/");
    },
    signOut: () => {
      try {
        localStorage.removeItem(TOKEN_KEY);
      } catch {
        /* storage unavailable: nothing to clear */
      }
      window.location.assign("/");
    },
  };
}

// ---------------------------------------------------------------------------------------------
// Entra mode: one "Sign in with Microsoft" button for every company (TechRAQ, ALTN, ...). One multi-tenant app
// registration; Microsoft's "organizations" page asks for the work email and sends the person to their company.
// The API decides who may use WorkFusion (allowed tenants, registered and active user).
// ---------------------------------------------------------------------------------------------

/** From GET /api/identity/signin-options (public ids only). The Microsoft values are null when it is not configured. */
export interface SignInConfig {
  clientId: string | null;
  authority: string | null;
  apiScope: string | null;
  /** The email + password form is on (API setting PasswordLogin:Enabled). */
  passwordLogin?: boolean;
}

/** The Microsoft part of the sign-in config, once it is known to be configured. */
interface MicrosoftConfig {
  clientId: string;
  authority: string;
  apiScope: string;
}

/** The sign-in config, kept across the redirect to Microsoft and back (this tab only). */
const CONFIG_KEY = "wf-entra-signin";

function readConfig(): MicrosoftConfig | null {
  try {
    const json = sessionStorage.getItem(CONFIG_KEY);
    return json ? (JSON.parse(json) as MicrosoftConfig) : null;
  } catch {
    return null;
  }
}

function storeConfig(config: MicrosoftConfig | null) {
  try {
    if (config) sessionStorage.setItem(CONFIG_KEY, JSON.stringify(config));
    else sessionStorage.removeItem(CONFIG_KEY);
  } catch {
    /* storage unavailable: the user clicks "Sign in with Microsoft" again after the redirect */
  }
}

function createMsal(config: MicrosoftConfig) {
  return new PublicClientApplication({
    auth: {
      clientId: config.clientId,
      authority: config.authority,
      redirectUri: window.location.origin, // must be registered exactly (e.g. http://localhost:5173) as a SPA redirect URI
    },
    cache: { cacheLocation: "sessionStorage" },
  });
}

/** GET /api/identity/me: the signed-in person's dbo.Users row. */
export interface IdentityMe {
  entityId: number;
  name: string;
  email: string;
  roleId: number;
  roleName: string;
}

/**
 * The shell's user from /me. Permissions do not come from the API yet, so the menu keeps the demo user's
 * permissions until the API returns real ones; name, email, id and role are the real user's.
 */
export const toMe = (me: IdentityMe): Me => ({
  ...currentUser,
  userId: String(me.entityId),
  displayName: me.name || me.email,
  email: me.email,
  employeeId: null,
  roles: me.roleName ? [me.roleName] : [],
});

/** "Sign in with Microsoft": opens Microsoft's sign-in page (account picker). */
async function startEntraSignIn(): Promise<void> {
  const options = await apiGet<SignInConfig>("/identity/signin-options");
  if (!options.clientId || !options.authority || !options.apiScope)
    throw new Error("Sign in with Microsoft is not set up for WorkFusion.");
  const config: MicrosoftConfig = { clientId: options.clientId, authority: options.authority, apiScope: options.apiScope };
  storeConfig(config);
  const msal = createMsal(config);
  await msal.initialize();
  await msal.loginRedirect({ scopes: [config.apiScope], prompt: "select_account" });
}

/**
 * Entra: after the redirect back from Microsoft, the signed-in account; then the API decides whether this person may
 * use WorkFusion (GET /api/identity/me: name, email, entityId, roleId). A refusal (not registered, inactive, a company
 * that is not allowed ...) signs them out of the app again and shows the API's reason on the login page.
 */
async function startEntraAuth(): Promise<AuthSession> {
  const signedOut = (error?: string): AuthSession => ({
    mode: "entra",
    signedIn: false,
    error,
    signIn: () => startEntraSignIn(),
    signOut: () => {},
  });

  // PasswordLogin: a signed-in email/password session in this tab (auth/passwordAuth.ts).
  const passwordSession = await startPasswordSession(signedOut, toMe);
  if (passwordSession) return passwordSession;

  const config = readConfig();
  if (!config) return signedOut();

  const msal = createMsal(config);
  await msal.initialize();

  let account: AccountInfo | null;
  try {
    const result = await msal.handleRedirectPromise();
    account = result?.account ?? msal.getActiveAccount() ?? msal.getAllAccounts()[0] ?? null;
  } catch (error) {
    // Microsoft refused or the user cancelled (e.g. the company has not consented to the WorkFusion app yet).
    storeConfig(null);
    return signedOut(error instanceof Error ? error.message : "Microsoft sign-in did not complete. Please try again.");
  }
  if (!account) {
    storeConfig(null);
    return signedOut();
  }
  msal.setActiveAccount(account);

  setTokenProvider(async () => {
    try {
      return (await msal.acquireTokenSilent({ scopes: [config.apiScope], account })).accessToken;
    } catch (error) {
      if (error instanceof InteractionRequiredAuthError) {
        await msal.acquireTokenRedirect({ scopes: [config.apiScope], account });
      }
      throw error;
    }
  });

  // Valid Microsoft sign-in; now: is this person a registered, active WorkFusion user?
  let user: Me;
  try {
    user = toMe(await apiGet<IdentityMe>("/identity/me"));
  } catch (error) {
    if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
      await msal.clearCache({ account }); // sign out of this app only (not of Microsoft)
      storeConfig(null);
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
      storeConfig(null);
      void msal.logoutRedirect({ account });
    },
  };
}

/**
 * "dev" = mock sign-in that checks NOTHING (no Microsoft account, no dbo.Users): anyone gets in. It is used only
 * when VITE_AUTH_MODE=dev in `npm run dev`. A production build (`npm run build`) always uses Entra, so a missing or
 * wrong setting can never ship an open login.
 */
export async function startAuth(): Promise<AuthSession> {
  const mode = import.meta.env.PROD ? "entra" : (import.meta.env.VITE_AUTH_MODE ?? "dev");
  return mode === "entra" ? startEntraAuth() : startDevAuth();
}
