import { AppPagination, AppPanel, AppStack, AppTable, AppText, type AppTableColumn } from "@techraq/ui-react";
import type { usePagedQuery } from "../../paging";

type Paged<T> = ReturnType<typeof usePagedQuery<T>>;

export interface DataTableProps<T> {
  /** The table's id (prefixes its parts' ids and test ids). */
  id: string;
  /** The table's accessible name (its caption, hidden because the page has a heading). */
  label: string;
  columns: readonly AppTableColumn<T>[];
  /** The result of `usePagedQuery`: the current page, its loading and error state, and the pager. */
  paged: Paged<T>;
  getRowId: (row: T) => string;
  /** Names a row for assistive technology ("Open LAP-0042"). */
  getRowLabel?: (row: T) => string;
  /** Shown when the search or filters match no row. */
  emptyState?: { title: string; description?: string };
  /** Row height: "spacious" (52 px, the default here), "comfortable" or "compact". */
  density?: "comfortable" | "compact" | "spacious";
  /** The rows-per-page choices in the pager. */
  pageSizeOptions?: readonly number[];
  /** A heading on the panel above the table (omit when the page already has one). */
  title?: string;
  /** A coloured edge on a row for a state (also say the state in a cell). */
  getRowTone?: (row: T) => "ok" | "warn" | "bad" | "info" | "mute" | undefined;
  /** What the rows are called in the summary ("assets" gives "Showing 1–10 of 57 assets"). */
  itemName?: string;
}

/**
 * The application's list table: a bordered panel with a quiet uppercase header, roomy rows and a
 * footer that reads "Showing 11–20 of 57 assets" beside a pager (rows per page, previous and next,
 * page numbers with gaps). Paging and sorting happen on the server. Use it for every paged list:
 *
 *   const paged = usePagedQuery<Asset>("infra-assets", "/infra/assets");
 *   <DataTable id="assets" label="Assets" itemName="assets" columns={columns} paged={paged} getRowId={(a) => a.id} />
 *
 * The header look comes from the table tokens in apps/shell/src/index.css, so it follows the theme.
 */
export function DataTable<T>({ id, label, columns, paged, getRowId, getRowLabel, emptyState, density = "spacious", pageSizeOptions = [10, 25, 50], itemName = "results", title, getRowTone }: DataTableProps<T>) {
  const { query, server } = paged;
  const total = server.totalCount;
  const pageCount = Math.max(1, Math.ceil(total / server.pageSize));
  const from = total === 0 ? 0 : (server.page - 1) * server.pageSize + 1;
  const to = Math.min(server.page * server.pageSize, total);

  return (
    <AppPanel title={title} flush>
      <AppTable<T>
        id={id}
        label={label}
        hideCaption
        columns={columns}
        data={query.data?.items ?? []}
        getRowId={getRowId}
        getRowLabel={getRowLabel}
        getRowTone={getRowTone}
        density={density}
        loading={query.isPending}
        error={query.error}
        onRetry={() => void query.refetch()}
        emptyState={emptyState ?? { title: "Nothing to show", description: "Try another search or filter." }}
        server={server}
        enablePagination={false}
      />
      {/* The pager is compact: smaller control height and padding than the form fields (tokens set on the wrapper). */}
      {total > 0 ? (
        <div className="border-t border-border bg-(--tr-surface-muted) px-4 py-2.5 [--tr-button-height:2rem] [--tr-control-height:2rem] [--tr-control-padding-x:0.625rem]">
          <AppStack direction="row" justify="between" align="center" wrap gap="md">
            <AppText variant="muted">
              Showing {from}–{to} of {total.toLocaleString()} {itemName}
            </AppText>
            <AppPagination
              id={`${id}-pager`}
              label={`${label} pages`}
              page={server.page}
              pageCount={pageCount}
              onPageChange={server.onPageChange}
              pageSize={server.pageSize}
              pageSizeOptions={pageSizeOptions}
              onPageSizeChange={server.onPageSizeChange}
              pageSizeLabel="Rows per page"
              siblingCount={1}
              boundaryCount={1}
              disabled={server.stale}
            />
          </AppStack>
        </div>
      ) : null}
    </AppPanel>
  );
}
