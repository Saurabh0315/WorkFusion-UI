---
name: techraq-ui-react
description: How to build React UI with @techraq/ui-react, TechRaq's component library - app setup (UiProvider, services, theme.css), choosing components for a screen, tables and charts with opt-in features, forms with server validation errors, theming with tokens, translated text and locale, time zones, accessibility, imports, upgrades, and migrating EMS screens off components/ems. Use it whenever code imports @techraq/ui-react or "components/ems", package.json lists @techraq/ui-react, or the user asks to build, change, review or fix UI (a page, screen, table, chart, form, dialog, theme, translation) in a TechRaq app, even when the library is not named.
---

# @techraq/ui-react

TechRaq's React component library (these notes: version 0.5.0, the next release, not yet published (last published: 0.4.0)). One component contract,
rendered by a Tailwind adapter (default) or optional MUI and Fluent adapters, accessible by
default, themed through `--tr-*` tokens, its own text in `UiMessages`.

`<pkg>` below is the installed package: `node_modules/@techraq/ui-react` in the app's package
folder (in a monorepo, the folder whose `package.json` lists it; EMS: `src/frontend/Ems.Web/`).
If `<pkg>/package.json` has a different version than above (a prerelease of it, such as
`0.5.0-ems.3`, counts as the same), trust `<pkg>/docs/api/` over these notes.

## How to work

1. **Read the guide for the task** from the table below before writing code (several tasks,
   several guides). They hold the patterns and the mistakes that compile but are wrong.
2. **Look up every component you use** in `<pkg>/docs/api/components/<Name>.md`: its import line,
   every prop with type and default, which are required. Use only props listed there. Names differ
   from MUI, shadcn and the HTML attributes (`ariaLabel`, `onValueChange`, `variant`, `tone`,
   `inputType`), so do not guess. To choose a component, scan `<pkg>/docs/api/llms.txt` (one line
   per component). Non-component exports (feature functions, hooks, helpers) are typed in
   `<pkg>/dist/**/*.d.ts`: `grep -rn "export declare function tableExport" <pkg>/dist`.
3. **Fit the app.** Reuse its provider, router, API client, query library, i18n and file layout;
   the rules below are constraints on top of its conventions, not a reason to rewrite them.
   When the app's plumbing defeats a library behaviour (an API error class that nests problem
   details, a provider without the service the feature needs), fix it once at its source, keep
   the change additive, and say so in your summary.
4. **Check** with the list at the end, and run the app's typecheck when you can.

## Customize before you ask for a component

Before reporting that a component is missing, check that no existing control does the job through
customization: props, tokens (`--tr-*`), slots and render functions (`cell`, `renderCard`, `icon`,
`media`), `features`, `defineTheme` overrides, the `UiProvider` `csp` option, or composition of
what exists. Look in `<pkg>/docs/api/components/<Name>.md` for the component nearest to the need,
then in `references/recipes.md`, which turns the usual needs (a plain panel, a neutral sidebar, a
settings page, a save bar, a copy button, a diff ...) into short examples. Standards come first
(WCAG 2.2 AA, the APG pattern of the widget), and a change to a default look is always an opt-in
(a prop, a variant or a token), never a different default. A gap report that survives this check
names the standard the missing piece serves (a WCAG criterion, an APG pattern) and the
customization already tried.

## Rules

- **Import only public entries.** Three styles, all supported and all shipping the same code in a tree-shaking build (decision 0019): the root `@techraq/ui-react` for apps (the usual case: one import line, every name), an area (`@techraq/ui-react/inputs`, `@techraq/ui-react/table`) when a module works with one family or a tool without tree-shaking (a test runner, a dev server's pre-bundling) loads the package, and a control entry (`@techraq/ui-react/button`, the import line on the component's page) for a page that uses one or two controls. Follow the app's existing convention and do not mix styles within one file. Never import from `@techraq/ui-react/dist/...` or the library's `src/`. The MUI and Fluent adapters come only from `@techraq/ui-react/mui` and `@techraq/ui-react/fluent`, inside `registerAdapter`.
- **Set up once.** Import `@techraq/ui-react/theme.css` in the app's main stylesheet and tell Tailwind which library files to scan: in a Vite app, the plugin `techraqSources()` from `@techraq/ui-react/vite` with `@import "virtual:techraq-sources.css"` (only the components the app imports); with another bundler, `@import "@techraq/ui-react/sources/<entry>.css"` for each entry the app uses; an `@source` line over the package's whole `dist` only as a last resort. Note that `theme.css` maps Tailwind's `text-xs` ... `text-2xl` and `rounded-sm` ... `rounded-xl` onto the theme's tokens for the whole app (with the default theme `text-xl` is 22 px and `rounded-md` 8 px; README "Set up"). Wrap the app in one `UiProvider` inside the router (`adapter`, `fallback`, `renderError`; optional theme, locale, messages, services), with stable (memoised) objects.
- **Tokens, not colours.** Style with the theme's tokens and the Tailwind names mapped onto them (`bg-primary`, `text-muted-foreground`, the `--tr-*` variables); change the brand with `defineTheme` or a preset, the only place colour values are written. No hex values, `rgb()`/`hsl()`, Tailwind palette classes (`text-white`, `bg-blue-600`) or pixel font sizes (`text-[13px]`).
- **Layout through components.** Library components take no `className`, `style` or `sx`: arrange them with `AppStack`, `AppGrid`, `AppPanel`, `AppActionsBar` and `AppFormField`, and pass icons as `lucide-react` elements. The app's own elements may use Tailwind utilities with token colours.
- **The library's text is `UiMessages`.** Every string a component shows or announces is a message key: translate or reword it through `UiProvider`'s `locale` and `messages`, never by wrapping a component to replace its text. The app's own words go in props (`label`, `title`, `ariaLabel`): labels are required, never left to a placeholder.
- **Features are opt-in.** Heavy table and chart features are passed in the component's `features` prop, each made by a function from `@techraq/ui-react/table-features` or `@techraq/ui-react/chart-features` that carries its own options (`tableColumns({ resizing: true })`, `chartZoom()`). A feature's options are never top-level props, and an unused feature is not bundled.
- **Inject app behaviour through `UiServices`.** Routing (`linkComponent`, `useNavigationBlocker`, `useSignInHref`), toasts (`toast`), the time zone (`timeZone`) and the clock (`now`) go in `UiProvider`'s `services`. Do not hard-wire a router, a toast library or `new Date()` into components; pass `href` and let the injected link render it.
- **Time.** Instants are UTC ISO strings, shown in the provider's time zone; date-only values are calendar dates (`2026-03-14`), never converted through a zone.
- **Accessibility is built in; keep it.** Give every control its label (or `ariaLabel` for icon-only buttons), keep focus and keyboard behaviour as the component provides it, and do not add `role` or `aria-*` attributes the component already sets.
- **Adapters.** Code against the props in the reference, never against one adapter's markup or class names: Tailwind is complete, and MUI and Fluent fall back to the Tailwind control where they have none.


## Guides

| Task                                                                                                                             | Read                               |
| -------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| New app, provider, services (router link, toasts, blocker, sign-in, time zone), CSS, adapters, test setup                        | `references/setup.md`              |
| A page or screen: layout, choosing components, loading / empty / error states, recipes (drawer edit, confirm vs undo, dashboard) | `references/screens.md`            |
| A table: columns, client or server paging, toolbar, filters in the URL, export, selection, row actions, grids                    | `references/tables.md`             |
| A chart, KPI tiles, a dashboard; chart features (zoom, export, annotations)                                                      | `references/charts.md`             |
| A form: validation, server errors (problem details), unsaved changes, dialog forms, field arrays, wizard, DynamicForm            | `references/forms.md`              |
| Brand colours, fonts, radius, density, dark mode, styling the app's own markup                                                   | `references/theming.md`            |
| Languages, translating the library's text, number and date formats, right-to-left                                                | `references/text-and-locale.md`    |
| Timestamps, time zones, date-only values, date pickers, date ranges for APIs                                                     | `references/time.md`               |
| Labels, focus, announcements, keyboard, axe and tests                                                                            | `references/accessibility.md`      |
| Looking for a way to do something before asking for a component: customization recipes (theme, layout, forms, tables, display)   | `references/recipes.md`            |
| Which entry to import from                                                                                                       | `references/imports.md`            |
| Moving to a newer version of the library                                                                                         | `references/upgrading.md`          |
| Moving EMS code from `components/ems` to the library                                                                             | `references/migrating-from-ems.md` |

## Before you finish

- [ ] Every import is `@techraq/ui-react` or a subpath in `<pkg>/package.json` `exports`; one style
      per file (the root unless the app's convention differs, `references/imports.md`); `/mui` and `/fluent` only inside `registerAdapter`.
- [ ] Every prop exists on the component's page; required props are given (`label`, also on
      tables, `id`, `getRowId`, `title` on charts, `name` where required); no deprecated props
      (marked **Deprecated.** on the page).
- [ ] No hex / `rgb()` / palette classes (`bg-blue-600`, `text-white`) / `text-[13px]` in UI code;
      colours only in `defineTheme` input; no `className` or `style` on library components.
- [ ] Table and chart options sit inside their feature functions in `features`; the set of kinds
      never changes while mounted.
- [ ] Instants stay UTC ISO strings and are shown through `format`, `useUiTime` or a component;
      date-only values are never passed through `new Date()`.
- [ ] Routing through `href` and the injected link, toasts through `toast`, "now" through the
      clock service; nothing hard-wired.
- [ ] The library's own words changed only through `UiProvider` `messages` and `locale`; the
      app's words through the app's i18n.
- [ ] Names for icon-only buttons, rows, tables and charts; the four data states (loading, error,
      empty, content); focus handled after navigation and removals.
