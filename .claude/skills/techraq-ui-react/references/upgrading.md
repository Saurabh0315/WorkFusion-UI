# Upgrading the library

Versions follow Changesets. **While the package is 0.x, a minor bump (0.3 → 0.4) may break the
API; a patch never does.** From 1.0 it is semver. Each release's notes are in
`<pkg>/CHANGELOG.md`, newest first, written for the app developer; breaking entries start with
"Breaking:".

## Steps

1. Note the installed version (`<pkg>/package.json` `version`) and the target.
2. Upgrade: `pnpm up @techraq/ui-react@<version>` (and any peer whose range the new
   `peerDependencies` raised: adding or raising a peer is itself a breaking change and is in the
   changelog).
3. Read every `CHANGELOG.md` section between the old version (exclusive) and the new one
   (inclusive). List what touches this app: grep the app for each renamed or removed name and
   each changed prop.
4. Apply the changes. Typical kinds and where they show up:
   - Renamed props, types or functions: `tsc` finds them. Fix all type errors before anything
     else; do not silence them with casts.
   - Props that became opt-in features (decision 0022): a table or chart prop moved into a
     `features` function (`selection` → `tableSelection()`, `virtualize` →
     `tableVirtualization()`). `tsc` reports the old prop; `tables.md` and `charts.md` show the new
     form.
   - Moved message keys: only matters if the app passes `messages`; keys keep their names.
   - Changed visible text, accessible names, test ids or DOM: `tsc` cannot see these. Update
     Playwright or Testing Library queries that find elements by the old name ("Go to next page" →
     "Next page").
   - Theme tokens renamed: grep the app's CSS for `--tr-` names the changelog lists.
   - Behaviour changes (a sort cycle, focus after submit): check the screens the entry names.
5. Re-copy the skill if the app installed it as a copy (`.claude/skills/techraq-ui-react`); a
   linked install updates itself. The component pages in `<pkg>/docs/api/` always match the
   installed version.
6. Run the app's typecheck, lint, unit tests, the e2e or axe suite, and look at the screens the
   changelog names.

## 0.4 → 0.5

0.5.0 is a breaking release for the five changes of decision 0030 §3, and for decision 0036's
error source and radix-ui peer floor (last item). The 0.4.x development
build warned about the first three; once on 0.5.0 those warnings are gone, so find the uses with
the greps below. Each heading is the finding ID in the changelog.

### CHOICE-03: an unnamed control posts nothing

- What changed: a value control without `name` no longer submits under a generated name; a native
  `<form>` post and `new FormData(form)` get nothing from it. Its id still defaults to a
  generated one, and unnamed radios still group.
- Find it: the 0.4.x development build warned "has no `name` inside a <form>" (CHOICE-03) for
  each one. In the code, find the forms read natively: `grep -rnE "new FormData|formData\.get|action=|method=\"post\"" src`;
  in each such `<form>`, every `App*` value control (`grep -rnE "<App(Select|MultiSelect|Autocomplete|RadioGroup|SegmentedChoice|CheckboxGroup|Rating|TagInput|DatePicker|DateTimePicker|DateRangePicker|TimePicker|Slider|RangeSlider|ColorPicker|SwatchPicker|TextBox|TextArea|NumberInput|PasswordInput|SearchInput|MaskedInput|Checkbox|Switch)\b"`)
  without `name=` must get one. Tests that read a generated name (`getAll("field…")`,
  `[name^="field"]`) or a `data-testid` equal to it need the app's `name`.
- Change: pass `name` where the form must receive the value. Controls read only through
  `onValueChange` (react-hook-form `Controller`, `form.field.*`, local state) need nothing.

### DATE-11 / DIFF-06: the `value` key makes every value control controlled

- What changed: `AppSlider`, `AppRangeSlider`, `AppCalendar`, `AppColorPicker`,
  `AppSwatchPicker`, `AppToggleGroup` and `AppSearchInput` now follow the rule the other value
  controls already had: controlled when the `value` key is present, even as `undefined`.
  `value={undefined}` shows the empty value and then follows what the app passes (it used to mean
  uncontrolled).
- Find it: the 0.4.x development build warned about `value={undefined}` (DATE-11) for each one. In
  the code: `grep -rnE "<(AppSlider|AppRangeSlider|AppCalendar|AppColorPicker|AppSwatchPicker|AppToggleGroup|AppSearchInput)\b" src`
  and look at each `value=` that can be `undefined` (an optional prop forwarded by a wrapper,
  `value={props.value}`, `value={state?.x}`), and at spreads (`{...rest}`) that carry a `value`
  key.
- Change: to be uncontrolled, leave the key out and pass `defaultValue` (a wrapper forwards
  `value` only when the caller set it: `{...("value" in props && { value: props.value })}`). To
  be controlled with an empty value, keep the key and set it from `onValueChange`.

### DATA-06: AppTable `pageSize` is controlled when the key is present

- What changed: with `pageSize` set, the table shows that size and the page-size menu only calls
  `onPageSizeChange`; the table no longer changes size on its own. `pageSize={undefined}` is
  controlled at the first `pageSizeOptions` entry.
- Find it: `grep -rnE "<AppTable|pageSize=" src` and look at each `AppTable` with `pageSize=`.
  Those that also pass `onPageSizeChange` and feed it back to `pageSize` need no change.
- Change: a table that only sets its starting size passes `defaultPageSize={n}` instead of
  `pageSize={n}`. A table that owns the size keeps `pageSize={size}` with
  `onPageSizeChange={setSize}`. A wrapper that forwards `pageSize={props.pageSize}` forwards it
  only when set (`{...(props.pageSize !== undefined && { pageSize: props.pageSize })}`).

### DATA-18: disabled tree nodes stay focusable

- What changed: in `AppTreeView` the arrow keys, Home, End and typeahead land on a disabled node
  (announced with `aria-disabled`) instead of skipping it. It still cannot be selected, expanded
  or activated.
- Find it: `grep -rn "AppTreeView" src tests e2e`, then the nodes those trees get with
  `disabled: true`; in tests, `grep -rnE "ArrowDown|ArrowUp|End|Home"` in the files that render a
  tree.
- Change: nothing in the app code. A test that expected focus to jump over a disabled node now
  expects it on the node (one more ArrowDown to pass it). A node that must not be reachable at all
  is left out of `nodes`.

### DATE-20: read-only colour and swatch pickers are a view

- What changed: with `readOnly`, `AppColorPicker` and `AppSwatchPicker` show the label and the
  colour once (a swatch and its value or name) instead of the inert editor. No sliders, boxes,
  palette or radios are rendered; the value still submits under `name`.
- Find it: `grep -rnE "<App(ColorPicker|SwatchPicker)" src` and look for `readOnly` on each
  (including `readOnly={...}` forwarded from a view mode); in tests, queries for `radiogroup`,
  `radio`, `slider` or the Hex box inside a read-only picker.
- Change: no app code change. Tests read the value from the view's text
  (`getByRole("group", { name: label })`); a layout that reserved the editor's height may shrink.

### Failure text: a TypeError, a non-Error value or an empty message shows a generic message

- What changed: a failed `AppForm` submit or reload, `useConfirm` action and `AppExportButtons`
  export (and `problemMessage`) show "Something went wrong. Try again." for a `TypeError`, a thrown
  non-Error value or an empty message, and send the original to `UiServices.reportError`
  (`source: "action-error"`). Plain `Error`s and ProblemDetails are unchanged.
  `UiServices.errorMessage(error)` overrides: a string replaces the text, `undefined` keeps the rule.
- Find it: `grep -rnE "throw (new TypeError|\"|')" src` and rejections from `fetch` that reach a
  form, a confirm or an export; in tests, assertions of "Failed to fetch" or a raw string message.
- Change: throw `new Error("text for the user")` where the message is meant to be shown, or map the
  error in `UiServices.errorMessage`. Tests expect the generic text.

### Decision 0036: tooltips and menus load on first use; `"lazy-load"` errors; radix-ui `>=1.7.0 <1.9.0-0`

- What changed: the tooltip bubbles and the open menus of AppTooltip, the icon-only buttons,
  AppDropdownMenu (AppLayout's user menu), AppMenuButton (the "More" of AppOverflow, AppToolbar
  and the top bar) and AppSplitButton load in a chunk of their own on the first hover, focus or
  press, or when the browser is idle. The trigger is on the page at once and its element never
  changes; a tooltip or menu asked for while the chunk loads shows when it arrives, if it is still
  wanted. Breaking: a failed load goes to `UiServices.reportError` with
  `UiErrorInfo.source: "lazy-load"` and the new `area: "overlay"` (the MUI adapter's slots use
  `area: "mui-slot"`), and the `radix-ui` peer range is `>=1.7.0 <1.9.0-0` (the tested minors: the
  menu builds on Radix's `radix-ui/internal` Menu, which is not public API, so the range admits
  only versions the weekly providers-latest check has run the menu tests against; the tooltip
  bubble uses `@floating-ui/react-dom`, a regular dependency). Escape on a tooltip shows no change to apps except one narrow case: a hover-only tooltip while focus is elsewhere inside an app's own layer that is not a `role="dialog"`; there the first Escape closes both. A menu whose load fails shows a
  toast with Retry (Reload after a second failure in a row).
- The tooltip bubble itself now carries `role="tooltip"` and the text, once (Radix Tooltip also
  rendered a hidden copy): a test that took the second match (`getAllByText(...)[1]`) takes the
  only one, or queries `getByRole("tooltip")`.
- Find it: `grep -rn "reportError" src` and look for code that switches on `info.source`;
  `grep -n '"radix-ui"' package.json`; in tests,
  `grep -rnE "getByRole\((\"|')(tooltip|menu|menuitem)|getAllByText\(.*\)\[1\]" src tests e2e`
  right after a hover, focus, press or key on a trigger.
- Change: handle `source === "lazy-load"` where `"error-boundary"` was the only case (read
  `area` for what failed); set `radix-ui` to a version in `>=1.7.0 <1.9.0-0` (1.7.0 or 1.8.x). Tests await the popup
  (`await findByRole("tooltip")`, `await findByRole("menu")`) instead of querying it at once,
  and may keep the trigger element they found before.

### The `zod` peer floor is `^4.6.6`

- What changed: the `zod` peer range is raised from `^4.6.0` to `^4.6.6`, which carries the fix for
  GHSA-mrhx-c7xc-m3w5. Breaking, as every peer raise is.
- Find it: `grep -n '"zod"' package.json`.
- Change: `pnpm up zod` (4.6.6 or later).

## 0.3 → 0.4

No changeset of this round is marked "Breaking:" (the API is additive), so `tsc` finds nothing to
rename. What an app sees is below; **visible** means the screen or its DOM changes without an
edit, **tests** means a query may need updating, and everything else is opt-in.

Visible changes to check on each screen:

- **`AppLayout`'s `<main>` no longer scrolls on its own** (visible; check pages with wide
  content). The page scrolls, so `position: sticky` inside a page now sticks to the viewport
  (a bulk bar, `AppForm stickyActions`), and content wider than the column widens the page
  instead of getting a scrollbar at the bottom of `main`: put wide content in its own scroller,
  as `AppTable` does, or an `AppScrollRegion` with a `label`. All three layouts.
- **Toasts rise above `bottomNav`** (visible on phones with a bottom bar): a toast at the bottom
  sits above the bar by `--tr-bottom-nav-clearance`, like a fixed `AppFab`; without a bar it keeps
  off the device's safe area.
- **Fluent dialogs leave `--tr-dialog-gap` under their `description`** (visible in Fluent):
  before, the description sat flush against the first field of an `AppDialogForm` with a reset
  stylesheet.
- **Panel header actions wrap on MUI and Fluent** (visible when actions did not fit): they drop
  below the title and wrap among themselves, as in Tailwind, instead of squeezing the title or
  being cut off. Panels whose actions fit look as before.
- **`useListState` keeps the app's URL parameters**: two changes in the same tick compose, and a
  `q`, `sort` or `dir` parameter the schema does not own is kept. Remove any workaround that
  re-added them.
- **`getRowHref` may return `undefined`** (`(row) => string | undefined`): a row without a page
  keeps its first cell as text. The type widened; no change needed.
- **A card's title is a `<div>`** in `tableCards` (no look change; the nesting warning for a
  block `cell` is gone).
- Also visible: a MUI date picker, select or multi-select shows a read-only placeholder of the
  same size (`aria-busy="true"`) until its control has downloaded, usually before anyone sees it
  (decision 0035); the MUI `AppStatTile` figure and accent `AppBadge` use `--tr-primary-text`; a
  disabled MUI field's helper text keeps the muted colour; a toast raised on first mount now
  shows; `AppAlert`'s action wraps below the text on a phone; checkboxes, radios and switches
  keep a 24 px hit area in the layout (a single checkbox row is 6 px taller).

Tests and queries that may need an edit:

- A MUI date picker, select or multi-select is a read-only placeholder (`aria-busy="true"` on its
  field) until its control has downloaded: `await preloadMuiSlots()` (from
  `@techraq/ui-react/mui`) in the test setup file, or wait for `aria-busy` to go before
  interacting.
- The inline load error of charts, `AppTable`, `AppTimeline`, `AppKanban` and `AppStatTile` is
  `role="status"`, not `"alert"`, and shows an `Error`'s message no more (pass a string or
  `<AppErrorState error={error} />`).
- An empty `AppListbox` or `AppTransferList` is a `group` named by its label, not a `listbox`.
- Label in Name (WCAG 2.5.3): an `AppAccordion` header with a second line is named by the title and
  then that line (it was named by the title and described by the line), so assert the accessible
  name, not the description. The same rule now applies to the org chart, scheduler, calendar and
  avatars: an element's name holds all the text it shows.
- The chart CSV export writes raw numbers (`1234.5`); `chartExport({ csvValues: "formatted" })`
  keeps the displayed text.
- A nav item without `href` no longer shows "Not built yet": it is drawn disabled and announced as
  unavailable; give `NavItem.disabledReason` for a reason (the `notBuiltYet` message is
  deprecated and goes in the next minor).
- `AppEmptyState icon={null}` now shows no icon (it used to keep the default one).
- `AppOrgChart` puts a card's reports in a sibling group joined to the card by `aria-owns`, not
  inside it, so `within(treeitem).getByRole("treeitem")` no longer finds them: query from the
  tree (`within(screen.getByRole("tree")).getAllByRole("treeitem")`).
- `AppAutocomplete`'s empty text appears twice (an `aria-hidden` paragraph and the `role="status"`
  live region): query `getByRole("status")` for it, not `getByText`.

New opt-ins at a glance (nothing changes until used; the guides name each):

| Area              | New                                                                                                                                                                                                                                                                                          |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Setup             | `UiProvider csp`, `createFluentAdapter({ styles: "adopted" })`, `techraq-ui-theme boot --out` (`setup.md`)                                                                                                                                                                                   |
| Imports           | `/table-export`, `/saved-views`, `/app-shell`, `/focus`, `/define-theme`, `/services`, `/relative-time`, `/tailwind-scale.css` (`imports.md`)                                                                                                                                                |
| Controls          | `disabledReason` on button, toggle, menu and split button, checkbox, switch, menu and nav items; `AppRadioGroup` and `AppCheckboxGroup` `appearance="cards"`; `AppCalendar layout="week"`                                                                                                    |
| Layout and forms  | `AppForm stickyActions`, `AppLayout sidebarHeader`, `bottomNav`, `stickyTopBar`, `AppButton external`                                                                                                                                                                                        |
| Tables and boards | `selection.placement: "floating"`, `AppTableColumn.card`, `useSavedViews`, `onRowReorderEnd` and `onReorderEnd`, kanban `totalCount` / `onLoadMore`, scheduler rich rows, `blockLines`, `onExternalDrop` and `placing`                                                                       |
| Display           | `AppBadge dot` and `tone="info"`, `AppPageHeader size="display"`, `AppList labelLines`, `AppEmptyState media`, `AppErrorState tone`, `AppPanel variant="plain"`, `AppFormSection variant="inset"`, `AppCommandPalette highlight`, `AppStepper variant="compact"`, `AppWizard stepperVariant` |
| Tokens            | `--tr-sidebar-hover-bg`, `--tr-sidebar-hover-text`, `--tr-sidebar-border`, `--tr-calendar-cell-size`, `--tr-choice-indent`, `--tr-drawer-inset-block-start` (`theming.md`)                                                                                                                   |

Recipes for the common needs (a plain panel, a neutral sidebar, a save bar ...) are in
`recipes.md`.

### Additive in the 0.5 development builds (nothing to change)

New and opt-in: `AppMarkdown` (safe rendering of Markdown text: no raw HTML, safe link schemes,
`resolveHref`, `headingSlug`); print mode (`AppNoPrint`, `AppPrintOnly`, `AppPrintButton`, light
colours on paper, `AppTableColumn.printHidden`; decision 0038); `AppTableColumn.hideHeader`;
`formatSignedNumber` and `formatPercent`'s digits; `ChoiceOption.ariaLabel` (the visible text must
stay inside it, WCAG 2.5.3); `downloadBlob`; `AppCarousel` `picker="thumbnails"` with slide
`thumbnail`, `badge`, `tone`; `AppImageListItem` `badge` and `tone`; `AppTimelineItem.tone` ok,
info, warn, bad, mute; the component tokens in `theming.md`, "Component tokens added in 0.5".

## Deprecations

Once more than one app consumes the package, a rename keeps the old name as a `@deprecated` alias
for one minor version, and a removal is announced one minor before. Editors strike deprecated
names through; move off them during the upgrade, not later.

## Coming from EMS's `components/ems`

That is a migration, not an upgrade: `migrating-from-ems.md`.
