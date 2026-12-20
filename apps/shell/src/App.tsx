import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ApiError, store } from "@techraq-platform/platform";
import { Provider } from "react-redux";
import { useMemo } from "react";
import { createBrowserRouter, Outlet, RouterProvider, type RouteObject } from "react-router";
import type { AuthSession } from "./auth/auth";
import { AuthSessionContext } from "./layout/session";
import { ShellLayout } from "./layout/ShellLayout";
import { modules } from "./modules";
import { LoginPage } from "./pages/LoginPage";
import { HomePage } from "./pages/HomePage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { AppUiProvider } from "./ui/AppUiProvider";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // Do not retry what cannot succeed (401, 403, 404, validation errors).
      retry: (count, error) => !(error instanceof ApiError && error.status >= 400 && error.status < 500) && count < 2,
    },
  },
});

function Root() {
  return (
    <AppUiProvider timeZone="Asia/Kolkata">
      <Outlet />
    </AppUiProvider>
  );
}

function routes(signedIn: boolean): RouteObject[] {
  // Signed out (development mode, or Entra before / after a refused sign-in): every address shows the login page.
  if (!signedIn) return [{ element: <Root />, children: [{ path: "*", element: <LoginPage /> }] }];
  return [
    {
      element: <Root />,
      children: [
        {
          element: <ShellLayout />,
          children: [
            { index: true, element: <HomePage /> },
            { path: "settings", lazy: async () => ({ Component: (await import("./pages/SettingsPage")).SettingsPage }) },
            // Each module's routes under its basePath; pages load lazily.
            ...modules.map<RouteObject>((m) => ({ path: m.basePath.slice(1), children: m.routes })),
            { path: "*", element: <NotFoundPage /> },
          ],
        },
      ],
    },
  ];
}

export function App({ session }: { session: AuthSession }) {
  const router = useMemo(() => createBrowserRouter(routes(session.signedIn)), [session.signedIn]);
  return (
    <AuthSessionContext value={session}>
      <Provider store={store}>
        <QueryClientProvider client={queryClient}>
          <RouterProvider router={router} />
        </QueryClientProvider>
      </Provider>
    </AuthSessionContext>
  );
}
