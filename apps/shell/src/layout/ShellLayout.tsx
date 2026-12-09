import { useQuery } from "@tanstack/react-query";
import { AppBadge, AppErrorBoundary, AppErrorState, AppLayout, AppList, AppLoadingState, AppNotificationBell, AppPopover, AppSearchInput, AppTopProgressBar, type AppListItem, type NavGroup } from "@techraq/ui-react";
import { api, clearMe, setMe, useAppDispatch, useAppSelector, type Me, type ModuleManifest, type ModuleNavItem } from "@techraq-platform/platform";
import { useIsFetching } from "@tanstack/react-query";
import { useEffect } from "react";
import { Bell, Home, LayoutGrid, LogOut, Search, SlidersHorizontal, UserRound } from "lucide-react";
import { useState } from "react";
import { Outlet, useLocation, useNavigation } from "react-router";
import { modules } from "../modules";
import { useAuthSession } from "./session";

/** Static for now; replace with the notifications API when it exists. */
const notifications: AppListItem[] = [
  { id: "n1", label: "Timesheet due Friday", description: "1.5 h left to log this week", meta: "5 min ago", unread: true },
  { id: "n2", label: "Leave request approved", description: "EL on 14 Dec was approved by your manager", meta: "1 h ago", unread: true },
  { id: "n3", label: "New task assigned", description: "TR-221 Unit tests for timesheet API", meta: "Yesterday", unread: true },
];

const logo = (
  <span className="flex flex-col leading-tight">
    <span className="flex items-center gap-2 text-title font-semibold">
      <LayoutGrid aria-hidden="true" />
      WorkFusion
    </span>
    <span className="text-xs tracking-widest text-(--tr-sidebar-text-muted)">ONE PLATFORM</span>
  </span>
);

const searchPlaceholder = "Search people, projects, assets…";

/** The top bar's search: a box from tablet width up; on a phone an icon button that opens it in a popover. */
function TopBarSearch() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className="hidden md:block">
        <AppSearchInput label="Search" hideLabel placeholder={searchPlaceholder} width="md" />
      </div>
      <div className="md:hidden">
        <AppPopover open={open} onOpenChange={setOpen} title="Search" triggerLabel="Search" triggerIconOnly triggerIcon={<Search aria-hidden="true" />} width={288}>
          <AppSearchInput label="Search" hideLabel placeholder={searchPlaceholder} />
        </AppPopover>
      </div>
    </>
  );
}

function joinPath(base: string, path: string) {
  return path ? `${base}/${path}` : base;
}

function buildNav(me: Me, pathname: string): NavGroup[] {
  const visibleModules = modules.filter((m) => me.permissions.includes(m.requires));
  const allowed = (item: ModuleNavItem) => item.requires === undefined || me.permissions.includes(item.requires);
  const toItem = (m: ModuleManifest, item: ModuleNavItem) => {
    const href = joinPath(m.basePath, item.path);
    const Icon = item.icon ?? LayoutGrid;
    return {
      id: item.id,
      label: item.label,
      href,
      icon: <Icon aria-hidden="true" />,
      current: item.path === "" ? pathname === m.basePath : pathname === href || pathname.startsWith(`${href}/`),
    };
  };
  // Pinned items (a module's Dashboard) sit under Home; the rest sit under their module's heading.
  const pinned = visibleModules.flatMap((m) => m.nav.filter((item) => item.pinned && allowed(item)).map((item) => toItem(m, item)));
  return [
    { id: "home", items: [{ id: "home", label: "Home", href: "/", current: pathname === "/", icon: <Home aria-hidden="true" /> }, ...pinned] },
    ...visibleModules
      .map<NavGroup>((m) => ({
        id: m.id,
        label: m.label,
        collapsible: true,
        defaultOpen: true,
        items: m.nav.filter((item) => !item.pinned && allowed(item)).map((item) => toItem(m, item)),
      }))
      .filter((group) => group.items.length > 0),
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
  const dispatch = useAppDispatch();
  const stored = useAppSelector((state) => state.auth.me);
  const me = useQuery({ queryKey: ["infra-me"], queryFn: ({ signal }) => api.get<Me>("/infra/me", signal), staleTime: 5 * 60_000 });

  // The signed-in user lives in the Redux store, so every module reads it with useMe().
  useEffect(() => {
    if (me.data) dispatch(setMe(me.data));
  }, [me.data, dispatch]);

  if (me.isError) return <AppErrorState error={me.error} onRetry={() => void me.refetch()} title="Couldn't load your access" />;
  if (me.isPending || !stored) return <AppLoadingState label="Signing you in" />;
  const user = stored;

  const initials = user.displayName.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();

  return (
      <AppLayout
        logo={logo}
        logoAlt="TechRaq One Platform"
        logoHref="/"
        navLabel="Main navigation"
        navSections={buildNav(user, location.pathname)}
        breadcrumb={breadcrumb(location.pathname)}
        stickyTopBar
        topBarActions={
          <>
            <TopBarSearch />
            {/* The role is informational: shown from laptop width up, where there is room. */}
            <div className="hidden lg:block">
              <AppBadge tone="info" icon={<UserRound aria-hidden="true" />}>
                {user.roles[0] ?? "Employee"}
              </AppBadge>
            </div>
          </>
        }
        notificationSlot={
          <AppNotificationBell count={notifications.filter((n) => n.unread).length}>
            <AppList label="Notifications" items={notifications} />
          </AppNotificationBell>
        }
        progress={<AppTopProgressBar active={navigation.state !== "idle" || fetching > 0} />}
        user={{ name: user.displayName, title: user.email, initials }}
        userMenuItems={[
          { id: "profile", label: "My profile", href: "/profile", icon: <UserRound aria-hidden="true" /> },
          { id: "settings", label: "Settings", href: "/settings", icon: <SlidersHorizontal aria-hidden="true" /> },
          { id: "notifications", label: "Notifications", href: "/notifications", icon: <Bell aria-hidden="true" /> },
          { id: "sign-out", label: "Sign out", icon: <LogOut aria-hidden="true" />, tone: "danger", onSelect: () => {
              dispatch(clearMe());
              session.signOut();
            } },
        ]}
        sidebarFooter={<span className="text-xs">TechRaq Platform · {session.mode === "dev" ? "Development sign-in" : "Entra ID"}</span>}
      >
        <AppErrorBoundary scope="page" resetKeys={[location.pathname]}>
          <Outlet />
        </AppErrorBoundary>
      </AppLayout>
  );
}
