import { PublicClientApplication, InteractionRequiredAuthError, type AccountInfo } from "@azure/msal-browser";
import { ApiError, apiGet, setTokenProvider } from "@techraq-platform/platform";

export interface AuthSession {
  mode: "dev" | "entra";
  /** False on the login page: development mode before sign-in, or Entra before / after a refused sign-in. */
  signedIn: boolean;
  /** Why the last Entra sign-in was refused (e.g. "Your WorkFusion account is inactive."), shown on the login page. */
  error?: string;
  /** Development: mock sign-in. Entra: the company is picked from the email's domain, then Microsoft sign-in opens. */
  signIn: (email?: string) => Promise<void>;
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
// Entra mode: several companies, each with its own tenant and app registrations, one sign-in page
// ---------------------------------------------------------------------------------------------

/** One company that can sign in, from GET /api/identity/signin-options (public ids only). */
interface SignInOption {
  name: string;
  domains: string[];
  tenantId: string;
  clientId: string;
  apiScope: string;
}

/** The company chosen on the login page, kept across the redirect to Microsoft and back (this tab only). */
const COMPANY_KEY = "wf-entra-company";

function readCompany(): SignInOption | null {
  try {
    const json = sessionStorage.getItem(COMPANY_KEY);
    return json ? (JSON.parse(json) as SignInOption) : null;
  } catch {
    return null;
  }
}

function storeCompany(company: SignInOption | null) {
  try {
    if (company) sessionStorage.setItem(COMPANY_KEY, JSON.stringify(company));
    else sessionStorage.removeItem(COMPANY_KEY);
  } catch {
    /* storage unavailable: the company is asked again after the redirect */
  }
}

function createMsal(company: SignInOption) {
  return new PublicClientApplication({
    auth: {
      clientId: company.clientId,
      authority: `https://login.microsoftonline.com/${company.tenantId}`,
      redirectUri: window.location.origin, // the same callback for every company
    },
    cache: { cacheLocation: "sessionStorage" },
  });
}

/** A field error on "email", shown by the login form under the field. */
const emailError = (message: string) => new ApiError(400, { title: "Check your email", errors: { email: [message] } }, message);

/**
 * Login page: finds the company by the email's domain and opens that company's Microsoft sign-in,
 * with the email already filled in. An unknown domain stays on the page with an error on the field.
 */
async function startEntraSignIn(email: string): Promise<void> {
  const address = email.trim();
  const domain = address.split("@")[1]?.toLowerCase();
  if (!domain) throw emailError("Work email: enter an address like name@company.com.");

  const companies = await apiGet<SignInOption[]>("/identity/signin-options");
  const company = companies.find((c) => c.domains.some((d) => d.toLowerCase() === domain));
  if (!company) throw emailError(`Work email: "${domain}" is not a company that can sign in to WorkFusion.`);

  storeCompany(company);
  const msal = createMsal(company);
  await msal.initialize();
  await msal.loginRedirect({ scopes: [company.apiScope], loginHint: address });
}

/**
 * Entra: after the redirect back from Microsoft, the account of the company chosen before; then the API decides
 * whether this person may use WorkFusion (GET /api/identity/me). A refusal signs them out of the app again and
 * shows the API's reason on the login page.
 */
async function startEntraAuth(): Promise<AuthSession> {
  const signedOut = (error?: string): AuthSession => ({
    mode: "entra",
    signedIn: false,
    error,
    signIn: (email) => startEntraSignIn(email ?? ""),
    signOut: () => {},
  });

  const company = readCompany();
  if (!company) return signedOut();

  const msal = createMsal(company);
  await msal.initialize();

  let account: AccountInfo | null;
  try {
    const result = await msal.handleRedirectPromise();
    account = result?.account ?? msal.getActiveAccount() ?? msal.getAllAccounts()[0] ?? null;
  } catch (error) {
    // Microsoft refused or the user cancelled (e.g. the account doesn't exist in the company's tenant).
    storeCompany(null);
    return signedOut(error instanceof Error ? error.message : "Microsoft sign-in did not complete. Please try again.");
  }
  if (!account) {
    storeCompany(null);
    return signedOut();
  }
  msal.setActiveAccount(account);

  setTokenProvider(async () => {
    try {
      return (await msal.acquireTokenSilent({ scopes: [company.apiScope], account })).accessToken;
    } catch (error) {
      if (error instanceof InteractionRequiredAuthError) {
        await msal.acquireTokenRedirect({ scopes: [company.apiScope], account });
      }
      throw error;
    }
  });

  // Valid Microsoft sign-in; now: is this person a registered, active WorkFusion user?
  try {
    await apiGet("/identity/me");
  } catch (error) {
    if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
      await msal.clearCache({ account }); // sign out of this app only (not of Microsoft)
      storeCompany(null);
      setTokenProvider(async () => null);
      return signedOut(error.detail ?? error.message);
    }
    throw error;
  }

  return {
    mode: "entra",
    signedIn: true,
    signIn: async () => {},
    signOut: () => {
      storeCompany(null);
      void msal.logoutRedirect({ account });
    },
  };
}

export async function startAuth(): Promise<AuthSession> {
  return (import.meta.env.VITE_AUTH_MODE ?? "dev") === "entra" ? startEntraAuth() : startDevAuth();
}
