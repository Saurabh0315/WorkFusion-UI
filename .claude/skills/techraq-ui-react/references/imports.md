# Imports

Three styles, all public and all the same components (decision 0019):

```ts
import { AppButton } from "@techraq/ui-react/button"; // a control's own entry
import { AppDatePicker, AppTextBox } from "@techraq/ui-react/inputs"; // an area
import { AppButton, AppTable, UiProvider } from "@techraq/ui-react"; // the root
```

With a tree-shaking production build the app ships the same code from each (the package is
unbundled), so choose by readability, as the README's "Importing" says:

- **The root** for apps (the usual case): one import line, every name.
- **An area** when a module works with one family and the narrower completions help, or when a
  tool without tree-shaking (a test runner, a dev server's dependency pre-bundling) loads the
  package: an area reaches only its own modules.
- **A control's entry** for a micro-frontend or a page that uses one or two controls, and in
  docs and examples that show where a control comes from (its page in
  `<pkg>/docs/api/components/<Name>.md` starts with the import line).

If the repo already has a convention (EMS imports the root), follow it, and do not mix styles
within one file.

| Area                                                     | Holds                                                                                                                                                               |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/layout`                                                | `AppLayout` (only here), page header and container, panels, stack, grid, text, key-value, timeline, badges, avatars, accordion, collapsible, toolbar, divider, list |
| `/inputs`                                                | buttons and every value control: text, select, autocomplete, date and time, slider, file, listbox, tree view                                                        |
| `/forms`                                                 | `useAppForm`, `AppForm`, fields and sections, `DynamicForm`, server-error helpers, the unsaved-changes guard                                                        |
| `/table`                                                 | `AppTable`, `AppTableToolbar`, `AppExportButtons`, `useFilterDraft`, pagination                                                                                     |
| `/table-features`                                        | `tableSelection`, `tableRowActions`, `tableColumns`, `useTableExport` …                                                                                             |
| `/table-export`                                          | `useTableExport`, `tableExport` only (a control entry: no other table feature)                                                                                      |
| `/saved-views`                                           | `useSavedViews`, `savedViewState`, `matchesSavedView` (also in `/table`)                                                                                            |
| `/app-shell`                                             | `AppLayout` and its prop types (`NavItem`, `AppLayoutUser`, `BreadcrumbItem` ...), without the rest of `/layout`                                                    |
| `/focus`, `/define-theme`, `/services`, `/relative-time` | small helper entries: `focusPageHeading` and `focusById`; `defineTheme`; `useUiServices`; `useUiRelativeTime` (each also in its area entry)                         |
| `/tailwind-scale.css`                                    | the opt-out from the theme's type and radius remap (CSS `@import` after `theme.css`, `setup.md`)                                                                    |
| `/charts`, `/chart-features`                             | every chart; `chartZoom`, `chartExport` …                                                                                                                           |
| `/overlays`                                              | dialogs, drawer, popover, tooltip, menus, backdrop                                                                                                                  |
| `/conversation`                                          | `AppConversation`, `AppConversationComposer` and the message types (a control entry)                                                                                |
| `/navigation`                                            | nav, nav tabs, tabs, breadcrumb, link, stepper, `focusPageHeading`                                                                                                  |
| `/feedback`                                              | alerts, `toast`, spinner, loading, error and empty states, skeletons, progress, live region                                                                         |
| `/theme`                                                 | `defineTheme`, `presets`, `themeToCss`, `useThemeMode`                                                                                                              |
| `/i18n`                                                  | `UiMessages`, `enMessages`, `useUiLocale`, `useUiMessages`, `plural`, `formatList`                                                                                  |
| `/provider`                                              | `UiProvider`, `registerAdapter`, `UiServices` and the service types                                                                                                 |
| `/utils`                                                 | `FormatDataType`, formatters, `useUiTime`, time and date-range helpers                                                                                              |
| `/theme.css`                                             | the stylesheet (CSS `@import` only)                                                                                                                                 |

Control entries are kebab-case names of the component without `App`: `/text-box`,
`/multi-select`, `/date-range-picker`, `/line-chart`, `/dialog` (dialog, form dialog and confirm
dialog), `/confirm` (`useConfirm`), `/error-boundary` (`AppErrorBoundary`), `/toaster`
(`toast`), `/dialog-form`, `/field-array`. The full list is the `exports` map
of `<pkg>/package.json`; a name that is not exported there does not exist.

Never import:

- `@techraq/ui-react/dist/...`, `@techraq/ui-react/src/...` or any path not in `exports` (deep
  imports break on every release).
- `@techraq/ui-react/mui` or `/fluent` in screens: only inside `registerAdapter(...)`'s dynamic
  import (`setup.md`).
- `@techraq/ui-react/testing` or `/testing/playwright` outside test files: they are for the app's
  Vitest or Jest and Playwright tests only (`setup.md`, "Tests in the app").
- MUI, Radix, react-select or Fluent components to "complete" a library control: use the library
  control, or ask for what is missing.

Hooks and helpers (`usePageTitle`, `useReorder`, `createLogStore` ...) have no component page: `docs/api/hooks.md` lists each with its import line and summary.
