# TechRaq Platform Web

This repository is the web UI for the TechRaq Platform: React 19 plus `@techraq/ui-react`, TechRaq's component library. It calls the API in the separate **WorkFusion-API** repository.

| Module | Package | Routes | API |
| --- | --- | --- | --- |
| **Project Management** (with Resource Management) | `packages/module-pm` | `/pm`, `/pm/projects`, `/pm/projects/:id`, `/pm/resources` | `/api/pm` |
| **Hyrio** (Hiring + HRMS) | `packages/module-hyrio` | `/hyrio/requisitions`, `/hyrio/requisitions/:id`, `/hyrio/employees` | `/api/hyrio` |
| **Infra** (Access + Asset Management) | `packages/module-infra` | `/infra/assets`, `/infra/users`, `/infra/roles` | `/api/infra` |

- **`apps/shell`** is the only app. It owns the single `UiProvider` (theme, router link, time zone, `en-IN` locale, INR currency), sign-in, the app frame (`AppLayout`) and routing. The sidebar is built from each module's manifest and filtered by the user's permissions from `GET /api/infra/me`.
- **`packages/platform`** holds what every module shares:
  - the API client (errors come back as RFC 9457 problems)
  - `usePagedQuery`, which keeps page, sort and search in the URL and feeds `AppTable`'s server mode
  - `useMe`, `useHasPermission` and `RequirePermission`
  - the `ModuleManifest` type
- **`vendor/`** holds `@techraq/ui-react` 0.5.0 as a `.tgz` until the app switches to the TRCollection Libs feed (see `CONTRIBUTING.md`).
- **`.claude/skills/techraq-ui-react`** is the library's guide. Claude Code picks it up automatically, and people can read it too: component choice, tables, forms, charts, theming and accessibility.

## Prerequisites

- **Node.js 24 or later**, which `@techraq/ui-react` 0.5 requires (`.nvmrc`)
- The API running locally (see the API repository's README)

## Run it

On Windows, double-click `run-ui.cmd`. It installs packages on the first run, starts the dev server and opens http://localhost:5173. Start the API first with `run-api.cmd`. To do it by hand:

```powershell
git clone <this repo> WorkFusion-UI
cd WorkFusion-UI
npm install
copy apps\shell\.env.example apps\shell\.env.local   # optional; the defaults work with the API's https profile
npm run dev                                          # http://localhost:5173
```

In development Vite forwards `/api` to `VITE_API_PROXY_TARGET` (default `https://localhost:7180`, the API's `dotnet run` profile). The API's Development mode signs you in as `dev.admin@techraq.local`, so you see every module.

| Script | Does |
| --- | --- |
| `npm run dev` | Dev server with hot reload |
| `npm run typecheck` | TypeScript over the shell and every package |
| `npm run build` | Production build into `apps/shell/dist` |
| `npm run preview` | Serves the production build locally |

## Configuration (`apps/shell/.env.local`)

| Variable | Used | Meaning |
| --- | --- | --- |
| `VITE_API_PROXY_TARGET` | dev | Where `/api` is forwarded |
| `VITE_API_BASE_URL` | build | The API's public URL, for example `https://api.platform.techraq.com`. Leave it empty when the API is on the same origin under `/api`. The API must list this app's origin in `Cors:AllowedOrigins`. |
| `VITE_AUTH_MODE` | both | `dev` (no sign-in; the API is in Development mode) or `entra` |
| `VITE_ENTRA_CLIENT_ID`, `VITE_ENTRA_TENANT_ID`, `VITE_ENTRA_API_SCOPE` | entra | SPA app registration and the API scope (`api://<api-client-id>/access_as_user`) |

## Deploy

```powershell
docker build --build-arg VITE_API_BASE_URL=https://api.platform.techraq.com `
  --build-arg VITE_ENTRA_CLIENT_ID=... --build-arg VITE_ENTRA_TENANT_ID=... `
  --build-arg VITE_ENTRA_API_SCOPE=api://.../access_as_user -t workfusion-ui .
```

The image serves the build with nginx on port 8080, with client-side routing and long-lived caching for hashed assets. GitHub Actions (`.github/workflows/ci.yml`) runs the typecheck and the build, then builds the image on every pull request.

## Layout

```text
apps/shell/            the app: main.tsx, App.tsx (routes), layout/ShellLayout.tsx, ui/AppUiProvider.tsx, theme.ts, auth/
packages/platform/     api.ts, paging.ts, me.tsx, RequirePermission.tsx, manifest.ts
packages/module-pm/    index.ts (manifest), model.ts, columns.tsx, pages/
packages/module-hyrio/ index.ts, model.ts, pages/ (Requisitions, RequisitionDetail with Hire, Employees)
packages/module-infra/ index.ts, pages/ (Assets with Return, Users, Roles)
vendor/                @techraq/ui-react package
```
