# Recipes: customize before you ask for a component

Each recipe is a need the library already meets through props, tokens, slots, render functions,
`features`, `defineTheme` overrides, the `UiProvider` `csp` option or plain composition. Check
here, and in the component's page (`<pkg>/docs/api/components/<Name>.md`), before concluding a
component is missing. Every recipe is: the need, the code, then its limits. Names are checked
against the contracts of this version; the guides named in the text hold the detail.

Rules for all of them: no `className` or `style` on a library component; colours only in
`defineTheme` input or a token override; the standard (WCAG 2.2 AA, the APG pattern) is not
loosened by a recipe. A change to a default look is always an opt-in (a prop, a variant or a
token), never a different default.

Contents: [Theme](#theme-and-tokens) · [Layout and forms](#layout-and-forms) ·
[Tables and lists](#tables-lists-and-boards) · [Display and charts](#display-and-charts) ·
[Small compositions](#small-compositions) · [Print and downloads](#print-and-downloads) · [Media marks](#media-marks-and-levels) · [Provider and text](#provider-and-text)

## Theme and tokens

### A plain panel (no header band)

Need: panels without the muted header band and the line under it.

```css
/* The app's theme CSS, after theme.css: every AppPanel */
:root {
  --tr-panel-header-bg: transparent;
  --tr-panel-header-border: transparent; /* transparent drops the line */
  --tr-panel-title-size: var(--tr-font-size-title);
}
```

```tsx
<AppPanel title="Activity" variant="plain">…</AppPanel> {/* one panel, and a tighter title gap */}
```

Limits: the tokens are an app-wide look and keep the named region and heading. `--tr-card-shadow`
and `--tr-card-radius` change the card itself. Without a `title` there is no header, but also no
region name.

### Plain read-only values (no box)

Need: a view-mode form (`readOnly`) that reads as a label over plain text, not a boxed field that
looks disabled. Every adapter draws a read-only control with the same labelled value box.

```css
/* The app's theme CSS, after theme.css: every read-only control */
:root {
  --tr-readonly-bg: transparent;
  --tr-readonly-border: transparent;
  --tr-readonly-padding: 0;
  --tr-readonly-min-height: 0;
}
```

Limits: an app-wide look; the label, group name and "On" / "Off" / "Yes" / "No" words stay
(`UiMessages`). Scope it to a view page with a class on the page's root instead of `:root`.

### A neutral sidebar for a pale brand colour

Need: the brand colour on buttons and links, a calm sidebar.

```ts
export const brandTheme = defineTheme({
  name: "acme",
  primary: "#F2C200", // pale: --tr-primary-text keeps text and icons readable
  overrides: {
    "nav-bg": "#F4F5F7",
    "nav-text": "#1F2933",
    "nav-text-muted": "#52606D",
    "nav-active-bg": "#E4E7EB",
    "nav-active-text": "#102A43",
    "nav-focus": "#102A43",
  },
  dark: { overrides: { "nav-bg": "#16191D", "nav-text": "#E4E7EB", "nav-active-bg": "#2A2F36" } },
});
```

Optionally set the hover and edge apart in the app's CSS (`--tr-sidebar-hover-bg`,
`--tr-sidebar-hover-text`, `--tr-sidebar-border`; `theming.md`).

Limits: log `brandTheme.warnings`: a value that fails contrast (WCAG 1.4.3, 1.4.11) is kept but
reported with `adjusted: false`. Give dark values too, or dark mode keeps the light sidebar's
derived ones.

### A stat figure in the text colour

Need: figures in the text colour, not the brand colour.

```tsx
<div className="[--tr-primary-text:var(--tr-text)]">
  <AppStack columns={3}>
    <AppStatTile label="Open orders" value="42" />
    <AppStatTile label="Late orders" value="3" variant="warn" note="1 more than last week" />
  </AppStack>
</div>
```

Limits: `--tr-primary-text` also colours selected labels and active links inside the wrapper, so wrap
the tiles only. Set it on a wrapper, not on `:root`, so the rest of the app keeps the brand.

### Keep the last valid theme

Need: a run-time theme request that fails must not blank or break the look.

```tsx
const [theme, setTheme] = useState<Theme>(brandTheme); // brandTheme: a module-level fallback
useEffect(() => {
  fetchTheme()
    .then((input) => setTheme(defineTheme(input)))
    .catch(() => {}); // keep the previous one
}, []);
<UiProvider theme={theme} … />;
```

Limits: `UiProvider theme` is a value: never pass `undefined` while loading. With TanStack Query use
`placeholderData: keepPreviousData` and the same fallback. `Theme` is exported from
`@techraq/ui-react/theme`.

### Dark first, with no flash

Need: dark by default, the visitor's stored choice wins, no light flash.

```html
<html lang="en" data-theme="dark">
  <head>
    <script src="/theme-boot.js"></script>
    <!-- classic, no async or defer -->
  </head>
</html>
```

```sh
techraq-ui-theme boot --storage-key app-theme --out public/theme-boot.js   # --check in CI
```

```tsx
const { mode, setMode } = useThemeMode({ storageKey: "app-theme" });
```

Limits: the attribute is the default; the script replaces it only when "light" or "dark" is
stored. Choosing "system" removes the attribute, which then follows the OS. Under a strict CSP the
`<script src>` file is allowed by `script-src 'self'`; the inline `themeModeScript()` needs a
nonce or hash (`setup.md`, `theming.md`).

### A brand font

Need: the brand's font everywhere.

```ts
defineTheme({
  name: "acme",
  primary: "#0B5FFF",
  fontSans: '"Inter Variable", system-ui, sans-serif',
});
```

```css
@font-face {
  font-family: "Inter Variable";
  src: url("/fonts/InterVariable.woff2") format("woff2");
  font-display: swap;
}
```

Limits: `fontSans` only names the font; bundle the file, and under a CSP allow `font-src 'self'`.

## Layout and forms

### A settings page

Need: a section menu on the left, sections with a heading and description.

```tsx
<AppTabs
  id="settings"
  label="Settings sections"
  orientation="vertical" // arrow Up and Down, APG tabs
  tabs={[
    { id: "profile", label: "Profile", content: <ProfileForm /> },
    { id: "notifications", label: "Notifications", content: <NotificationsForm /> },
  ]}
/>
```

Inside a section, a heading and description beside the fields:

```tsx
<AppGrid columns={{ base: 1, lg: 3 }} gap={6}>
  <AppStack gap="sm">
    <AppHeading level={3}>Profile</AppHeading>
    <AppText variant="muted">Shown to the other people on your team.</AppText>
  </AppStack>
  <AppGridItem span={{ base: 1, lg: 2 }}>
    <AppForm form={form}>…</AppForm>
  </AppGridItem>
</AppGrid>
```

Or `AppFormSection title description` (a fieldset: the title names the group) for each group of
one form.

Limits: route-based sections: `AppNav fill` in a column, with the `--tr-sidebar-*` tokens (not
`--tr-nav-*`) set on the wrapper: the nav tokens are resolved at `:root`. Tabs are for panels on
one page; sections with their own URL are links.

### Side-by-side fields in a vertical page

Need: two or three fields in one row.

```tsx
<AppForm form={form} layout="horizontal">
  {" "}
  {/* the default: a 12-column grid */}
  <AppFormField size={4}>
    <AppTextBox {...form.field.text("city")} inputType="text" label="City" />
  </AppFormField>
  <AppFormField size={4}>
    <AppTextBox {...form.field.text("region")} inputType="text" label="Region" />
  </AppFormField>
  <AppFormField size={4}>
    <AppTextBox {...form.field.text("postcode")} inputType="text" label="Postcode" />
  </AppFormField>
</AppForm>
```

Limits: `layout="vertical"` stacks one column and ignores `size`. A control in a row with no `size`
takes the whole row.

### A full-width submit button

Need: one wide Submit, as on a sign-in form.

```tsx
<AppForm form={form} hideActions>…</AppForm>
<AppButton type="submit" form={form.id} fullWidth>Sign in</AppButton>
```

### Two submit buttons on one form

Need: "Save draft" and "Publish" as different submits.

```tsx
<AppForm form={form} hideActions>…</AppForm>
<AppActionsBar label="Actions" hideLabel>
  <AppButton type="submit" form={form.id} variant="secondary" onClick={() => setIntent("draft")}>Save draft</AppButton>
  <AppButton type="submit" form={form.id} onClick={() => setIntent("publish")}>Publish</AppButton>
</AppActionsBar>
```

Read the intent in `onSubmit` (a ref or state set by the click). Limits: `onClick` takes no
event argument; the click runs before the submit.

### A save bar for a long form

Need: Save and Discard stay in reach, with the unsaved state announced.

```tsx
<AppForm form={form} stickyActions>
  …
</AppForm>
```

Limits: it sticks to the bottom of the scroll container above `AppLayout`'s `bottomNav`
(`--tr-bottom-nav-clearance`), announces "Unsaved changes" and turns the unsaved-changes guard on.
Controls get a scroll margin as tall as the bar, so a focused field is never hidden (WCAG 2.4.11).
It needs a scrolling ancestor that is the page (`AppLayout`'s `main` is no scroller).

### A sticky bar above the bottom navigation (not a form)

Need: a primary action pinned on a phone.

```tsx
<div className="sticky bottom-[var(--tr-bottom-nav-clearance,0px)] bg-card py-2">
  <AppActionsBar label="Order actions" hideLabel>
    <AppButton fullWidth>Check out</AppButton>
  </AppActionsBar>
</div>
```

Limits: read the token as `var(--tr-bottom-nav-clearance, 0px)`; it is set only while the bar
shows. Give the page enough end padding that the last content scrolls clear of it.

### Clear a dependent field

Need: change the country, empty the region, without marking it touched or invalid.

```tsx
onValueChange={(country) => {
  form.field.select("country").onValueChange(country);
  form.form.resetField("region"); // back to its default, untouched, no validation
}}
```

`form.form` is react-hook-form's `UseFormReturn`; `form.setFieldValue` touches the field by
design. Alternative: `form.form.setValue("region", "", { shouldValidate: false, shouldTouch: false })`.

### Extra context for assistive technology in a field's name

Need: a label that reads "Hours" on screen and "Hours, billable only" to a screen reader (a
visually hidden suffix).

`label` is a plain string on every control, on purpose: the same text is the visible label, the
field's accessible name (so it satisfies WCAG 2.5.3 Label in Name), and the words in the messages
built from it ("Clear Hours" on the clear button, the error summary's link).
It cannot carry markup, so there is no hidden part. Put the context where assistive technology
reads it right after the name: `helperText`, which is linked with `aria-describedby`.

```tsx
<AppTextBox
  {...form.field.text("hours")}
  inputType="number"
  label="Hours"
  helperText="Billable hours only"
/>
```

Limits: the helper text is visible too. A name that differs from the visible label is not
supported (`hideLabel` hides the whole label and leaves the field without visible text). If both
parts belong in the name, write them in the label ("Hours (billable only)").

### A wizard step that is an action

Need: a step such as "verify" that must succeed before Next.

```ts
const schema = z.object({
  email: z.email(),
  verified: z.literal(true, "Verify your email to continue."),
});
// steps: [{ id: "verify", title: "Verify", fields: ["verified"], render: (form) => (
//   <AppButton onClick={async () => { await api.verify(); form.form.setValue("verified", true); }}>Send the code</AppButton>
// ) }]
```

Next validates the step's `fields`, so it refuses until the action has set the boolean.

### A bottom sheet on a phone

Need: a dialog-like panel from the bottom on narrow screens.

```tsx
const narrow = useSyncExternalStore(
  subscribeNarrow,
  () => matchMedia("(max-width: 640px)").matches,
);
<AppSheet
  open={open}
  onOpenChange={setOpen}
  title="Filters"
  side={narrow ? "bottom" : "end"}
  size="md"
  footer={
    <AppButton form="filters" type="submit">
      Apply
    </AppButton>
  }
  confirmClose
>
  <form id="filters">…</form>
</AppSheet>;
```

Limits: `AppSheet` is `AppDrawer`; the bottom height follows `--tr-drawer-block-size-sm` to `-xl`.
`subscribeNarrow` is the app's `matchMedia("(max-width: 640px)")` listener.

### Telephone and web address fields

Need: the right on-screen keyboard and autofill.

```tsx
<AppTextBox {...form.field.text("phone")} inputType="text" inputMode="tel" autoComplete="tel" label="Phone" />
<AppTextBox {...form.field.text("site")} inputType="text" inputMode="url" autoComplete="url" label="Website" />
```

Validate with the schema (`z.url()`); `inputMode` and `autoComplete` serve WCAG 1.3.5.

### The date display format

Need: "18 Sep 2026" in one picker, or everywhere.

```tsx
<AppDatePicker {...form.field.date("due")} label="Due" dateFormat="dd MMM yyyy" />
<UiProvider dateTimeFormat={{ date: { day: "2-digit", month: "short", year: "numeric" } }} … />
```

Limits: the field reads `d`, `dd`, `M`, `MM`, `MMM`, `MMMM`, `y`, `yy`, `yyyy` and quoted text; any
other token is shown but not read. The provider option sets every date the library formats.

### Choice cards and time slots

Need: option cards with an icon, description and image; time slots under headings.

```tsx
<AppRadioGroup label="Plan" name="plan" appearance="cards" columns={3} value={plan} onValueChange={setPlan}
  options={[{ value: "basic", label: "Basic", description: "For one person", icon: <User aria-hidden="true" /> }, …]} />
<AppRadioGroup label="Time" name="slot" appearance="cards" columns="auto" options={slots.map((s) => ({
  value: s.id, label: s.time, group: s.part /* "Morning", "Afternoon" */ }))} />
```

Still native radios (or checkboxes in `AppCheckboxGroup`): one Tab stop, arrow keys, native submit.
Each `group` heading is a `role="group"` named by its visible text, in every appearance
(default, cards, segmented).

### A week strip that opens on the first week with free days

Need: `layout="week"` opens on today's week, but that week has nothing to choose.

```tsx
const first = days.find((d) => d.free)?.date; // "2026-09-28"
<AppCalendar
  layout="week"
  defaultWeek={first}
  isDateDisabled={(d) => !isFree(d)}
  value={day}
  onValueChange={setDay}
/>;
```

`defaultWeek` is the week shown first when nothing is selected; `defaultMonth` cannot do this
inside today's month (today's week wins there). A selected day still wins. Not shown in the month
layout.

## Tables, lists and boards

### A faceted filter panel

Need: filter groups with counts, Apply and Clear, as a sheet on a phone.

```tsx
const filters = useFilterDraft<OrderFilters>({ applied: state.filters, defaults: NO_FILTERS, onApply: (f) => update({ filters: f }) });
<AppTableToolbar … filters={{ ...filters, title: "Filter orders", children: (
  <AppCheckboxGroup label="Status" name="status" value={filters.draft.status} onValueChange={(status) => filters.patch({ status })}
    options={STATUS.map((s) => ({ value: s.id, label: `${s.label} (${counts[s.id] ?? 0})` }))} />
) }} appliedFilters={{ items: chips, onRemove: (id) => filters.remove(id as keyof OrderFilters), onClearAll: filters.clearApplied }} />
```

The count belongs in the label (the accessible name says it). For a phone, render the same group
inside `AppSheet side="bottom"` (above). `tables.md` has the full toolbar.

### Table cells that never wrap, relative time, images

```tsx
const time = useUiTime();
const relative = useUiRelativeTime();
const columns: AppTableColumn<Order>[] = [
  {
    id: "ref",
    header: "Order",
    accessorKey: "ref",
    cell: ({ row }) => <span className="whitespace-nowrap">{row.original.ref}</span>,
  },
  {
    id: "placed",
    header: "Placed",
    accessorKey: "placedAt",
    sortingFn: "date",
    cell: ({ row }) => (
      <time dateTime={row.original.placedAt} title={time.formatDateTime(row.original.placedAt)}>
        {relative(row.original.placedAt)}
      </time>
    ),
  },
  {
    id: "photo",
    header: "Photo",
    cell: ({ row }) => (
      <img
        src={row.original.photoUrl}
        alt={row.original.name}
        width={32}
        height={32}
        loading="lazy"
      />
    ),
  },
];
```

Call the hooks in the screen, not inside `cell`. A virtualized table already cuts a cell with an
ellipsis and a `title`. `getRowHref` may return `undefined` for a row without a page.

### A stronger horizontal-scroll cue

Need: the shadow at the edge of a table that scrolls sideways is too faint.

```css
/* The app's theme CSS, after theme.css: every AppTable that scrolls sideways */
:root {
  --tr-table-scroll-edge: var(--tr-text); /* the shadow's colour (default scrim) */
  --tr-table-scroll-edge-size: 1.25rem; /* its width (default 12 px) */
  --tr-table-scroll-edge-opacity: 0.25; /* Tailwind only (default 0.4) */
}
```

Unset, the tokens leave the default look exactly as it is. The cue is decoration; the scroll
region is already named and focusable. Limits: MUI reads the colour and the size, and draws the
shadow unfaded, so a colour with its own alpha is the way to soften it there. If the table seems
cut off with no cue at all, check that no app wrapper (`overflow: hidden`, or a fixed width on a
parent) clips the table's own scroll region: the table can only show a cue when it is the element
that scrolls.

### Row actions that stay in view

Need: a wide table scrolls sideways (a narrow screen, a drawer beside it) and the "more" menu
column must stay at the end edge.

```tsx
import { TABLE_ACTIONS_COLUMN_ID, tableColumns, tableRowActions } from "@techraq/ui-react/table-features";

<AppTable … features={{ columns: tableColumns(), rowActions: tableRowActions({ actions }) }}
  state={{ columnPinning: { right: [TABLE_ACTIONS_COLUMN_ID] } }} />
```

Limits: pinning needs the `columns` feature. The ids of the added columns are exported
(`TABLE_ACTIONS_COLUMN_ID`, `TABLE_SELECTION_COLUMN_ID`, `TABLE_EXPAND_COLUMN_ID`,
`TABLE_REORDER_COLUMN_ID`); use them, not their values, which may change. Pinning any column to
the end also pins the actions column, and pinning any to the start pins the selection, expand and
reorder columns. A pinned added column has a fixed width that fits its button, so its header word
("Actions") is kept for screen readers only.

### A kanban card that opens, and columns that fit

```tsx
<div className="board-fit"> {/* the CSS class is in theming.md, "Fit a kanban board to the width" */}
  <AppKanban … renderCard={(item) => <AppLink href={`/orders/${item.id}`}>{item.label}</AppLink>} />
</div>
```

Limits: put a link or a button in the card (it is the card's keyboard route; dragging keeps its
own grip and menu). `--tr-kanban-column-width` accepts any length; `theming.md` has the
`cqi` version for a container. Columns loaded a page at a time: `totalCount`, `onLoadMore`
(`screens.md`).

## Display and charts

### A reference band and a dashed comparison line

```tsx
<AppLineChart
  title="Revenue"
  series={[
    { id: "now", label: "This month", points: now },
    { id: "prev", label: "Last month", points: prev, tone: "mute" }, // later series get a dash and marker
  ]}
  features={{
    annotations: chartAnnotations({
      items: [
        { id: "target", axis: "y", value: 500, label: "Target" },
        { id: "band", axis: "y", from: 400, to: 600, label: "Target band" },
      ],
    }),
  }}
/>
```

Limits: `chartReferenceLines({ lines })` is the simpler dashed line (not focusable, no ranges). Tones
`ok`, `warn`, `bad` only when the line means that state. `AppAreaChart` fills every series, so
draw a comparison as a line chart.

### Stat tile density and a word value

```tsx
<AppGrid columns={{ base: 2, lg: 4 }} align="start">
  {" "}
  {/* start: tiles do not stretch to the tallest */}
  <AppStatTile density="compact" label="Status" value="On track" valueSize="text" />
  <AppStatTile density="compact" label="Open orders" value="42" />
</AppGrid>
```

`valueSize="text"` fits a word in a narrow tile; `actionLabel={false}` drops the "View" cue of a
tile with `href` or `onClick`; `--tr-stat-tile-min-width` sets the narrowest a tile gets. For a
row of plain figures `AppStatStrip` (`items`, `minItemWidth`) wraps by itself.

### An illustrated empty state and a neutral error

```tsx
<AppEmptyState media={<img src="/art/empty.svg" alt="" width={160} height={120} />} title="No orders yet" description="New orders show here." action={…} />
<AppErrorState tone="neutral" error={error} onRetry={refetch} showCorrelationId={false} />
```

`media` keeps the picture's own size; `alt=""` when decorative. `tone="neutral"` is the calm look;
the title and icon still say it is an error. Before `media` and `tone` (display opt-ins of this
round) use `icon={<img alt="" …/>}` and `AppEmptyState` with a Retry `action`.

## Small compositions

### A copy-to-clipboard button

```tsx
<AppButton
  iconOnly
  ariaLabel={`Copy ${code}`}
  variant="ghost"
  onClick={async () => {
    await navigator.clipboard.writeText(code);
    toast.success("Copied");
  }}
>
  <Copy aria-hidden="true" />
</AppButton>
```

The toast announces it (WCAG 4.1.3). `navigator.clipboard` needs a secure context.

### Facts in a drawer's card: two columns below 24rem

`AppKeyValue` puts labels beside their values once the list itself is 24rem wide (a container
query); a card in a 448 px drawer leaves it about 365 px, so it stacks. For short labels and values
keep the columns at any width:

```tsx
<AppKeyValue columns="always" labelWidth={96} items={facts} />
```

### A before and after diff

```tsx
<AppKeyValue
  items={[
    {
      label: "Name",
      value: (
        <>
          <del>
            <AppVisuallyHidden>Before: </AppVisuallyHidden>Old name
          </del>{" "}
          <ins>
            <AppVisuallyHidden>After: </AppVisuallyHidden>New name
          </ins>
        </>
      ),
    },
  ]}
/>
```

The hidden words, not colour or strikethrough alone, carry the meaning (WCAG 1.4.1).

### Top-bar overflow priority

```tsx
<AppLayout … topBarOverflowItems={[
  { id: "new", label: "New order", content: <AppButton>New order</AppButton>, onSelect: create, pinned: true },
  { id: "export", label: "Export", content: <AppButton variant="secondary">Export</AppButton>, onSelect: exportAll },
  { id: "help", label: "Help", content: <AppButton variant="ghost">Help</AppButton>, href: "/help" },
]} />
```

The order is the priority: items move into "More" from the end, so list the least used last; a
`pinned` item never moves. An action that must always show can stay in `topBarActions`.

### A top-navigation app shell

Need: an app with a header of links instead of a sidebar. `AppLayout` is sidebar-only, so compose
the shell from existing parts (the live screen is the recipe "A top-navigation app shell").

```tsx
<AppSkipLink /> {/* first in the document; targets #main-content */}
<header>
  <AppLink href="/">Northwind</AppLink>
  <AppNavTabs label="Primary" items={tabs} overflow /> {/* extra links collapse into "More" */}
  <AppButton ariaLabel="Search and commands" iconOnly variant="ghost" onClick={openPalette}><Search /></AppButton>
  <AppNotificationBell count={unread}>{/* a status block, then an AppList */}</AppNotificationBell>
  <AppMenuButton label="Aisha Rahman" items={userMenu} variant="ghost" startIcon={<AppAvatar name="Aisha Rahman" size="sm" />} />
</header>
<AppDrawer open={menuOpen} onOpenChange={setMenuOpen} title="Menu" side="start">
  <AppNav label="Main menu" sections={sections} />
</AppDrawer>
<main id="main-content" tabIndex={-1}>…</main>
```

Below a narrow width (your own `matchMedia` hook), show a menu button that opens the drawer in place
of the tabs, and close the drawer when the viewport grows. `AppCommandPalette` with
`useCommandPaletteShortcut` is the search trigger. Give the two navigations different names
(`Primary`, `Main menu`).

Limits: you own the landmarks, the breakpoint and the sticky behaviour; `AppLayout`'s top bar
(`stickyTopBar`, overflow priority, user block) is not available. If several apps want the same
shell, that is the case for a component.

### Markdown text

`<AppMarkdown>{text}</AppMarkdown>` renders headings, lists, tables, code, quotes and links from a
string without raw HTML (an unsafe link scheme is dropped). `resolveHref(target, kind)` maps a
relative link or image to the app's routes, `headingOffset` and `idPrefix` keep headings and ids
unique inside a page, and `headingSlug` sets the anchor ids.

## Print and downloads

### A page that prints (decision 0038)

Printing needs no component for the library's own parts: the sidebar, top bar, toaster, pager and
sort buttons leave the paper, panels and tables lose their shadows, a table taller than a page
breaks between rows and repeats its header, and a dark page prints in the light colours. For the
app's own content:

```tsx
<AppNoPrint><AppPrintButton /></AppNoPrint>          {/* on screen only */}
<AppPrintOnly><h1>Quarterly report, {date}</h1></AppPrintOnly> {/* on paper only; display:none on screen */}
```

- The page size and margins are the app's: `@page { size: A4; margin: 15mm; }`.
- A wide table: `AppTableColumn.printHidden` drops a low-value column from the paper
  (`{ id: "notes", header: "Notes", printHidden: true }`); cells wrap at word boundaries.
- A paged table prints only the rows of the current page. For "print all", load every row (or
  switch to the unpaged view), call `window.print()` once rendered, then go back.
- Only the open `AppTabs` panel prints: render the content that must print outside the tabs.
- `AppTable` header text case and size for paper or screen: `--tr-table-header-transform`,
  `--tr-table-header-size`.

### Download a file the server built

`AppExportButtons` (`tables.md`, "Export") already gives the busy button, the "Download started"
announcement and the error toast; give it an `onExport` that fetches with the app's own
credentials. For a download of the app's own, `downloadBlob(blob, fileName)` (from the root or
`@techraq/ui-react/utils`) saves a `Blob`; the request, its credentials and its errors stay the
app's.

## Media marks and levels

### A filmstrip of thumbnails as the carousel's picker

```tsx
<AppCarousel
  label="Test run steps"
  picker="thumbnails"
  slides={steps.map((step) => ({
    id: step.id,
    title: `Step ${step.n}: ${step.name}`, // the tab's name (else thumbnail.alt)
    thumbnail: { src: step.thumbUrl, width: 320, height: 200 },
    badge: step.failed ? <AppBadge tone="bad">Failed</AppBadge> : undefined, // under the thumbnail, part of the name
    tone: step.failed ? "bad" : undefined, // the thumbnail's border (the dot in the dot pickers)
    content: <img alt={step.alt} src={step.url} width={1280} height={800} />,
  }))}
/>
```

Same roles and arrow keys as `picker="tabs"`. The thumbnail height is
`--tr-carousel-thumbnail-height` (default 4 rem; `2.5rem` for a seven-up strip). "Follow the
newest" is the app's: control `index` and stop following once `onIndexChange` reports a slide
other than the last.

### A mark on an image tile, a level on a timeline entry

`AppImageListItem` takes `badge` (text or an `AppBadge`, over the tile's top end corner) and
`tone` (the tile's outline); say the meaning in text too (WCAG 1.4.1). `AppTimelineItem.tone`
is the status scale `ok | info | warn | bad | mute` (plus `default`, and `alert` = `bad`); the
level is read before the entry ("Warning: "). New props use `AppBadge`'s scale; older
components keep their own spellings (`AppProgressBar` `primary | ok | warn | bad`, a button
`primary | danger`), so map a status once in the app.

## Provider and text

### A strict Content Security Policy

`<UiProvider csp={{ inlineStyles: "blocked" }}>`, `z.config({ jitless: true })`, the boot script
as a file and `fontSans` with a bundled font: `setup.md`.
