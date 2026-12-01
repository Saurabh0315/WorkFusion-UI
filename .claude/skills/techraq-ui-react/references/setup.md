# Setting up an app

Everything here happens once per app. If the app already has a `UiProvider`, read this only to
check it, then change the existing one rather than adding a second.

## 1. Install

The package is on the TRCollection **Libs** Azure Artifacts feed. The app's `.npmrc` gets the
scope line (never a token):

```ini
@techraq:registry=https://devops.techraq.com/TRCollection/_packaging/Libs/npm/registry/
```

Authenticate with `npx vsts-npm-auth -config .npmrc` (Windows, writes the user `~/.npmrc`) or the
`npmAuthenticate@0` task in Azure Pipelines. Then `pnpm add @techraq/ui-react` plus the peers the
app does not have yet: `react` and `react-dom` ^19.2, `tailwindcss` ^4.3 (and `@tailwindcss/vite`
for Vite), `radix-ui`, `lucide-react`, `@tanstack/react-table`, `react-hook-form`,
`@hookform/resolvers`, `zod` ^4, `date-fns` ^4. All are required even if the app has no forms or
tables. The exact ranges are `peerDependencies` in `<pkg>/package.json`. The MUI and Fluent peers
are optional and only needed for those adapters.

In Vite, add `resolve: { dedupe: ["react", "react-dom"] }` so the library and the app share one
React.

## 2. Styles

The app's Tailwind must generate the classes the library's components use, so the main
stylesheet (the one with `@import "tailwindcss"`) imports the theme and tells Tailwind which
library files to scan. Without that the components render unstyled. Pick the first that fits:

1. **A Vite app (`vite` or Vite+ `vp`): the plugin.** It lists only the files of the components
   the app imports (about 45 kB less raw CSS than scanning all of `dist`):

   ```ts
   // vite.config.ts
   import tailwindcss from "@tailwindcss/vite";
   import react from "@vitejs/plugin-react";
   import { techraqSources } from "@techraq/ui-react/vite";
   import { defineConfig } from "vite"; // or "vite-plus"

   export default defineConfig({
     plugins: [react(), techraqSources(), tailwindcss()],
   });
   ```

   ```css
   @import "tailwindcss";
   @import "@techraq/ui-react/theme.css";
   @import "virtual:techraq-sources.css";
   ```

   It needs no options and follows the app's imports (root or any entry) in `vite dev` and
   `vite build`. `dirs` sets the folders it reads (default: Vite's root; add a workspace package
   that imports the library); `exclude` the files it skips (default: tests, `__tests__`,
   `__mocks__`).

2. **Another bundler: one source list per entry the app uses.** No `node_modules` path needed:

   ```css
   @import "tailwindcss";
   @import "@techraq/ui-react/theme.css";
   @import "@techraq/ui-react/sources/provider.css"; /* UiProvider and its toaster: always */
   @import "@techraq/ui-react/sources/button.css";
   @import "@techraq/ui-react/sources/table.css";
   ```

   The names are the entries' (`imports.md`): an area (`table`, `inputs`, `charts`), a control
   (`button`, `date-picker`), `provider`, `index` for everything, `mui` or `fluent`. Pick lists by
   the components the app renders, whichever entry it imports them from, and add a list with a
   component's first import: a component left out renders unstyled.

3. **Last resort: `@source` over all of `dist`.** Generates every component's classes, used or
   not:

   ```css
   @import "tailwindcss";
   @import "@techraq/ui-react/theme.css";
   @source "../node_modules/@techraq/ui-react/dist";
   ```

   The path is **relative to this CSS file**: from `src/index.css` it is `../node_modules/...`,
   from `src/styles/app.css` `../../node_modules/...`.

- An app with its own token CSS (`themeToCss(theme)` written at build time) imports
  `@techraq/ui-react/theme-base.css` instead of `theme.css` (the same file without the default
  preset's values; `theming.md`).
- `theme.css` declares every `--tr-*` token in light and dark, maps Tailwind's colour names onto
  them (`bg-primary`, `text-muted-foreground`, `border-border`), and adds the base layer. Remove
  any copy of those variables the app had (an EMS `index.css` has them) so they do not fight.
- **`theme.css` also remaps Tailwind's type and radius scale** for the whole app, the app's own
  markup included: these utilities read the theme's tokens, so they follow `defineTheme`'s font
  scale and radius. Values with the default theme (size / line height):

  | Utility      | Token                     | Default theme | Tailwind's own |
  | ------------ | ------------------------- | ------------- | -------------- |
  | `text-xs`    | `--tr-font-size-caption`  | 12 / 16 px    | 12 / 16 px     |
  | `text-sm`    | `--tr-font-size-body`     | 14 / 20 px    | 14 / 20 px     |
  | `text-base`  | `--tr-font-size-subtitle` | 16 / 24 px    | 16 / 24 px     |
  | `text-lg`    | `--tr-font-size-title`    | 18 / 26 px    | 18 / 28 px     |
  | `text-xl`    | `--tr-font-size-heading`  | 22 / 28 px    | 20 / 28 px     |
  | `text-2xl`   | `--tr-font-size-display`  | 28 / 36 px    | 24 / 32 px     |
  | `rounded-sm` | `--tr-radius-sm`          | 4 px          | 4 px           |
  | `rounded-md` | `--tr-radius`             | 8 px          | 6 px           |
  | `rounded-lg` | `--tr-radius`             | 8 px          | 8 px           |
  | `rounded-xl` | `--tr-radius-lg`          | 12 px         | 12 px          |

  So `rounded-md` and `rounded-lg` are the same, and an app adopting the library sees its own
  `text-xl`, `text-2xl`, `text-lg` and `rounded-md` change. `text-3xl` and up, `rounded-2xl` and
  up keep Tailwind's values; `shadow-xs` ... `shadow-xl` and `ease-in` / `ease-out` /
  `ease-in-out` read the elevation and easing tokens. For the theme's own steps prefer the named
  utilities (`text-caption`, `text-label`, `text-body`, `text-title`, `text-heading`,
  `text-display`, which also set the weight). **Opt-out:** an app whose own screens rely on
  Tailwind's sizes imports `@techraq/ui-react/tailwind-scale.css` after the theme
  (`@import "@techraq/ui-react/theme.css"; @import "@techraq/ui-react/tailwind-scale.css";`),
  which puts Tailwind's values back for these ten utilities. The library's components use the
  same names, so they follow too (with the default theme: `text-xl` 20 px, `text-2xl` 24 px,
  `rounded-md` 6 px), and `fontScale` no longer reaches them; the named ramp utilities and the
  `--tr-*` tokens are unchanged.

- Dark mode: `data-theme="dark"` on `<html>`, or nothing to follow the OS. `useThemeMode()` (from
  `@techraq/ui-react/theme`) reads and sets it. To keep the user's choice without a light flash
  on load, give `useThemeMode({ storageKey })` a key and inline `themeModeScript({ storageKey })`
  in `index.html`'s `<head>` (`theming.md`, "Dark mode").

## 3. The provider

One `UiProvider` around the whole app, **inside the router** (its services use router hooks).
`adapter`, `fallback` and `renderError` are required props.

```tsx
// src/ui/AppUiProvider.tsx
import { useMemo, type ReactNode } from "react";
import { Link, useBlocker } from "react-router";
import {
  UiProvider,
  type UiLinkComponent,
  type UiNavigationBlocker,
  type UiServices,
} from "@techraq/ui-react/provider";
import { presets } from "@techraq/ui-react/theme";

// Every href the library renders (nav items, AppButton href, AppLink, table link cells,
// breadcrumbs) goes through this component.
const RouterLink: UiLinkComponent = ({ href, children, ...rest }) => (
  <Link to={href} {...rest}>
    {children}
  </Link>
);

// `useNavigationBlocker` and `useSignInHref` are hooks the library calls, handed over as values.
// Write them as methods of a module-level object: React lint (`react/hooks`) flags a hook
// identifier used as a value (`{ useNavigationBlocker }`) but not a method (checked with this
// library's own lint config). The object is created once, so the functions are stable.
const appServices: Pick<UiServices, "linkComponent" | "useNavigationBlocker" | "useSignInHref"> = {
  linkComponent: RouterLink,
  // Called as a hook by AppForm guardUnsavedChanges and useUnsavedChangesGuard.
  useNavigationBlocker(when): UiNavigationBlocker {
    const blocker = useBlocker(when);
    return {
      isBlocked: blocker.state === "blocked",
      proceed: () => blocker.state === "blocked" && blocker.proceed(),
      reset: () => blocker.state === "blocked" && blocker.reset(),
    };
  },
  // Where AppErrorState's "Sign in" goes after a 401.
  useSignInHref() {
    return `/login?returnTo=${encodeURIComponent(location.pathname)}`;
  },
};

export function AppUiProvider({
  children,
  timeZone,
}: {
  children: ReactNode;
  timeZone?: string | null;
}) {
  const services = useMemo<Partial<UiServices>>(
    () => ({
      ...appServices,
      // `timeZone: undefined` is also fine (the provider skips undefined values and keeps the
      // default); the conditional spread keeps the object valid under exactOptionalPropertyTypes.
      ...(timeZone ? { timeZone } : {}),
    }),
    [timeZone],
  );
  return (
    <UiProvider
      adapter="tailwind"
      services={services}
      theme={presets.navy} // optional; without it theme.css's default theme applies
      fallback={null} // shown while a lazy adapter loads: plain elements only
      renderError={() => null} // shown if that chunk fails: plain elements only
    >
      {children}
    </UiProvider>
  );
}
```

- **Stable objects.** `services`, `theme` and `messages` must not be rebuilt every render: define
  them at module level or memoise them.
- **Services** (`UiServices`, every one optional). A service left out, or set to `undefined`
  (`{ timeZone: maybeZone }`), keeps the default: the provider skips `undefined` values when it
  merges `services` over its defaults. The two hook services (`useNavigationBlocker`,
  `useSignInHref`) are passed as methods of a module-level object (see above) so React lint
  does not flag a hook used as a value.
  - `linkComponent`: the router's link. Library components never take a router `Link` element;
    you pass `href` strings and this component renders them.
  - `toast`: leave it out to use the library's toaster, which `UiProvider` mounts once. Call
    `toast.success("Saved")` / `toast.error(...)` from `@techraq/ui-react/toaster` anywhere, even
    outside React. Pass `toast` only when the app already has a toast host (sonner etc.); `toast()`
    then goes to it too (give it `loading`, `promise` and `dismiss` for those calls).
  - `timeZone`: the IANA zone instants are shown in (the user's profile zone, a site's zone).
    Default: the browser's. See `time.md`.
  - `now`: the clock. Default `() => new Date()`; tests and demos pass a fixed clock.
  - `useNavigationBlocker(when)`: the unsaved-changes guard (React Router `useBlocker`, TanStack
    Router `useBlocker`); without it the guard only covers page unloads.
  - `useSignInHref()`: the "Sign in" link of a 401 `AppErrorState`; without it there is no button.
  - `reportError(error, info)`: sends what `AppErrorBoundary` catches to the app's monitoring
    (Sentry, Application Insights); `info` has the `scope`, the component stack and `staleChunk`.
    Without it nothing is reported.
- **TanStack Router** (EMS): its `Link` takes `to`; build the link adapter the same way, and its
  `useBlocker({ shouldBlockFn, withResolver: true })` gives `status`, `proceed` and `reset` for the
  blocker. Keep an existing adapter if the app has one.
- `fallback` and `renderError` render outside the provider, so they must not use library
  components (those throw "must be rendered inside <UiProvider>").
- `locale` and `messages` (translations) are in `text-and-locale.md`; `theme` in `theming.md`.

## 4. Optional adapters

Tailwind is the default and needs nothing. To offer MUI or Fluent, register them lazily once at
start-up, so their packages are a separate chunk, then pass `adapter="mui"` / `"fluent"`:

```ts
import { registerAdapter } from "@techraq/ui-react/provider";

registerAdapter("mui", () => import("@techraq/ui-react/mui").then((m) => m.muiAdapter));
registerAdapter("fluent", () => import("@techraq/ui-react/fluent").then((m) => m.fluentAdapter));
// Strict CSP: m.createMuiAdapter({ nonce }) / m.createFluentAdapter({ nonce })
```

An app that shows only a few MUI (or Fluent) controls loads just those slots: `loadMuiAdapter({ slots })`
and `loadFluentAdapter({ slots })` import each listed slot as its own chunk, and every slot left out
renders its Tailwind implementation (typed names; an unknown name throws; `slots: []` loads none;
omit `slots` for all of them, the same adapter as `muiAdapter`):

```ts
registerAdapter("mui", () =>
  import("@techraq/ui-react/mui").then((m) =>
    m.loadMuiAdapter({ nonce, slots: ["Layout", "Button", "TextBox"] }),
  ),
);
```

Use it when the first page needs a small part of the adapter; an app that uses most slots ships
more with it than with `muiAdapter`. The saving needs a bundler that tree-shakes the namespace of a
dynamic `import()` (Rolldown and Vite do; webpack may need `/* webpackExports: ["loadMuiAdapter"] */`).
Calling `registerAdapter` again for a name with another source replaces it for the next provider; a
provider that holds an adapter for the name, or is waiting for one, keeps that one until its
`adapter` prop changes. `useAdapterInfo().fallbackSlots` lists every slot
(core or extended) the active adapter leaves to Tailwind.

Under a CSP without `'unsafe-inline'` in `style-src` (static `'self'` or a nonce), pass
`csp={{ inlineStyles: "blocked" }}` to `UiProvider`: a modal's scroll lock (Radix) then puts its
rules in an adopted stylesheet instead of inserting a `<style>`, so the policy reports nothing and
the page still cannot scroll under a dialog. Do not patch `document.head` or allow the report in
e2e tests. MUI needs `createMuiAdapter({ nonce })` (a nonce policy); behind a static header use
`createFluentAdapter({ styles: "adopted" })`, whose `FluentProvider` theme `<style>` is still
reported once per page load (README "The Fluent adapter" and "Known limits": `FluentProvider`
makes that empty element itself and no option removes it). If the server can send a nonce, pass it
as well (`createFluentAdapter({ styles: "adopted", nonce })`, `style-src 'nonce-…'`): the element
carries it and nothing is reported. Otherwise allow only that one report in an e2e collector
(an inline `<style>` whose id starts with `fui-FluentProvider`).

Under a strict CSP (no `'unsafe-eval'` in `script-src`), zod 4 probes `new Function("")` when the
first schema is parsed and the browser reports a violation. Turn the probe off once, in the app's
entry module before any schema is created: `import { z } from "zod"; z.config({ jitless: true });`
(zod then uses its interpreter; behaviour is the same).

A page whose policy allows no inline script (`script-src 'self'`, no nonce or hash) cannot inline
the pre-paint colour-mode script (`theming.md`, "Dark mode"). Write it as a file at build time and
load it as a classic script (no `async` or `defer`) in `<head>`, so a stored dark mode still never
flashes light:

```sh
techraq-ui-theme boot --storage-key app-theme --out public/theme-boot.js   # add --check in CI
```

```html
<script src="/theme-boot.js"></script>
```

`--check` exits 1 when the file is missing or was written for another key. The brand font
(`defineTheme({ fontSans })`) names a font only: bundle the file with an `@font-face` the app
serves itself and allow `font-src 'self'`. In short, a strict CSP needs `csp`, an adapter option
for MUI or Fluent, `z.config({ jitless: true })`, the boot file and a bundled font.

Under a Content-Security-Policy, `AppImageEditor` also needs `blob:` in `img-src` (it shows the
chosen file through an object URL).

`@techraq/ui-react/mui` and `/fluent` are imported only here, never by screens. Switching adapters
remounts everything under the provider. Write screens against props, never against one adapter's
markup: a slot an adapter lacks renders the Tailwind control.

## 5. Tests in the app

Use `@techraq/ui-react/testing` (needs `@testing-library/react`; README "Testing your app"):
call `installDomStubs()` in the test setup file (the jsdom stubs the library needs), and render
with `renderWithUi(ui, { adapter, locale, timeZone, now })`, which wraps a `UiProvider` with
`createTestServices()`: a fixed clock (18 Sep 2026, 14:05 UTC unless `now`), UTC, toasts recorded
in `services.toasts`, link clicks in `services.navigations`, and `services.blocker.attempt()` to
try leaving a guarded form (inside `act()`). Do not write an own provider wrapper or stubs.

In Playwright, use `@techraq/ui-react/testing/playwright` (needs `@playwright/test`):
`fillDate(page, "Due", "2026-03-14", { locale })`, `pickOption(page, "Country", "Portugal")`
(`{ search }` for a searchable list), `pickMenuItem(page, "Actions", "Archive")`,
`tableRow(page, "Orders", "SO-1042")`, `waitForToast(page, "Saved")`. They go by role and name,
so one test runs on every adapter.

Find elements by role and name (`getByRole("button", { name: "Save" })`), not by class or DOM
shape: the markup differs between adapters.

## Checklist

- [ ] `.npmrc` scope line, no token; peers installed; React deduped.
- [ ] `tailwindcss` and `theme.css` imported, then the sources: `techraqSources()` with
      `virtual:techraq-sources.css` in Vite, else a `sources/<entry>.css` list per entry used; an
      `@source` over all of `dist` only as a last resort, its path correct from that file.
- [ ] One `UiProvider` inside the router, `adapter` + `fallback` + `renderError`, stable services.
- [ ] Router link, blocker and sign-in href injected; no second toaster mounted.
