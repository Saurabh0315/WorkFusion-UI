# WorkFusion UI – rules for AI assistants

All UI in this repo is built with `@techraq/ui-react`, installed from `vendor/*.tgz`. These rules apply to every task that adds, changes, reviews or fixes UI.

## Before writing any UI code

1. Read `.claude/skills/techraq-ui-react/SKILL.md`, then the guide in `.claude/skills/techraq-ui-react/references/` for the task:
   - a page or screen → `screens.md`
   - a table → `tables.md`
   - a form → `forms.md`
   - a chart or dashboard → `charts.md`
   - dates and times → `time.md`
   - colours, fonts, styling → `theming.md`
2. To choose a component, scan `node_modules/@techraq/ui-react/docs/api/llms.txt` (one line per component).
3. Look up every component you use in `node_modules/@techraq/ui-react/docs/api/components/<Name>.md`. Use only the props listed there, and give every required prop. Do not guess props from MUI, shadcn or HTML; the names differ (`ariaLabel`, `onValueChange`, `tone`, `inputType`). Hooks are in `node_modules/@techraq/ui-react/docs/api/hooks.md`.
4. Find an existing page in the same module and follow its structure (for example `packages/module-pm/src/pages/ProjectsPage.tsx` for a list page). Don't invent a new pattern when one exists.

## Never build what the library already has

- Do not create custom components, raw HTML controls (`<button>`, `<input>`, `<table>`, `<select>`) or add another UI package (MUI, shadcn, Radix directly, react-select, etc.) for something the library covers.
- If no component seems to fit, check `.claude/skills/techraq-ui-react/references/recipes.md` and the props of the nearest component for a customization (props, slots, render functions, `features`, tokens).
- If there is still no way, **stop and tell me** which need is not covered and what you tried. Do not write a workaround component.

## Rules (full version in `CONTRIBUTING.md`)

- **Imports:** library components come from the root `@techraq/ui-react`. Never import from `@techraq/ui-react/dist/...`. Use `import type` for types.
- **Layout:** arrange components with `AppPageContainer`, `AppPageHeader`, `AppStack`, `AppGrid`, `AppPanel` and `AppActionsBar`. Library components take no `className` or `style`.
- **Colours:** use theme tokens only. No hex values, `rgb()`/`hsl()`, palette classes (`bg-blue-600`, `text-white`) or pixel sizes (`text-[13px]`). Brand colours live only in `apps/shell/src/theme.ts`.
- **Labels:** every control, table (`label`) and chart (`title`) has a name. Icon-only buttons have `ariaLabel`. Icons are `lucide-react` elements with `aria-hidden="true"`.
- **Four data states** on every screen: loading, error (`error` + `onRetry`, or `AppErrorState`), empty (`emptyState` / `AppEmptyState`) and content.
- **Data:**
  - Lists are server-paged with `usePagedQuery` from `@techraq-platform/platform`, passed to `AppTable` as `server`.
  - Single resources use `useQuery` with `api.get`.
  - Changes use `useMutation` with `api.post`, then invalidate the affected query keys.
  - Query keys are named `<module>-<resource>`.
- **Forms:** `AppForm` / `useAppForm` with a `zod` schema. Server validation errors map onto fields automatically.
- **Tables and charts:** optional features go in the `features` prop through functions from `@techraq/ui-react/table-features` or `@techraq/ui-react/chart-features`, never as top-level props.
- **Navigation:** use `href` on `AppButton`, `AppLink` or a column's `getHref`. Don't use the router directly in components.
- **Actions:** confirm irreversible actions with `useConfirm()`. Report outcomes with `useUiToast()`.
- **Time:**
  - Instants are UTC ISO strings, shown in the user's zone.
  - Calendar dates (`yyyy-MM-dd`) never go through `new Date()`.
  - Today is `useUiTime().today()`.
- **Pages:**
  - Wrap each page in `<RequirePermission permission="...">`.
  - Register its route with `lazy` in the module's `src/index.ts`, adding a `nav` item with `requires` if it belongs in the sidebar.
  - Put API types in the module's `model.ts`.

## Before you finish

1. Go through the "Before you finish" checklist at the end of `.claude/skills/techraq-ui-react/SKILL.md`.
2. Run `npm run typecheck` (and `npm run build` for larger changes) and fix any errors.
3. In your summary, list the library components you used and anything you could not do with the library.
