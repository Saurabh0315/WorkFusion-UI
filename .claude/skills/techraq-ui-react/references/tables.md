# Tables

`AppTable` (import from `@techraq/ui-react/table`, with `AppTableToolbar`, `AppExportButtons`,
`useFilterDraft`) renders a real `<table>` named by its `label` (its `<caption>`; `caption` is the deprecated alias). Its props are on
`<pkg>/docs/api/components/AppTable.md`; the feature functions come from
`@techraq/ui-react/table-features` and their option types are in
`<pkg>/dist/contract/table.d.ts` (`Table…Options`).

## Columns

```tsx
import { AppBadge, type AppTableColumn } from "@techraq/ui-react/table";
import { FormatDataType } from "@techraq/ui-react/utils";

const columns: AppTableColumn<Order>[] = [
  { id: "number", header: "Order", accessorKey: "number", getHref: (o) => `/orders/${o.id}` },
  { id: "placedAt", header: "Placed", accessorKey: "placedAt", format: FormatDataType.DateTime },
  {
    id: "status",
    header: "Status",
    accessorKey: "status",
    enableSorting: false,
    cell: ({ row }) => (
      <AppBadge tone={tone(row.original.status)}>{label(row.original.status)}</AppBadge>
    ),
  },
  {
    id: "total",
    header: "Total",
    accessorKey: "total",
    align: "right",
    format: FormatDataType.Currency,
  },
];
```

- TanStack vocabulary: `id`, `header` (a string), `accessorKey` / `accessorFn`, `cell: ({ row }) =>`
  (`row.original` is the record), `size`, `minSize`, `maxSize`, `enableSorting`, `enableHiding`.
- `format` formats through Intl in the provider's locale and zone: `DateTime` (a UTC ISO instant,
  shown in the provider's zone), `Date` (a `yyyy-MM-dd` date, never shifted), `Number`,
  `NumbersWithCommas`, `Decimal`, `Percent`, `Hours`, `Currency`. **`Currency` follows the
  provider's `currency`** (US dollars when it has none); a column's own `currency` (`"JPY"`, or
  `{ fractionDigits: 0 }`) overrides it for that column. A `CurrencyFormat` also takes
  `notation: "compact"` ("$1.2M") and `trailingZeros: "stripIfInteger"` ("$1,200").
- `getHref` makes the cell a link (through the injected router link); it may return `undefined`
  to leave that row's cell as plain text. `cell` is a render prop called by the table, not a
  component mounted in the tree: if React lint reports `react/no-unstable-nested-components` on
  it, set `allowAsProps: true` for that rule (this library does:
  `"react/no-unstable-nested-components": ["warn", { allowAsProps: true }]`). Define `columns` at module
  level or in `useMemo`: a new array every render rebuilds the table model.
- Totals: a column's `totalValue(rows)` (and `totalCell`) with `showTotals` on the table.

## Client mode (all rows in memory)

```tsx
<AppTable<Order>
  id="orders"
  label="Orders"
  columns={columns}
  data={orders}
  getRowId={(o) => o.id}
  getRowLabel={(o) => `Order ${o.number}`}
  defaultSort={{ id: "placedAt", desc: true }}
/>
```

The table sorts and pages `data` (page size 10, options 10 / 25 / 50; `enablePagination={false}`
to show all). `id`, `label`, `columns`, `data` and `getRowId` are required. `getRowLabel` names
the row's checkbox, menu, expand and drag controls ("Actions for Order SO-1001"): give it whenever
the table has any of them. `hideCaption` hides the caption (the `label`) visually only. `error` with `onRetry` shows a light inline error in the body (or after the rows; an element as `error`, such as `<AppErrorState />`, is shown as-is), and `filteredEmptyState` replaces `emptyState` when the filter matches none (default "No matches" with "Clear filters").

`getRowTone={(row) => "bad" | "warn" | ... | undefined}` draws a 3 px leading edge on the row (on
its card in the card layout) in the tone's solid colour, for a state such as a job's priority.
Opt-in; the edge is decorative (no ARIA, no layout shift, follows RTL), so the row must also say
the state in a cell's text or glyph (WCAG 1.4.1). Do not build the edge in a `cell`: padding,
virtualised rows and cards break it.

## Server mode (the server pages and sorts)

```tsx
<AppTable<Order>
  id="orders"
  label="Orders"
  columns={columns}
  getRowId={(o) => o.id}
  data={page?.items ?? []}
  loading={page === undefined} // first load: skeleton rows
  pageSizeOptions={[10, 25, 50]}
  emptyState={{
    title: "No orders match",
    description: "Try another search, or clear the filters.",
  }}
  server={{
    totalCount: page?.totalCount ?? 0,
    page: state.page, // 1-based
    pageSize: state.pageSize,
    sort: state.sort, // { id, desc } | undefined
    stale: isFetchingNewState, // old rows stay, dimmed, while the next page loads
    onPageChange: (page) => update({ page }),
    onPageSizeChange: (pageSize) => update({ pageSize, page: 1 }),
    onSortChange: (sort) => update({ sort, page: 1 }), // undefined = unsorted (third click)
  }}
/>
```

- Keep page, size, sort, search and filters in the URL (the router's search params) and derive
  the request from them; a new search or filter goes back to page 1; one request per state, aborted
  when the state changes (`AbortController`, or TanStack Query with `placeholderData:
keepPreviousData` and `isPlaceholderData` as `stale`).
- A header click cycles ascending, descending, unsorted: `onSortChange` receives `undefined`. Pass
  `allowUnsorted={false}` if the API always needs a sort.
- `enableMultiSort`: Shift + click (or Shift + Enter) adds a sort level; read every level from
  `server.sorting` / `server.onSortingChange` (`onSortChange` gets the primary one).
- `tableSelection` in server mode: "Select all 1,234 rows" sets the state's `allMatchingSelected`;
  apply the bulk action to the query, not only to `selectedIds`.
- `tableVirtualization` is ignored in server mode.

## The toolbar: search, filters, result, export, bulk actions

```tsx
const filters = useFilterDraft<OrderFilters>({
  applied: state.filters, defaults: NO_FILTERS, onApply: (next) => update({ filters: next }),
});

<AppTableToolbar
  label="Orders toolbar"
  search={{ label: "Search orders", name: "orders-search", value: search, onChange: setSearch }}
  filters={{ ...filters, title: "Filter orders", children: (
    <AppMultiSelect label="Status" name="status" options={STATUS_OPTIONS}
      value={filters.draft.status} onValueChange={(status) => filters.patch({ status })} />
  ) }}
  appliedFilters={{ items: chips, onRemove: (id) => filters.remove(id as keyof OrderFilters),
    onClearAll: filters.clearApplied }}
  result={{ count: page?.totalCount, fetching: stale, countText: (n) => `${n} orders` }}
  actions={<AppExportButtons formats={…} onExport={…} />}
/>
```

Debounce the search before writing it to the URL: `searchDebounceMs={300}` calls
`search.onChange` once the typing pauses (write it replacing the history entry).
`selection={{ count, actions, onClear }}` shows a bulk bar while rows are selected (add
`placement: "floating"` to pin it to the viewport's bottom as a toolbar, so the table does not
move; give the page an end padding of `var(--tr-floating-bar-clearance, 0px)`);
`columns={{ columns, columnVisibility, onColumnVisibilityChange }}` adds a Columns menu.

## Columns for paper and for assistive technology

- `hideHeader: true` keeps the header text as the column's name for screen readers and hides it
  (an actions column); the column is then not sortable.
- `printHidden: true` leaves the column off the printed page (`recipes.md`, "A page that prints").
- With `tableCards`, the card list's bar shows "Expand all rows" as text beside the chevron.

## Cell recipes and rows without a link

No column option is needed for these; `cell` returns your node: one line,
`<span className="whitespace-nowrap">`; relative time, `useUiRelativeTime()` and `useUiTime()`
called in the screen (never inside `cell`) and `<time dateTime={iso} title={time.formatDateTime(iso)}>`
with `sortingFn: "date"`; an image, `<img alt={name} width height loading="lazy">`.
`getRowHref` may return `undefined` (`(row) => string | undefined`): that row has no link and its
first cell stays text, in the table and the card layouts. Keep a result line out of the way of an
error: show `result` only while `error` is not set.

## Saving a reorder once

`tableRowReorder`'s `onRowReorder(nextIds, move)` reports every step (each arrow key of a keyboard
move, the restore after Escape): use it to keep the rows in order on screen. Save in
`onRowReorderEnd(nextIds, move)`, which fires once per committed move (a pointer drop, a menu
action, the Space or Enter drop of a keyboard move) with the net move, and not on Escape or a move
back to the start. `useReorder` (lists) has the same pair, `onReorder` and `onReorderEnd`, as does
`AppKanban` (`onMove`, `onMoveEnd`).

```tsx
features={{ rowReorder: tableRowReorder<Task>({
  onRowReorder: (ids) => setRows(sortByIds(rows, ids)),
  onRowReorderEnd: (ids) => saveOrder(ids),
}) }}
```

## Cards on narrow screens: where each column goes

With `tableCards`, a column's `card` places its value on the card: `"title"` (the heading, the
card's accessible name and row link; default the first column), `"subtitle"`, `"badge"`,
`"meta"`, `"actions"` (the cell's controls at the card's foot), `"field"` (a label and value,
the default) or `"hidden"`. Each placed value keeps its column header as a visually hidden label.
While no column sets `card`, cards look as before; the table layout ignores it. Use
`basis: "container"` to decide on the table's own width (a table in a side panel or drawer).
Editable grid cells stay read-only on cards.

```tsx
const columns: AppTableColumn<Order>[] = [
  { id: "ref", header: "Order", accessorKey: "ref", card: "title" },
  { id: "status", header: "Status", accessorKey: "status", card: "badge", cell: … },
  { id: "placed", header: "Placed", accessorKey: "placedAt", format: FormatDataType.DateTime, card: "meta" },
  { id: "internal", header: "Internal note", accessorKey: "note", card: "hidden" },
];
<AppTable … features={{ cards: tableCards() }} />
```

## Saved views

`useSavedViews({ views, defaultViewId, state, onApply, onChange })` keeps the active view and a
`modified` flag over the table state the app already holds (the AppTable snapshot or
`useListState().state`); `apply`, `reset`, `save`, `saveAs(name)`, `rename`, `remove` and
`setDefault` call `onChange(data, change)`, and the app stores the views (server, URL or local
storage; the library stores nothing). Build the picker from `AppMenuButton` with a radio group of
the views; name the trigger "View: Open orders (modified)". Import it from `@techraq/ui-react/saved-views`
(also in `/table`).

```tsx
const views = useSavedViews({
  views: savedViews, // [{ id, name, state }] from the app's store
  defaultViewId,
  state: list.state, // useListState().state, or AppTable's onStateChange snapshot
  onApply: (state) => list.setState(state),
  onChange: (data, change) => store.write(data, change), // { views, defaultViewId }; the library stores nothing
});
// views.activeView, views.modified, views.apply(id), views.saveAs("Late orders") ...
```

## Export

Two cases; pick by what the user must get:

- **What the table holds** (client mode: every filtered, sorted row; server mode: only the loaded
  page): `useTableExport` builds a CSV in the browser. Import it from
  `@techraq/ui-react/table-export` when the table uses no other feature (4.7 kB instead of the
  whole `/table-features` entry).

  ```tsx
  const csv = useTableExport({ fileName: "orders" });
  <AppTable … features={{ export: csv.feature }} />
  <AppTableToolbar … actions={<AppExportButtons formats={csv.formats} onExport={csv.onExport} />} />
  ```

- **Every row matching the query on the server** (the usual need in server mode): the server
  builds the file. Give `AppExportButtons` the formats and an `onExport(formatId)` that downloads
  from the API with the current search, filters and sort; it shows a busy button, announces
  "Download started", and turns a rejection into an error toast with the problem's message.

  ```tsx
  <AppExportButtons
    formats={[{ id: "csv", label: "Export CSV" }]}
    onExport={async () => {
      const response = await fetch(`/api/orders/export?${queryString(state)}`);
      if (!response.ok) throw await response.json(); // a problem details body -> error toast
      downloadBlob(await response.blob(), "orders.csv"); // from @techraq/ui-react (utils)
    }}
  />
  ```

## Features (opt-in, decision 0022)

A plain table has none of these. Each is made by its function with its own options and passed in
`features`, keyed by kind. **Options are never table props** (`enableColumnResizing`,
`renderDetail`, `virtualize`, `selection`, `rowActions` as props do not exist).

| Kind: function                                                       | Gives                                                                                       | Options                                                                                                      |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `selection: tableSelection()`                                        | checkbox column; ids in the state's `selectedIds` (kept across pages)                       | `mode: "single" \| "multiple"`, `isRowSelectable(row)`, `cascade?`, `selectAllMatching?`                     |
| `rowActions: tableRowActions<T>({ actions })`                        | a "more" menu per row; the same on right-click (below)                                      | `actions: (row) => AppMenuItem[]`, `contextMenu?`, `contextMenuOnLinks?`                                     |
| `rowActivation: tableRowActivation<T>({ onActivate })`               | rows are one tab stop; Enter / Space opens one                                              | `onActivate(row)`, `getRowLabel?`                                                                            |
| `columns: tableColumns()`                                            | visibility, pinning; resizing                                                               | `resizing?: boolean`, `sticky?: string[]`                                                                    |
| `expansion: tableExpansion<T>({ … })`                                | detail rows or nested rows                                                                  | `renderDetail?`, `getSubRows?`, `getRowCanExpand?`, `loadChildren?`, `hasChildren?`, `expandAll?`            |
| `filtering: tableFiltering()`                                        | client filtering by the state's `globalFilter` / `columnFilters`                            | `filterFns?`, `manual?`                                                                                      |
| `virtualization: tableVirtualization()`                              | only visible rows in the DOM (client mode, with `enablePagination={false}` and `maxHeight`) | `rowHeight?`, `overscan?`                                                                                    |
| `cards: tableCards()`                                                | rows as cards on narrow screens                                                             | `layout?: "cards" \| "auto"`, `breakpoint?`, `basis?: "viewport" \| "container"`                             |
| `grid: tableGrid<T>({ … })`                                          | APG data grid, editable cells, copy                                                         | `editors?`, `onCellEdit?`, `readOnly?`, `isCellEditable?`, `cellSelection?`                                  |
| `grid: tableTreeGrid<T>({ … })` (+ `tableExpansion({ getSubRows })`) | APG tree grid                                                                               | `editors?`, `onCellEdit?`, `readOnly?`                                                                       |
| `rowReorder: tableRowReorder<T>({ onRowReorder })`                   | drag handle + Move menu items                                                               | `onRowReorder(nextIds, move)`, `onRowReorderEnd?(nextIds, move)`, `canMove?`                                 |
| `columnReorder: tableColumnReorder()`                                | movable columns                                                                             | `canMove?`                                                                                                   |
| `live: tableLive<T>({ handle, mode })` (+ `tableVirtualization()`)   | a live feed pushed through `useTableLive()` (`data={[]}`, `enablePagination={false}`)       | `mode` (`"append"` or `"prepend"`), `maxRows?`, `anchor?`, `getRowId?`, `onAtTopChange?`, `onNewRowsChange?` |
| `export: useTableExport().feature`                                   | client CSV (above)                                                                          | `fileName?`, `includeTotals?`                                                                                |

- **The added columns have exported ids** (from `@techraq/ui-react/table-features`):
  `TABLE_SELECTION_COLUMN_ID`, `TABLE_EXPAND_COLUMN_ID`, `TABLE_REORDER_COLUMN_ID`,
  `TABLE_ACTIONS_COLUMN_ID`. Name them in the state's `columnPinning` (or `tableColumns`'s
  `sticky`), never by their string values: `columnPinning: { right: [TABLE_ACTIONS_COLUMN_ID] }`
  keeps the row actions at the end edge (recipes.md, "Row actions that stay in view"). Pinning
  any column to an edge also pins the added columns on that edge.
- **The set of kinds is fixed for a mounted table** (features are hooks). Do not add or remove a
  key conditionally (`features={{ ...(canEdit && { grid: … }) }}`); give the table a new `key` when
  the set must change. Option values may change on any render; memoise the `features` object when
  its callbacks are stable anyway.
- `onRowClick` is mouse-only: pair it with `getRowHref` (a link cell) or use
  `tableRowActivation` so keyboard users can open rows.

### Row context menu

`tableRowActions({ actions, contextMenu: true })` opens the same items as the "more" menu on a
right-click on the row and on Shift + F10 or the Menu key while focus is in it (the focused row
with `tableRowActivation`, a grid cell, a control in the row). Do not wrap the table or its rows
in `AppContextMenu` yourself.

```tsx
features={{
  rowActions: tableRowActions<Order>({
    contextMenu: true,
    actions: (order) => [
      { id: "open", label: "Open", href: `/orders/${order.id}` },
      { id: "cancel", label: "Cancel order", tone: "danger", onSelect: () => cancel(order) },
    ],
  }),
}}
```

- The menu is the row's own, named "Actions for <getRowLabel>", with the moves of
  `tableRowReorder` after the app's items; focus returns where it was when it closes.
- With several rows selected, a right-click opens the clicked row's items, not a bulk menu: bulk
  actions go in the bulk bar (`AppTableToolbar`'s `selection={{ count, actions, onClear }}`).
- Links keep the browser's link menu (Open in new tab, Copy link): a right-click on the
  `getRowHref` link or a column's `getHref` link shows it, the rest of the row shows the row's
  menu. `contextMenuOnLinks: true` opens the row's menu on links too (the browser's link menu is
  then out of reach on the table).
- Text fields (grid editors, inputs in cells) and rows whose `actions` return nothing keep the
  browser's menu.
- The "more" column stays: it is the visible and touch way to the same actions.
- Works with windowed rows, pinned columns, cards, and on every adapter (MUI and Fluent draw
  their own menu where they have one, else the Tailwind one).

## State

What the viewer changes is one snapshot: `sorting`, `pagination`, `columnVisibility`,
`columnSizing`, `columnPinning`, `columnOrder`, `expanded`, `globalFilter`, `columnFilters`,
`selectedIds`. Control any part with `state`, seed the rest with `initialState`, and read the whole
snapshot in `onStateChange` (ready to save as a view). Controlled selection:

```tsx
<AppTable … features={{ selection: tableSelection() }}
  state={{ selectedIds }} onStateChange={(s) => setSelectedIds(s.selectedIds ?? [])} />
```

## List state in the URL

`useListState({ searchParams, setSearchParams, schema })` (from `@techraq/ui-react/table`) keeps a
list's sort, page, search and filters in the URL through the app's router, so a list can be
bookmarked and survives a reload. Pass it the router's search params (React Router's
`useSearchParams()`), a module-level `schema`, and spread the result into the table:

```tsx
const [searchParams, setSearchParams] = useSearchParams();
const list = useListState({ searchParams, setSearchParams, schema: ORDERS_SCHEMA });
<AppTable server={{ ...list.server, totalCount }} state={list.state} onStateChange={list.setState} … />
```

`readListState` / `writeListState` do the same without a hook (loaders, links). The URL
parameters the schema does not own are kept, also an app's own `q`, `sort` or `dir` when the
schema has no search or no `sortable`, and two changes made in the same tick (a search and a sort)
compose instead of the second undoing the first.

## Performance

Memoise `data` and `columns`, keep `getRowId` cheap, virtualise long client lists
(`tableVirtualization` + `enablePagination={false}` + `maxHeight`), and page large sets on the
server instead. For a live feed (rows arriving every second, up to about 100,000), use `tableLive`
with a `useTableLive()` handle instead of a new `data` array per batch: a batch then costs a few
milliseconds, not a row-model rebuild.
