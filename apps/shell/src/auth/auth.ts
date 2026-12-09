import { PublicClientApplication, InteractionRequiredAuthError, type AccountInfo } from "@azure/msal-browser";
import { setTokenProvider } from "@techraq-platform/platform";

export interface AuthSession {
  mode: "dev" | "entra";
  /** False only in development mode before the login page has been used; Entra signs in by redirect first. */
  signedIn: boolean;
  /** Development sign-in (mock). Replace the body with the real credentials call when the API has one. */
  signIn: () => void;
  signOut: () => void;
}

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
 * what makes the user "signed in" and is sent as the bearer token. Replace the random value with the
 * token the API returns when it has a login endpoint.
 * Entra: MSAL redirect sign-in, then an access token for the API scope on every request.
 */
export async function startAuth(): Promise<AuthSession> {
  if ((import.meta.env.VITE_AUTH_MODE ?? "dev") !== "entra") {
    setTokenProvider(async () => readToken());
    return {
      mode: "dev",
      signedIn: readToken() !== null,
      signIn: () => {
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

  const scope = import.meta.env.VITE_ENTRA_API_SCOPE!;
  const msal = new PublicClientApplication({
    auth: {
      clientId: import.meta.env.VITE_ENTRA_CLIENT_ID!,
      authority: `https://login.microsoftonline.com/${import.meta.env.VITE_ENTRA_TENANT_ID}`,
      redirectUri: window.location.origin,
    },
    cache: { cacheLocation: "sessionStorage" },
  });
  await msal.initialize();
  const result = await msal.handleRedirectPromise();
  const account: AccountInfo | null = result?.account ?? msal.getAllAccounts()[0] ?? null;
  if (!account) {
    await msal.loginRedirect({ scopes: [scope] });
    return new Promise<AuthSession>(() => {}); // the page is leaving for the sign-in page
  }
  msal.setActiveAccount(account);

  setTokenProvider(async () => {
    try {
      return (await msal.acquireTokenSilent({ scopes: [scope], account })).accessToken;
    } catch (error) {
      if (error instanceof InteractionRequiredAuthError) {
        await msal.acquireTokenRedirect({ scopes: [scope], account });
      }
      throw error;
    }
  });

  return { mode: "entra", signedIn: true, signIn: () => {}, signOut: () => void msal.logoutRedirect({ account }) };
}
