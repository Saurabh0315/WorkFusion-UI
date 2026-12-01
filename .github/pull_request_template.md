## What and why

<!-- One or two sentences. Link the issue, and the API pull request if the contract changed. -->

## Module

- [ ] Project Management / Resources (`packages/module-pm`)
- [ ] Hyrio: Hiring / HRMS (`packages/module-hyrio`)
- [ ] Infra: Access / Assets (`packages/module-infra`)
- [ ] Shell / platform (`apps/shell`, `packages/platform`)

## Checklist

- [ ] Only `@techraq/ui-react` components; no hex colours, palette classes or `className`/`style` on library components
- [ ] Every control and table has a label; icon-only buttons have `ariaLabel`
- [ ] Loading, error, empty and content states handled
- [ ] New pages are in the module's manifest with the right `requires` permission
- [ ] `npm run typecheck` and `npm run build` pass
- [ ] Screenshot attached for visible changes
