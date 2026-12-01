# Contributing to the TechRaq Platform Web

## Workflow

- Branch from `main` as `feature/<module>-<short-name>`, for example `feature/infra-assign-asset`.
- Each pull request must pass `npm run typecheck` and `npm run build` (CI runs both). Attach a screenshot for anything visible.
- If the change needs a new API endpoint or field, open the API pull request first and link the two.

## UI rules (from `@techraq/ui-react`)

The full guide is in `.claude/skills/techraq-ui-react/` (start with `SKILL.md`). Component props are documented in `node_modules/@techraq/ui-react/docs/api/components/<Name>.md`. The rules that matter most:

- **Build only with library components.** Arrange them with `AppStack`, `AppGrid`, `AppPanel` and `AppPageContainer`. Library components take no `className` or `style`.
- **Use tokens, never colours.** No hex values, no `bg-blue-600`, no `text-[13px]`. Brand colours live only in `apps/shell/src/theme.ts`.
- **Label everything.** Every control, table (`label`) and chart (`title`) has a name; icon-only buttons have `ariaLabel`.
- **Handle the four states** on every screen: loading, error (`error` + `onRetry`, or `AppErrorState`), empty (`emptyState` / `AppEmptyState`) and content.
- **Lists are server-paged.** Use `usePagedQuery` (from `@techraq-platform/platform`) and pass its `server` object to `AppTable`.
- **Time:**
  - Calendar dates (`yyyy-MM-dd`) are shown with `FormatDataType.Date` or `useUiTime().formatData(...)` and never go through `new Date()`.
  - Instants are UTC ISO strings, shown in the user's zone.
  - Today is `useUiTime().today()`.
- **Navigate with `href`** on `AppButton`, `AppLink`, or a table column's `getHref`. Routing goes through the router link the shell injects.
- **Confirm before irreversible actions** with `useConfirm()`, and report outcomes with `useUiToast()`.

## Add a page: a worked example

Example: an "Assign asset" page in Infra.

1. **Page.** Create `packages/module-infra/src/pages/AssignAssetPage.tsx`:
   - Start with `AppPageContainer` and `AppPageHeader` (its title is the page's `h1`).
   - Wrap the content in `<RequirePermission permission="infra.assets.write">`.
2. **Data.**
   - Lists use `usePagedQuery<T>("infra-…", "/infra/…")`.
   - A single resource uses `useQuery({ queryKey, queryFn: ({ signal }) => api.get<T>(path, signal) })`.
   - Changes use `useMutation` with `api.post`, then invalidate the affected query keys.
   - Errors arrive as `ApiError`. `AppErrorState`, `AppTable error` and `AppForm` read their `title`, `detail` and field `errors` directly.
3. **Forms.** Use `AppForm` / `useAppForm` with a `zod` schema. Server validation errors (`400` with `errors`) map onto fields automatically; see `.claude/skills/techraq-ui-react/references/forms.md`.
4. **Route and navigation.** In the module's `src/index.ts`:
   - Add the route with `lazy` (each page is its own chunk).
   - If the page should be in the sidebar, add a `nav` item with the permission it `requires`.
5. **Types.** Put the module's API types in `model.ts`, matching the API's records (camelCase JSON, enums as strings).
6. Run `npm run typecheck`, `npm run build` and `npm run dev` to check the page.

## Add a module

1. Copy `packages/module-infra` to `packages/module-<id>`, rename the package and write its manifest. The `id` must match the API module's name, which is also its permission prefix.
2. Add the package to `apps/shell/package.json`, then add its manifest to `apps/shell/src/modules.ts`.
3. Run `npm install`.

## Updating `@techraq/ui-react`

The library is installed from `vendor/*.tgz`. To upgrade:

1. Replace the file in `vendor/`.
2. Update the `file:vendor/...` path in `package.json` and run `npm install`.
3. Read `.claude/skills/techraq-ui-react/references/upgrading.md`.

To switch to the TRCollection Libs feed instead:

1. Add `.npmrc` with `@techraq:registry=https://devops.techraq.com/TRCollection/_packaging/Libs/npm/registry/`.
2. Authenticate with `npx vsts-npm-auth -config .npmrc`.
3. Run `npm install @techraq/ui-react@<version>`.

## Code style

- TypeScript strict. Use type imports (`import type`) for types. No unused locals.
- Use one import style per file. Library components are imported from the root, `@techraq/ui-react`.
- Name query keys `<module>-<resource>`, for example `["hyrio-requisitions", …]`.
- Use `lucide-react` icons, passed as elements with `aria-hidden="true"`.
