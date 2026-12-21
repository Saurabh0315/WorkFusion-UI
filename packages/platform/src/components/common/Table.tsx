import { AppButton, AppPagination, AppPanel, AppStack, AppTable, AppText, type AppTableColumn } from "@techraq/ui-react";
import { tableColumns } from "@techraq/ui-react/table-features";
import { CirclePlus, SquarePen, Trash2 } from "lucide-react";
import { useState, type ReactNode } from "react";
import { useFieldArray, type ArrayPath, type Control, type FieldValues } from "react-hook-form";
import type { usePagedQuery } from "../../paging";
import { ConfirmDialog } from "./ConfirmDialog";

type PagedQuery<T> = ReturnType<typeof usePagedQuery<T>>;
type Paged<T> = Omit<PagedQuery<T>, "query"> & {
  query: Pick<PagedQuery<T>["query"], "data" | "error" | "isPending" | "refetch">;
};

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
  /** Shown when no rows match; null leaves the table body blank. */
  emptyState?: { title: string; description?: string } | null;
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
  /**
   * Adds an "Actions" column at the end of every row with an icon button per action. Return the actions for a row:
   * `[{ id: "edit", label: "Edit", kind: "edit", href: ... }, { id: "delete", label: "Delete", kind: "delete", onSelect: ... }]`.
   */
  actions?: (row: T) => RowAction[];
  /**
   * Lets the user drag a column edge to resize (default true). Resizable columns keep the exact pixel `size` you give them,
   * so a wide table scrolls sideways. Pass false for a table that fills the panel: `size` is then only a minimum width and the
   * columns share the available width. Fixed for the life of the table.
   */
  resizable?: boolean;
  /** Filters or other controls shown inside the card, above the column headers (the card supplies the padding and the divider). */
  toolbar?: ReactNode;
}

export interface RowAction {
  id: string;
  /** Names the button (its tooltip and accessible name). */
  label: string;
  /** Picks the icon. */
  kind: "edit" | "delete";
  /** Opens a page. */
  href?: string;
  /** Runs when clicked (use for delete, to open a confirmation). */
  onSelect?: () => void;
  /** Explains why an action is unavailable. */
  disabledReason?: string;
}

/** Every list table lets the user drag a column edge to widen or narrow it, and pick which columns show (a stable object: features cannot change while a table is mounted). */
const columnFeatures = { columns: tableColumns({ resizing: true }) };
/** The same without resizing, for tables that fill the panel (a stable object too). */
const fixedColumnFeatures = { columns: tableColumns({}) };

/**
 * The application's list table: a bordered panel with a quiet uppercase header, roomy rows and a
 * footer that reads "Showing 11–20 of 57 assets" beside a pager (rows per page, previous and next,
 * page numbers with gaps). Paging and sorting happen on the server. Use it for every paged list:
 *
 *   const paged = usePagedQuery<Asset>("infra-assets", "/infra/assets");
 *   <DataTable id="assets" label="Assets" itemName="assets" columns={columns} paged={paged} getRowId={(a) => a.id} />
 *
 * Drag the edge of a column header to widen or narrow that column; the column menu shows or hides columns.
 *
 * The header look comes from the table tokens in apps/shell/src/index.css, so it follows the theme.
 */
export function DataTable<T>({ id, label, columns, paged, getRowId, getRowLabel, emptyState, density = "spacious", pageSizeOptions = [10, 25, 50], itemName = "results", title, getRowTone, actions, resizable = true, toolbar }: DataTableProps<T>) {
  const { query, server } = paged;
  const allColumns: readonly AppTableColumn<T>[] = actions
    ? [
        ...columns,
        {
          id: "actions",
          header: "Action",
          enableSorting: false,
          align: "center",
          size: 96,
          minSize: 96,
          cell: ({ row }) => (
            <AppStack direction="row" gap="sm" justify="center">
              {actions(row.original).map((a) => (
                <AppButton key={a.id} iconOnly size="sm" variant="ghost" ariaLabel={a.label} href={a.href} onClick={a.onSelect} disabledReason={a.disabledReason}>
                  {a.kind === "delete" ? <Trash2 aria-hidden="true" /> : <SquarePen aria-hidden="true" />}
                </AppButton>
              ))}
            </AppStack>
          ),
        },
      ]
    : columns;
  const total = server.totalCount;
  const pageCount = Math.max(1, Math.ceil(total / server.pageSize));
  const from = total === 0 ? 0 : (server.page - 1) * server.pageSize + 1;
  const to = Math.min(server.page * server.pageSize, total);

  return (
    <AppPanel title={title} flush>
      {toolbar ? <div className="px-4 py-3">{toolbar}</div> : null}
      <AppTable<T>
        id={id}
        label={label}
        hideCaption
        columns={allColumns}
        data={query.data?.items ?? []}
        getRowId={getRowId}
        getRowLabel={getRowLabel}
        getRowTone={getRowTone}
        density={density}
        loading={query.isPending}
        error={query.error}
        onRetry={() => void query.refetch()}
        emptyState={emptyState === null ? undefined : emptyState ?? { title: "Nothing to show", description: "Try another search or filter." }}
        emptyText={emptyState === null ? "" : undefined}
        server={server}
        enablePagination={false}
        features={resizable ? columnFeatures : fixedColumnFeatures}
        {...(actions ? { initialState: { columnPinning: { right: ["actions"] } } } : {})}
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

// ---------------------------------------------------------------------------------------------
// Editable table (form rows)
// ---------------------------------------------------------------------------------------------

/** Column spans as whole class names, so Tailwind can see them. */
const wide: Record<number, string> = {
  1: "@6xl:col-span-1",
  2: "@6xl:col-span-2",
  3: "@6xl:col-span-3",
  4: "@6xl:col-span-4",
  5: "@6xl:col-span-5",
  6: "@6xl:col-span-6",
  7: "@6xl:col-span-7",
  8: "@6xl:col-span-8",
  9: "@6xl:col-span-9",
  10: "@6xl:col-span-10",
  11: "@6xl:col-span-11",
};

export interface EditableTableColumn {
  header: string;
  /** Adds the red asterisk after the header. */
  required?: boolean;
  /** How many of the table's 11 columns the column takes (the 12th holds the delete button). */
  span: number;
}

export interface EditableTableProps<T extends FieldValues> {
  /** `control` from react-hook-form's `useForm`. */
  control: Control<T>;
  /** The array field, for example "educations". */
  name: ArrayPath<T>;
  /** The header cells; their spans add up to 11. */
  columns: readonly EditableTableColumn[];
  /** A new, empty row. */
  createRow: () => Record<string, unknown>;
  /** The cells of row `index`, one per column, in order (Form* fields with `hideLabel`). */
  renderCells: (index: number) => ReactNode[];
  /** What the add button says to assistive technology (default "Add new row"). */
  addLabel?: string;
}

/**
 * The application's editable table, the form counterpart of DataTable: repeated rows bound to a
 * react-hook-form array, laid out as a table with a header, one line of fields per row and an add button at the
 * end. Use it where the user types several rows (education, work history, skills ...):
 *
 *   <EditableTable control={control} name="educations" columns={[{ header: "Degree", required: true, span: 6 }, ...]}
 *     createRow={() => ({ degree: null })} renderCells={(i) => [<FormSelect key="d" control={control} name={`educations.${i}.degree`} hideLabel ... />]} />
 *
 * DataTable shows server data you read; EditableTable collects data you type. The delete button appears once there is more than one row. When the table itself is narrower than 72rem
 * (a phone, a tablet, or a desktop with a wide sidebar) each row stacks into a card with the column headers as field labels.
 */
export function EditableTable<T extends FieldValues>({ control, name, columns, createRow, renderCells, addLabel = "Add new row" }: EditableTableProps<T>) {
  const { fields, append, remove } = useFieldArray({ control, name });
  const [removing, setRemoving] = useState<number | null>(null);

  return (
    <div className="@container overflow-hidden">
      {/* When the table's own width allows (6xl, 72rem), it reads as a table with a header band; narrower, each row becomes a card of labelled fields (two per line, one on a phone). */}
      <div className="hidden border-b border-border bg-(--tr-surface-muted) px-4 py-3 @6xl:block">
        <div className="grid grid-cols-12 items-center gap-4">
          {columns.map((c) => (
            <div key={c.header} className={`min-w-0 ${wide[c.span] ?? "@6xl:col-span-1"}`}>
              <AppText variant="strong">
                {c.header}
                {c.required ? <span className="ml-1 text-(--tr-bad-text)">*</span> : null}
              </AppText>
            </div>
          ))}
        </div>
      </div>
      {fields.map((field, index) => (
        <div key={field.id} className="border-b border-border px-4 py-4 last:border-b-0 @6xl:py-3">
          <div className="grid grid-cols-1 items-start gap-4 @2xl:grid-cols-2 @6xl:grid-cols-12">
            {renderCells(index).map((cell, i) => (
              <div key={columns[i]?.header ?? i} className={`min-w-0 ${wide[columns[i]?.span ?? 1] ?? "@6xl:col-span-1"}`}>
                <AppStack gap="sm">
                  <div className="@6xl:hidden">
                    <AppText variant="strong">
                      {columns[i]?.header}
                      {columns[i]?.required ? <span className="ml-1 text-(--tr-bad-text)">*</span> : null}
                    </AppText>
                  </div>
                  {cell}
                </AppStack>
              </div>
            ))}
            {fields.length > 1 ? (
              <div className="min-w-0 @2xl:col-span-2 @6xl:col-span-1">
                <AppStack direction="row" justify="end">
                  <AppButton iconOnly variant="ghost" ariaLabel={`Delete row ${index + 1}`} onClick={() => setRemoving(index)}>
                    <Trash2 aria-hidden="true" />
                  </AppButton>
                </AppStack>
              </div>
            ) : null}
          </div>
        </div>
      ))}
      <div className="border-t border-border bg-(--tr-surface-muted) px-4 py-3">
        <AppStack direction="row" justify="end">
          <AppButton iconOnly ariaLabel={addLabel} onClick={() => append(createRow() as never)}>
            <CirclePlus aria-hidden="true" />
          </AppButton>
        </AppStack>
      </div>
      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(open) => !open && setRemoving(null)}
        title="Delete this item?"
        message="Are you sure you want to delete this item?"
        tone="danger"
        confirmLabel="Delete"
        onConfirm={() => {
          if (removing !== null) remove(removing);
        }}
      />
    </div>
  );
}
