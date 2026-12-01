# Building screens

How a page is put together, which component to choose, and the composition patterns the
library's recipes use. Open each component's page (`<pkg>/docs/api/components/<Name>.md`) for its
props before using it.

## The page frame

```tsx
<AppLayout /* once, in the app shell: nav, top bar, breadcrumb, user menu, skip link */>
  <AppPageContainer width="default">
    {" "}
    {/* "narrow" | "default" | "wide" | "full" */}
    <AppPageHeader
      title="Orders"
      subtitle="…"
      actions={<AppButton href="/orders/new">New order</AppButton>}
    />
    <AppStack gap="lg">
      <AppPanel title="Open orders" flush>
        {" "}
        {/* flush: no padding, for a table or chart */}…
      </AppPanel>
    </AppStack>
  </AppPageContainer>
</AppLayout>
```

- `AppPageHeader`'s title is the page's `h1`, focusable with `id="page-heading"`; after a route
  change call `focusPageHeading()` (or `useFocusPageHeadingOnChange(key)`) from
  `@techraq/ui-react/navigation` so keyboard and screen-reader users land on the new page.
- Layout between library components goes through `AppStack` (`direction`, `gap` sm / md / lg,
  `columns` for equal columns, `justify`, `align`, `wrap`), `AppGrid` / `AppGridItem` (responsive
  `columns={{ base: 1, lg: 12 }}` and `span`), `AppActionsBar` (buttons at the end of a section)
  and `AppFormField` (in forms). Library components take no `className` or `style`. The app's
  own wrapper elements may use Tailwind utilities, with token colours only (`theming.md`).
- `AppLayout` (from `@techraq/ui-react/layout`) needs `logoAlt`, `navLabel`, `navSections` and
  `breadcrumb`; mark the current nav item with `current` from the router. No ancestor may clip it
  with `overflow: hidden` or a fixed height (its sidebar is sticky). A link to another site (help
  centre, status page, BI tool) is a nav item, nav tab or crumb with `external: true` and a full
  URL: a plain new-tab link with an icon and "(opens in a new tab)", never through the router.
  `sidebarFooter` holds the version, an environment badge or a Help link (not in the icon rail);
  `stickyTopBar` keeps the breadcrumb and user menu in view on long pages. `sidebarHeader`
  (under the logo, above the navigation) holds a context switcher such as a workspace picker: a
  node, or a function of `{ compact }` that also draws the 56 px icon rail's form (an icon button
  named for the current choice) or returns `null`; name the switcher for what it switches
  ("Workspace: North"). `AppLayout`'s `<main>` is not a scroll container: the page scrolls, so
  `position: sticky` inside it sticks to the viewport, and content wider than the column widens
  the page; keep wide content in its own `AppScrollRegion` (as `AppTable` does). The sidebar shows
  beside the content from 1024 px (Tailwind's `lg`, the same in every adapter); below that it is
  hidden and the top bar's menu button opens it as a modal drawer.
- A phone-first app gives `AppLayout` a `bottomNav`: up to five main destinations in a bar fixed
  to the bottom below 1024 px (hidden from there, where the sidebar shows). Name the nav items by
  id (`bottomNav={["home", "book", "messages"]}`): each reuses its item's label, link, icon,
  `current` and badge, so nothing is duplicated; `{ id: "book", label: "Book" }` shortens a label
  (labels are always visible, one short word), `{ id: "new", label: "New", icon, onSelect }` adds
  an action. The menu button stays in the top bar for the rest of the navigation. The bar is its
  own `<nav>` named by `bottomNavLabel` (default "Quick navigation"), keeps the safe area free,
  and the layout pads the page and its scroll padding so nothing ends or is focused under it; a
  fixed `AppFab` or `AppSpeedDial` rises above it. Do not draw your own fixed bottom bar.
- Non-modal drawers and sticky bars: with `stickyTopBar`, a non-modal `AppDrawer`
  (`modal={false}`) opens over the top bar and hides its controls (WCAG 2.4.11). Set the inset once
  in the app's CSS and it opens below the bar: `:root { --tr-drawer-inset-block-start:
var(--tr-top-bar-height); }` (unset it is `0px`, as before; modal drawers and bottom sheets keep
  the whole height). A toast at the bottom, a floating bulk bar, `AppForm stickyActions` and an
  `AppFab` all rise by `--tr-bottom-nav-clearance` while `bottomNav` shows; app markup that
  must sit above the bar reads `var(--tr-bottom-nav-clearance, 0px)`.
- The browser tab's title (WCAG 2.4.2): give UiProvider a `services.documentTitle` function
  that adds the app's name to a page title ("Orders" becomes "Orders · EMS"), and every
  `AppPageHeader` sets it from its `title` (`documentTitle` for a different one, `false` when the
  router sets it). A page without a header calls `usePageTitle("Search")`.
- Anything that scrolls on its own (not the page) is an `AppScrollRegion` with a `label`.
- Icons are `lucide-react` elements passed as props (`startIcon={<Plus aria-hidden="true" />}`).

## Choosing a component

`<pkg>/docs/api/llms.txt` has a one-line purpose for every component; scan it before inventing
one. The choices people get wrong:

| Need                                             | Use                                                                                                                                                              | Not                                            |
| ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| Records with sort and paging                     | `AppTable` (`tables.md`)                                                                                                                                         | a hand-made `<table>`                          |
| Editable cells                                   | `AppTable` + `tableGrid(...)`                                                                                                                                    | inputs inside `cell`                           |
| A plain list, notifications, a feed              | `AppList` (`virtualize`, `hasMore` / `onLoadMore`)                                                                                                               | a table                                        |
| Hierarchy                                        | `AppTreeView` (Space during an active typeahead joins the search, per the APG; otherwise it selects); nested rows with columns: `tableExpansion({ getSubRows })` |                                                |
| One of ≤ 15 fixed options                        | `AppSelect`; 2 to 5 to compare at a glance: `AppRadioGroup`                                                                                                      |                                                |
| One of a long or server list                     | `AppAutocomplete` (`loadOptions`); may add new: `creatable`                                                                                                      | `AppSelect`                                    |
| Several options                                  | `AppCheckboxGroup` (short), `AppMultiSelect` (long), `AppTagInput` (free text), `AppTransferList` (large subset)                                                 |                                                |
| Yes / No / N/A answers                           | `AppSegmentedChoice` (app defines the options)                                                                                                                   |                                                |
| A setting that applies at once                   | `AppSwitch`; a form answer: `AppCheckbox`                                                                                                                        |                                                |
| An amount of money                               | `AppMaskedInput mask="currency"` (a number; `form.field.currency`; `min` / `max`)                                                                                | `AppTextBox format="Currency"`, a bare number  |
| A calendar date                                  | `AppDatePicker`; a period: `AppDateRangePicker`; an instant: `AppDateTimePicker`; time of day: `AppTimePicker` (`time.md`)                                       | a text box                                     |
| Navigate                                         | `AppLink` or `AppButton href` (through the injected router link)                                                                                                 | `onClick={() => navigate()}` on a button       |
| Several actions                                  | `AppMenuButton` / `AppDropdownMenu`; main + related: `AppSplitButton`                                                                                            |                                                |
| Short task keeping context                       | `AppDialogForm` (a form) or `AppDialog`; details beside a list: `AppDrawer`                                                                                      | a new page                                     |
| Ask before a server action that cannot be undone | `await confirm({ title, tone: "danger", action })` from `useConfirm()`; full control: `AppConfirmDialog`                                                         | `window.confirm`, `DialogProvider`             |
| A passing confirmation                           | `toast.success(...)`; reversible action: toast with an Undo `action`                                                                                             | an alert                                       |
| A message in the page                            | `AppAlert` (`live` for an action's result)                                                                                                                       | a toast                                        |
| Nothing to show yet                              | `AppEmptyState` (`title`, `description`, `action`)                                                                                                               | a bare "No data"                               |
| A failed load                                    | `AppErrorState error={error} onRetry={refetch}` (reads problem details)                                                                                          | `{String(error)}`                              |
| First load                                       | `AppLoadingState`, `AppPageSkeleton`, a table's `loading`; reload: `stale`                                                                                       | a spinner over everything                      |
| Key figures                                      | `AppStatTile` (+ `statSparkline`, `statTarget`) in `AppStack columns={4}` or `AppGrid`                                                                           |                                                |
| Label / value pairs                              | `AppKeyValue`                                                                                                                                                    | a definition list by hand                      |
| Status                                           | `AppBadge tone="ok" \| "warn" \| "bad" \| "mute" \| "accent"` (`"info"` and `dot`, below); counts: `AppCounterBadge`                                             | coloured text                                  |
| Hint on a control                                | `AppTooltip` (text only); rich preview: `AppHoverCard`; panel: `AppPopover`                                                                                      | a tooltip on an `iconOnly` button (it has one) |
| Announce without showing                         | `AppLiveRegion` (keep mounted, change `message`)                                                                                                                 | `aria-live` by hand                            |

### Close alternatives

- **`AppCarousel` or `AppImageList`.** A carousel shows one slide at a time (featured items, a
  short walkthrough); an image list shows every photo at once in a grid or masonry, optionally
  selectable. Pick the list when people compare or choose among photos. To open a photo large
  (screenshots, a design pack), pass `AppImageList onItemActivate` and show `AppImageViewer`: a
  dialog with previous and next, a "3 of 39" position, zoom and pan, keys and swipe; give each
  item `srcLarge` when the list shows thumbnails.
- **`AppWizard` or `AppStepper`.** `AppWizard` is the whole form flow: one form, per-step
  validation, Back and Next. `AppStepper` only draws where a multi-step task is; use it for a
  process the app drives itself (checkout stages, an order's progress), not for a form.
- **`statSparkline` or `AppSparkline`.** `statSparkline` puts a trend inside an `AppStatTile`'s
  figure row (it needs a tile wide enough for the figure and 96 px beside it). `AppSparkline`
  stands alone, for a table cell or a line of text.
- **Table toolbar search or `AppSearchInput`.** `AppTableToolbar`'s search is bound to the table's
  state and URL. `AppSearchInput` is the same debounced box for anything else: a list, a command
  filter, a page header.

### Choice cards, time slots and a week strip

`AppRadioGroup` and `AppCheckboxGroup` take `appearance="cards"`: each option is a card holding
the same native radio or checkbox (one Tab stop and arrows for radios, Space for checkboxes, a
native form submits as before). An option takes `description` (its accessible description; its
accessible name stays the label), `icon` and `media` (decorative: hidden from assistive
technology, so say what matters in the label or description) and `group`, a heading the options
are listed under in a named group (time slots by "Morning" and "Afternoon" stay one radio group
across the headings). `columns` is `1 | 2 | 3 | 4 | "auto"` (12rem columns; fewer as the group
narrows). `description` shows in the default appearance too, and not in segmented pills.

```tsx
<AppRadioGroup
  label="Appointment time"
  name="slot"
  appearance="cards"
  columns="auto"
  value={slot}
  onValueChange={setSlot}
  options={slots.map((s) => ({ value: s.id, label: s.time, group: s.part, disabled: s.taken }))}
/>
```

The select family takes the same option fields: on `AppSelect`, `AppMultiSelect` and
`AppAutocomplete` an `Option` takes `group` (sites by region: a `role="group"` named by the
heading; an `<optgroup>` in a native select), `description` (a second line, the option's
accessible description: people with their email) and `icon` (decorative). Ungrouped options are
listed first, then each group; a search keeps the headings of what matches. A native select
(Tailwind, Fluent `AppSelect`) shows the label only: use `AppAutocomplete` when the description
matters. Grouped options turn `virtualize` off.

```tsx
<AppAutocomplete
  label="Site"
  name="site"
  value={site}
  onValueChange={setSite}
  options={sites.map((s) => ({
    value: s.id,
    label: s.name,
    group: s.region,
    description: s.desks,
  }))}
/>
```

A week of days to choose from: `AppCalendar layout="week"` shows seven days in one row (the week
holding the focused day) with Previous week and Next week buttons; the keys are the month grid's
(arrows, Home and End, Enter and Space), Page Up and Down move by a week, Shift with them by a
month. The month and year selects are not shown, `min` and `max` stop the buttons, and
`renderDay` can put a dot or a price under a day. The day cells' size is
`--tr-calendar-cell-size` (default 36 px, never drawn under 24 px); `theming.md` has it and
`--tr-choice-indent`, the space before a Fluent checkbox or radio box.

```tsx
<AppCalendar layout="week" label="Week" value={day} onValueChange={setDay} min={today} />
```

### Scheduler: resource rows, dense blocks and items from outside

`SchedulerResource` takes `description` (a muted second line), `avatar` (`{ src?, initials? }`,
decorative) and `meta` (short content at the end of the heading, such as a utilisation figure).
`SchedulerEvent.description` is read in a block's name after its status; `blockLines={2}` or `{3}`
gives every block room for whole lines (title, time and status, and with 3 the description).

Items dropped from outside (a backlog) come in two ways, both through `onExternalDrop({ item,
range, source })`, called once per drop after `validate` (which then sees `kind: "drop"`):

```tsx
const [placing, setPlacing] = useState<SchedulerDropItem | null>(null);

<button {...schedulerDragProps(job)} onClick={() => setPlacing(job)}>
  Schedule {job.label} {/* drag it, or click to place it with the keyboard */}
</button>
<AppScheduler
  title="Crew"
  events={events}
  resources={resources}
  blockLines={3}
  placing={placing}
  onPlacingCancel={() => setPlacing(null)}
  onExternalDrop={({ item, range }) => { book(item.id, range); setPlacing(null); }}
/>
```

`schedulerDragProps(item)` (from `@techraq/ui-react/scheduler`) goes on the element a person drags
from; the scheduler previews where it lands and takes it on release (Escape cancels). Place mode
is the keyboard and single-pointer alternative that WCAG 2.5.7 requires: while `placing` is set,
focus moves to a row's free time as long as the item, Left and Right move the time, Up and Down
the row, Enter places it, Escape cancels, a click on free time places it. Always offer both: the
button is the alternative to the drag. The app ends place mode by setting `placing` to `null`.

### Scheduler: short blocks, wide hours and now in view

By default the tracks fit the width (down to `--tr-scheduler-min-width`, which the app may set;
128 px a day in a view of day columns). When 15-minute jobs need room for their title, give each
hour a width: the grid then scrolls sideways.

```tsx
<AppScheduler
  title="Crew"
  events={events}
  resources={resources}
  hourWidth={120} // px an hour: every track at least hours shown × 120
  stickyRowHeadings // names stay at the inline start while the grid scrolls
  scrollToNow // opens at now, an hour of context before it
/>
```

`stickyRowHeadings` changes nothing while the grid fits; scrolled, the headings sit on the surface
colour above the blocks, and the scroller's `scroll-padding-inline-start` keeps a focused block or
free time clear of them (WCAG 2.4.11). `scrollToNow` scrolls on mount, when the day turns and when
the toolbar comes back to today (not every minute), instantly under reduced motion; it never moves
focus.

### Kanban columns loaded a page at a time

`AppKanbanColumn.totalCount` is how many cards the column holds when `items` is only the first of
them ("3 of 11" beside the title, a `wipLimit` counts against the total). The board's
`onLoadMore(columnId)` adds a "Show more" button under each column whose `hasMore` is true (by
default `totalCount > items.length`); set the column's `loadingMore` while the next page loads.

```tsx
<AppKanban
  label="Orders"
  columns={columns} /* each: { id, title, items, totalCount, loadingMore } */
  onLoadMore={(columnId) => loadMore(columnId)}
  onMove={…}
  onMoveEnd={save}
/>
```

### A message thread: AppConversation and AppConversationComposer

`AppConversation` is a `role="log"` of `AppConversationMessage`s (oldest first) grouped by day,
each on its `side` (`"mine"` or `"theirs"`), with author, time, `attachments` and, on mine, a
`delivery` of `"sending"`, `"sent"` or `"failed"`. It is controlled: the app owns `messages` and
adds a message as "sending" the moment the user sends, then settles it. `AppConversationComposer`
is the box for the next message; pass it as the thread's `composer` and it is kept at the bottom
of the viewport (above `AppLayout`'s `bottomNav`) while the page scrolls. `height` instead gives
the thread its own scroll area.

```tsx
const [messages, setMessages] = useState<AppConversationMessage[]>(initial);

async function send(text: string) {
  const id = crypto.randomUUID();
  const mine = { id, side: "mine", text, whenUtc: new Date().toISOString() } as const;
  setMessages((all) => [...all, { ...mine, delivery: "sending" }]);
  const settle = (delivery: "sent" | "failed") =>
    setMessages((all) => all.map((m) => (m.id === id ? { ...m, delivery } : m)));
  try {
    await postMessage(text);
    settle("sent");
  } catch {
    settle("failed"); // shows Retry; the failure is announced once
  }
}

<AppConversation
  messages={messages}
  hasEarlier={hasEarlier}
  onLoadEarlier={async () => setMessages([...(await loadOlder()), ...messages])} // prepend
  onResend={(message) => void send(message.text)} // Retry on a failed message of mine
  composer={<AppConversationComposer onSend={send} sendKey="enter" onAttach={openFilePicker} />}
/>;
```

Limits: ids stay the same across renders (a resend replaces the failed message, so remove it or
reuse its id). `sendKey` is `"enter"` (Shift+Enter adds a line; the default) or `"mod-enter"`
(Enter adds a line, which suits long replies); Ctrl or Cmd + Enter always sends. A rejected
`onSend` puts the text back if the box is still empty. `loading`, `error` and `onRetry` are the
usual data states with no messages. Times show in the provider's zone. Import from
`@techraq/ui-react/conversation`.

### Display opt-ins (the default look is unchanged until set)

These are opt-ins that change a look without changing the default one (`variant`, size and tone
props, tokens). Each is on the component's page.

- `AppBadge dot` (a quiet status: a decorative dot before the text; the text carries the meaning)
  and `tone="info"` (neutral information); `AppTag` takes the tone too.
- `AppPageHeader size="display"`: the larger title for a dashboard or detail page (still the `h1`).
- `AppPanel variant="plain"`: no header band or line, a tighter title (every panel: the
  `--tr-panel-header-*` tokens, `recipes.md`).
- `AppFormSection variant="inset"`: the title inside the box instead of on its border (still the
  fieldset's legend); the fix for a legend that looks out of place under MUI.
- `AppList labelLines` (`1 | 2 | "all"`): how many lines an item's label may take (the whole
  label stays in the accessibility tree); with `virtualize` give a `rowHeight` that fits.
- `AppEmptyState media` (an illustration at its own size, `alt=""` when decorative, replaces
  `icon`) and `AppErrorState tone="neutral"` (a calm, recoverable failure; the title and icon
  still say it is an error, and `live` still decides the alert role).
- `AppCommandPalette highlight="solid"`: the active command in the primary fill (default `"tint"`).
- `AppStepper variant="compact"` and `AppWizard stepperVariant="compact"`: a "Step 4 of 7" line
  over a thin segmented bar for many steps or a narrow screen; it has no step buttons (Back and
  the review's Edit buttons still go back).

## Save bars and links styled as buttons

`AppForm stickyActions` pins the form's actions (Discard, then Save) to the bottom of the scroll
container above `bottomNav`, with a polite status ("Unsaved changes", "All changes saved"), and
turns the unsaved-changes guard on. `AppButton external` with `href` is a plain new-tab link
styled as a button (`rel="noopener noreferrer"`, an external icon, "(opens in a new tab)" for
screen readers), never through the router link.

```tsx
<AppForm form={form} stickyActions>…</AppForm>
<AppButton href="https://status.example.com" external variant="outline">Status page</AppButton>
```

## Data states

Every panel that loads data has four states; write them all:

```tsx
{
  query.isPending ? (
    <AppLoadingState />
  ) : query.error ? (
    <AppErrorState
      error={query.error}
      onRetry={() => query.refetch()}
      retrying={query.isFetching}
    />
  ) : rows.length === 0 ? (
    <AppEmptyState title="No incidents" description="New incidents show here." />
  ) : (
    <IncidentList rows={rows} />
  );
}
```

`AppErrorState` takes any thrown error or an RFC 9457 problem (`status`, `title`, `detail`,
`correlationId`) and shows its title, detail and reference; a 401 shows "Sign in" through the
`useSignInHref` service. While data refreshes with rows on screen, pass `stale` rather than
blanking the content.

Charts, `AppTable`, `AppTimeline`, `AppKanban` and `AppStatTile` take `error` and `onRetry`
themselves and show a small inline "Couldn't load the data." with Retry, as a polite status (a
dashboard of failed charts does not interrupt with one alert each). They add the failure's words
only when it is a string (the app's own text) or has a ProblemDetails `title`; an `Error`'s
`message` ("Failed to fetch") is never shown. For the full display pass
`error={<AppErrorState error={error} />}`. `AppLoadingState`, `LoadingOverlay` and
`AppEmptyState` take `testId`; `AppEmptyState headingLevel={2}` puts an empty section in the
heading outline.

The library reads those fields **at the top level of the thrown value** (here, in `AppForm`'s
server errors and in `AppExportButtons`' error toast). If the app's API client nests the problem
(`class ApiError { status; problem }`), the title, detail, `errors` and `code` are lost. Fix it
once in the client, additively: copy `title`, `detail`, `errors`, `code` and the trace id (as
`correlationId`) onto the error itself, keeping the existing fields. Do not convert at each call
site.

## Render errors: AppErrorBoundary

A throw while rendering unmounts everything up to the nearest error boundary; without one the
screen goes blank. Wrap each route's content, and independent panels, in `AppErrorBoundary`
(`@techraq/ui-react/error-boundary` or `/feedback`):

```tsx
// The route's content, in the app shell:
<AppErrorBoundary scope="page" resetKeys={[location.pathname]}>
  <Outlet />
</AppErrorBoundary>;

// An independent panel (scope="section" is the default):
<AppErrorBoundary onReset={queryErrorReset}>
  <ScoresPanel />
</AppErrorBoundary>;
```

- The fallback is `AppErrorState` with Retry, which renders the children again (`onReset` runs
  first: TanStack Query's `useQueryErrorResetBoundary().reset`). A thrown ProblemDetails (a
  suspense query) shows as the failed request it is; a plain render bug says the page or section
  could not be shown, never the developer's message.
- A stale chunk (a lazy route whose file is gone after a deploy; `isStaleChunkError`) shows "A new
  version is available" with Reload instead of Retry.
- A `resetKeys` change (a new route, a new record id) resets it.
- Errors go to `services.reportError(error, info)` (`setup.md`), then `onError`. Event handlers
  and async code do not reach a boundary: show those errors where they happen.
- `fallback` replaces the default: an element, or `(error, reset) => ReactNode`.

## Asking before an action: useConfirm

```tsx
const confirm = useConfirm(); // @techraq/ui-react/confirm or /overlays; no provider needed
// Primary: confirm, then the caller acts (it owns the mutation, its errors and the navigation).
const remove = async () => {
  const ok = await confirm({
    title: `Delete ${form.name}?`,
    message: "Its answers are deleted too. This cannot be undone.",
    confirmLabel: "Delete",
    tone: "danger",
  });
  if (!ok) return;
  await api.deleteForm(form.id);
  navigate("/forms");
};
// With `action`: the dialog stays open and busy while it runs and shows a failure inline.
const removeInDialog = async () => {
  const ok = await confirm({
    title: "Delete?",
    tone: "danger",
    action: () => api.deleteForm(form.id),
  });
  if (ok) toast.success("Form deleted");
};
```

- Use `action` only when the dialog should show the busy state and the error; otherwise the
  caller acts after `await confirm(...)`.
- `message` renders outside the app's React tree (a root of its own on `<body>`): text or simple
  elements only. A router `Link` or a React Query hook inside it loses its context; put those in
  the page.
- `returnFocusId` sends focus to that element on close (before the opener / page-heading fallback).
- `testId` names the buttons `<testId>-cancel` and `<testId>-confirm` (default `confirm-cancel`,
  `confirm-ok`). Moving from `DialogProvider`: `dialog-no` and `dialog-yes` become these; the old
  ids cannot be kept.

- Resolves true once the person confirms and `action` fulfils, false on Cancel or Escape. While
  `action` runs the confirm button is busy (it keeps focus) and the dialog cannot be dismissed; a
  rejection shows its message (problem details read as `problemMessage` does) inside the dialog,
  and the person can confirm again or cancel. Do not also toast the error.
- Default labels are "Confirm" and "Cancel" (`confirmDefault`, `cancel` in `messages`); name the
  action in `confirmLabel` ("Delete") wherever there is one.
- Focus returns to the opener, or to the page heading when the opener has gone (a deleted row).
- `DialogProvider`, `ConfirmationDialog` and `useDialogContext` are deprecated in its favour (they
  keep working until 1.0); new code uses `useConfirm`.

## Recipes (patterns from the library's dev site)

- **Server-paged list with filters in the URL**: `AppTableToolbar` (search, Filters popover with
  `useFilterDraft`, applied-filter chips, result count) over `AppTable server={...}`; the URL is the
  single source of truth, a new search or filter resets to page 1, one request per state with an
  `AbortController`. Full code in `tables.md`.
- **Edit a record in a drawer**: a controlled `AppDrawer` whose `onOpenChange(false)` calls a
  `requestClose` that asks first when the form is dirty, through `UnsavedChangesDialog` with a
  local blocker `{ isBlocked, proceed, reset }`; the editor is keyed by the record id
  (`key={record.id}`) so it starts from that record; rows open with `tableRowActivation` and an
  Edit item in `tableRowActions`. Simpler when Escape, × and a click outside are the only ways to
  close: `confirmClose` on the drawer or dialog asks while a `useAppForm` form whose fields are
  inside is dirty (a plain `<form>` is enough; `useAppForm` may sit in the component that renders
  the drawer). Two guarded forms on one screen ask once per navigation.
- **Confirm, or act and offer Undo**: irreversible (delete) → `useConfirm()` with
  `tone: "danger"` and the request as `action` (below); `AppConfirmDialog` when the screen needs
  its own state (`loading` while the request runs, closed by the caller when it settles,
  `returnFocusId` pointing at the list heading). Reversible (archive) → act at
  once and `toast.success("Archived 3 orders", { action: { label: "Undo", onClick: restore } })`.
  Never both for one action. To commit a deferred change when the Undo window ends, pass
  `onClose: (reason) => reason !== "action" && commit()` (reasons: `timeout`, `dismiss`,
  `action`, `replaced`). `useUiToast()` (the provider's service) returns the toast's id and has
  `loading`, `promise` and `dismiss` with the library's toaster; an app's own service may not.
- **Dashboard**: `AppStatTile`s with `trend={{ text, direction, tone }}` (the text says the change
  and period; tone is never the only signal) over an `AppGrid` of `AppPanel`s holding charts
  (`charts.md`); a period picker (`AppSegmentedChoice`) drives one request per period.
- **Command palette**: `AppCommandPalette` opened by `useCommandPaletteShortcut(() =>
setOpen(true))` (Ctrl / Cmd + K), with `commands` and async `sources`.
- **Keyboard shortcuts**: one string per shortcut in AppKbd's syntax (`"Mod+S"`; Mod is Cmd on a
  Mac, Ctrl elsewhere), used for the hint and the binding alike. A button: `<AppButton shortcut="Mod+Enter"
bindShortcut onClick={send}>Send</AppButton>` (caps after the label, `aria-keyshortcuts`, the name
  stays "Send"). Menu items: `shortcut` on the item plus `bindShortcuts` on `AppDropdownMenu`,
  `AppMenuButton`, `AppSplitButton` (true or a region ref) or `AppContextMenu` (its area);
  `AppCommandPalette bindShortcuts` for commands. Anything else: `useHotkey("Mod+S", save,
{ scope: panelRef })`, which returns `{ text, ariaKeyShortcuts }` for a hint. Prefer a modifier;
  a single-character shortcut goes in a region scope, or on the page only with the user's setting
  in `UiServices.characterKeyShortcuts` (`accessibility.md`). Never add a second key listener for
  keys these already bind.
- **Wizard**: `AppWizard` with one `useAppForm`, each step listing the `fields` it validates
  before Next.
- **Form from JSON**: `DynamicForm` with `fields` / `sections` (`forms.md`).
- **A money field**: `<AppMaskedInput {...form.field.currency("budget")} mask="currency"
label="Budget" min={0} max={50000} />`: the value is a number (null when empty) in the
  provider's currency (`currency="EUR"` for another), formatted by Intl as it is typed; an amount
  outside `min` / `max` is kept and flagged, and the schema (`z.number().max(50000)`) refuses the
  save. In DynamicForm: `{ type: FieldType.Masked, maskedInputProps: { mask: "currency", min: 0,
max: 50000 } }`, which refuses the save itself. `AppTextBox format="Currency"` is for showing an
  amount, not editing one (its value is text).
- **Profile photo**: choose a file (`AppFileInput` with `accept`, or `AppFileDropZone`), edit it in
  `AppImageEditor` (from `@techraq/ui-react/image-editor`; lazy-load it, it is only needed on this
  screen), upload the JPEG Blob from `onSave` as `FormData` through the app's own API client (a
  logo with transparency: `outputType="image/png"`, or `"image/webp"`; JPEG puts it on white), then
  show the new URL in `AppAvatar src` and in `AppLayout`'s `user.picture` (both keep the initials
  while it loads and if it fails). Return the upload's promise from `onSave` so Save stays busy;
  report a failed upload yourself; `onError` means the browser could not read the file (HEIC from a
  phone): ask for a JPEG or PNG. The editor shows the file through an object URL, so the app's
  Content-Security-Policy needs `blob:` in `img-src` (`img-src 'self' blob:`); without it `onError`
  gets an `Error` named `ImageEditorBlockedError` (a configuration bug, not the user's file). The
  file input enforces `accept` and `maxSize` (add `maxSize={5 * 1024 * 1024}`); `onReject` reports
  a refused file if you want your own message.

```tsx
const AppImageEditor = lazy(() =>
  import("@techraq/ui-react/image-editor").then((m) => ({ default: m.AppImageEditor })),
);

function ProfilePhoto({ me }: { me: CurrentUser }) {
  const [file, setFile] = useState<File | null>(null);
  const upload = useUploadPhoto(); // the app's mutation: PUT /me/photo, returns the new URL
  return (
    <AppStack gap="md">
      <AppAvatar name={me.name} initials={me.initials} src={me.pictureUrl} size="lg" />
      <AppFileInput
        name="photo"
        label="Profile photo"
        accept="image/png,image/jpeg,image/webp"
        value={file}
        onValueChange={setFile}
      />
      {file && (
        <Suspense fallback={<AppLoadingState />}>
          <AppImageEditor
            file={file}
            shape="circle"
            outputSize={512}
            onCancel={() => setFile(null)}
            onError={() => toast.error("That file can't be opened. Choose a JPEG or PNG photo.")}
            onSave={async (blob) => {
              const form = new FormData();
              form.append("photo", blob, "photo.jpg");
              try {
                await upload.mutateAsync(form); // refreshes `me`, so AppLayout's user.picture updates
                setFile(null);
              } catch (error) {
                toast.error("The photo wasn't uploaded. Try again.");
              }
            }}
          />
        </Suspense>
      )}
    </AppStack>
  );
}

// In the shell: <AppLayout user={{ name, title, initials, picture: me.pictureUrl }} … />
```

- **Save a board move once**: `AppKanban`'s `onMove` reports every step (each arrow key in grab
  mode, and the restore after Escape): use it to keep `columns` current (`setColumns(move.nextColumns)`).
  Persist and offer Undo in `onMoveEnd`, which fires once per committed move (pointer drop, card
  menu, Space or Enter drop) with the net move (`fromColumnId`/`fromIndex` where it was picked up,
  `toColumnId`/`toIndex` where it landed); it does not fire on Escape or a move back to the start.
- **Today and tomorrow in one scheduler**: `AppScheduler` with `days={2}` (view "day") shows N
  consecutive days from `date` (a row per day, or with `resources` a column per day in each
  resource's row); the toolbar steps by N days, Page Up and Page Down move a block by a day. The
  week view ignores `days`.

## Tours and landmarks the app does not own

`AppTour` steps take `target` as a ref or as a function returning the element. For a part the
library renders (the `AppLayout` navigation), use a function:
`target: () => document.querySelector<HTMLElement>("nav[aria-label='Main']")`. Below the `lg`
breakpoint that navigation is in a closed drawer: open it in `onStepChange` before the step
shows, or the target is null and the popover has nothing to point at.

## Rules of thumb

- One primary button per area; destructive actions use `variant="danger"` (menus:
  `tone: "danger"`).
- `AppButton`'s `onClick` takes no event argument; it is `type="button"` unless you say
  `type="submit"`.
- An action the user may not take stays visible with its reason: `disabledReason="Needs the
Manager role"` on `AppButton`, `AppToggleButton`, `AppMenuButton`, `AppSplitButton`,
  `AppCheckbox`, `AppSwitch` (or on an `AppMenuItem`) keeps it focusable and does nothing when
  activated (a submit button does not submit; a checkbox or switch is not submitted), and gives
  the reason as the description plus a tooltip (a line under the label in a menu). Plain
  `disabled` still drops the control from the tab order and says nothing.
- Give repeated buttons distinct names (`ariaLabel="Edit Order SO-1001"`), never several plain
  "Edit" buttons.
- Every value control takes `readOnly`, which renders label and value as text: use it for view
  modes instead of a separate read-only layout. The text keeps `helperText`, and a Switch's or
  Checkbox's `description`, under the value (tied to it with `aria-describedby`).
