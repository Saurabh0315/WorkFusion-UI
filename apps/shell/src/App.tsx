import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ApiError } from "@techraq-platform/platform";
import { createBrowserRouter, Outlet, RouterProvider, type RouteObject } from "react-router";
import type { AuthSession } from "./auth/auth";
import { AuthSessionContext } from "./layout/session";
import { ShellLayout } from "./layout/ShellLayout";
import { modules } from "./modules";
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

function routes(): RouteObject[] {
  return [
    {
      element: <Root />,
      children: [
        {
          element: <ShellLayout />,
          children: [
            { index: true, element: <HomePage /> },
            // Each module's routes under its basePath; pages load lazily.
            ...modules.map<RouteObject>((m) => ({ path: m.basePath.slice(1), children: m.routes })),
            { path: "*", element: <NotFoundPage /> },
          ],
        },
      ],
    },
  ];
}

const router = createBrowserRouter(routes());

export function App({ session }: { session: AuthSession }) {
  return (
    <AuthSessionContext value={session}>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </AuthSessionContext>
  );
}
