# WorkFusion UI – instructions for GitHub Copilot

All UI in this repo is built with `@techraq/ui-react`, installed from `vendor/*.tgz`. Follow these rules for every UI change.

## Use the library's documentation, not memory

- To choose a component, read `node_modules/@techraq/ui-react/docs/api/llms.txt` (one line per component).
- Before using a component, read `node_modules/@techraq/ui-react/docs/api/components/<Name>.md`. Use only the props listed there, and give every required prop. Do not guess props from MUI, shadcn or HTML; the names differ (`ariaLabel`, `onValueChange`, `tone`, `inputType`). Hooks are in `node_modules/@techraq/ui-react/docs/api/hooks.md`.
- For how to build a screen, table, form or chart, read the matching guide in `.claude/skills/techraq-ui-react/references/` (`screens.md`, `tables.md`, `forms.md`, `charts.md`, `time.md`, `theming.md`). The overview is `.claude/skills/techraq-ui-react/SKILL.md`.
- Follow the structure of an existing page in the same module (for example `packages/module-pm/src/pages/ProjectsPage.tsx` for a list page).

## Never build what the library already has

- Do not write custom components, raw HTML controls (`<button>`, `<input>`, `<table>`, `<select>`) or suggest another UI package (MUI, shadcn, Radix directly, react-select, etc.) for something the library covers.
- If no component seems to fit, look for a customization in `.claude/skills/techraq-ui-react/references/recipes.md` and the nearest component's props.
- If there is still no way, say which need is not covered instead of writing a workaround.

## Rules (full version in `CONTRIBUTING.md`)

- **Imports:** library components come from the root `@techraq/ui-react`, never from `@techraq/ui-react/dist/...`. Use `import type` for types.
- **Layout:** use `AppPageContainer`, `AppPageHeader`, `AppStack`, `AppGrid`, `AppPanel`, `AppActionsBar`. Library components take no `className` or `style`.
- **Colours:** theme tokens only. No hex, `rgb()`/`hsl()`, palette classes (`bg-blue-600`, `text-white`) or pixel sizes (`text-[13px]`). Brand colours live only in `apps/shell/src/theme.ts`.
- **Labels:** every control, table (`label`) and chart (`title`) is labelled. Icon-only buttons have `ariaLabel`. Icons are `lucide-react` elements with `aria-hidden="true"`.
- **Four data states** on every screen: loading, error (`error` + `onRetry`, or `AppErrorState`), empty (`emptyState` / `AppEmptyState`), content.
- **Data:**
  - Lists use `usePagedQuery` from `@techraq-platform/platform`, passed to `AppTable` as `server`.
  - Single resources use `useQuery` with `api.get`.
  - Changes use `useMutation` with `api.post`, then invalidate query keys named `<module>-<resource>`.
- **Forms:** `AppForm` / `useAppForm` with a `zod` schema.
- **Tables and charts:** optional features go in `features` via `@techraq/ui-react/table-features` or `@techraq/ui-react/chart-features`, never as top-level props.
- **Navigation:** `href` on `AppButton`, `AppLink` or a column's `getHref`.
- **Actions:** confirm irreversible actions with `useConfirm()`. Report outcomes with `useUiToast()`.
- **Time:**
  - Instants are UTC ISO strings.
  - Calendar dates (`yyyy-MM-dd`) never go through `new Date()`.
  - Today is `useUiTime().today()`.
- **Pages:**
  - Wrap each page in `<RequirePermission permission="...">`.
  - Register it with `lazy` in the module's `src/index.ts`.
  - API types go in `model.ts`.

Code must pass `npm run typecheck` and `npm run build`.
