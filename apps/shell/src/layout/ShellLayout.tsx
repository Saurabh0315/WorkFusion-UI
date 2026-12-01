import { useQuery } from "@tanstack/react-query";
import { AppErrorBoundary, AppErrorState, AppLayout, AppLoadingState, AppTopProgressBar, type NavGroup } from "@techraq/ui-react";
import { api, MeProvider, type Me, type ModuleManifest } from "@techraq-platform/platform";
import { useIsFetching } from "@tanstack/react-query";
import { Home, LayoutGrid } from "lucide-react";
import { Outlet, useLocation, useNavigation } from "react-router";
import { modules } from "../modules";
import { useAuthSession } from "./session";

function joinPath(base: string, path: string) {
  return path ? `${base}/${path}` : base;
}

function buildNav(me: Me, pathname: string): NavGroup[] {
  const visible = (m: ModuleManifest) => me.permissions.includes(m.requires);
  return [
    { id: "home", items: [{ id: "home", label: "Home", href: "/", current: pathname === "/", icon: <Home aria-hidden="true" /> }] },
    ...modules.filter(visible).map<NavGroup>((m) => ({
      id: m.id,
      label: m.label,
      collapsible: true,
      defaultOpen: true,
      items: m.nav
        .filter((item) => item.requires === undefined || me.permissions.includes(item.requires))
        .map((item) => {
          const href = joinPath(m.basePath, item.path);
          const Icon = item.icon ?? LayoutGrid;
          return {
            id: item.id,
            label: item.label,
            href,
            icon: <Icon aria-hidden="true" />,
            current: item.path === "" ? pathname === m.basePath : pathname === href || pathname.startsWith(`${href}/`),
          };
        }),
    })),
  ];
}

function breadcrumb(pathname: string): string[] {
  const module = modules.find((m) => pathname === m.basePath || pathname.startsWith(`${m.basePath}/`));
  if (!module) return ["Home"];
  const item = [...module.nav].reverse().find((n) => n.path && pathname.startsWith(joinPath(module.basePath, n.path)));
  return ["Home", module.label, ...(item ? [item.label] : [])];
}

/** The app frame: sidebar from the module manifests (filtered by the user's permissions), top bar, user menu. */
export function ShellLayout() {
  const location = useLocation();
  const navigation = useNavigation();
  const fetching = useIsFetching();
  const session = useAuthSession();
  const me = useQuery({ queryKey: ["infra-me"], queryFn: ({ signal }) => api.get<Me>("/infra/me", signal), staleTime: 5 * 60_000 });

  if (me.isPending) return <AppLoadingState label="Signing you in" />;
  if (me.isError) return <AppErrorState error={me.error} onRetry={() => void me.refetch()} title="Couldn't load your access" />;

  const initials = me.data.displayName.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();

  return (
    <MeProvider me={me.data}>
      <AppLayout
        logo={LayoutGrid}
        logoAlt="TechRaq Platform"
        logoHref="/"
        navLabel="Main navigation"
        navSections={buildNav(me.data, location.pathname)}
        breadcrumb={breadcrumb(location.pathname)}
        stickyTopBar
        progress={<AppTopProgressBar active={navigation.state !== "idle" || fetching > 0} />}
        user={{ name: me.data.displayName, title: me.data.roles.join(", "), initials }}
        userMenuItems={[{ id: "sign-out", label: session.mode === "dev" ? "Reload (development sign-in)" : "Sign out", onSelect: session.signOut }]}
        sidebarFooter={<span className="text-xs">TechRaq Platform · {session.mode === "dev" ? "Development sign-in" : "Entra ID"}</span>}
      >
        <AppErrorBoundary scope="page" resetKeys={[location.pathname]}>
          <Outlet />
        </AppErrorBoundary>
      </AppLayout>
    </MeProvider>
  );
}
