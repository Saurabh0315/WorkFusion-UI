import { useMemo, type ReactNode } from "react";
import { Link, useBlocker } from "react-router";
import { UiProvider, type UiLinkComponent, type UiNavigationBlocker, type UiServices } from "@techraq/ui-react";
import { AppToastContainer, toastService, useAppSelector } from "@techraq-platform/platform";
import { buildTheme } from "../theme";

/** Every href the library renders (nav, AppButton href, table links, breadcrumbs) goes through the router. */
const RouterLink: UiLinkComponent = ({ href, children, ...rest }) => (
  <Link to={href} {...rest}>
    {children}
  </Link>
);

const routerServices: Pick<UiServices, "linkComponent" | "useNavigationBlocker" | "useSignInHref" | "documentTitle"> = {
  linkComponent: RouterLink,
  useNavigationBlocker(when): UiNavigationBlocker {
    const blocker = useBlocker(when);
    return {
      isBlocked: blocker.state === "blocked",
      proceed: () => blocker.state === "blocked" && blocker.proceed(),
      reset: () => blocker.state === "blocked" && blocker.reset(),
    };
  },
  useSignInHref() {
    return "/";
  },
  documentTitle: (title: string) => `${title} · TechRaq Platform`,
};

/** One UiProvider for the whole app, inside the router. Every module renders under it. */
export function AppUiProvider({ children, timeZone }: { children: ReactNode; timeZone?: string }) {
  // The theme follows the person's choices from Settings (Redux theme slice).
  const prefs = useAppSelector((state) => state.theme);
  const theme = useMemo(() => buildTheme(prefs), [prefs]);
  const services = useMemo<Partial<UiServices>>(() => ({ ...routerServices, toast: toastService, ...(timeZone ? { timeZone } : {}) }), [timeZone]);
  return (
    <UiProvider adapter="tailwind" theme={theme} locale="en-IN" currency="INR" services={services} fallback={null} renderError={() => null}>
      {children}
      <AppToastContainer />
    </UiProvider>
  );
}
