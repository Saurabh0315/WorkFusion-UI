import { PublicClientApplication, InteractionRequiredAuthError, type AccountInfo } from "@azure/msal-browser";
import { setTokenProvider } from "@techraq-platform/platform";

export interface AuthSession {
  mode: "dev" | "entra";
  signOut: () => void;
}

/**
 * Development: no token; the API signs every request in as the development user.
 * Entra: MSAL redirect sign-in, then an access token for the API scope on every request.
 */
export async function startAuth(): Promise<AuthSession> {
  if ((import.meta.env.VITE_AUTH_MODE ?? "dev") !== "entra") {
    setTokenProvider(async () => null);
    return { mode: "dev", signOut: () => window.location.assign("/") };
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

  return { mode: "entra", signOut: () => void msal.logoutRedirect({ account }) };
}
