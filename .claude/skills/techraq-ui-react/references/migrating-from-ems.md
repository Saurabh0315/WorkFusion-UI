# Migrating EMS code from `components/ems`

The library is EMS's `src/frontend/Ems.Web/src/components/ems` (EMS commit `a3da34d2`) with
neutral names, a naming pass (0.2.0), opt-in table features (0.3.0) and new components that
replace some EMS files. The complete, authoritative list is `<pkg>/MIGRATING-FROM-EMS.md`:
read its sections for what you touch. This page is the working order and the changes screens hit
most.

## The switch (once, for the whole app)

Follow "Checklist for switching EMS" in `MIGRATING-FROM-EMS.md`: dependency and `.npmrc`,
`resolve.dedupe`, imports, identifiers, `index.css` (`theme.css` + `@source`, remove the copied
variables), `theme={presets.navy}` on `UiProvider` (keeps the EMS look), the optional MUI adapter
via `registerAdapter`, strings in specs (`ems-user-menu` → `user-menu`, `ems-page-heading` →
`page-heading`), answer sets moved into EMS, delete `components/ems`, then `tsc -b`, tests, check,
build, axe, e2e smoke, `Validate-Change.ps1`.

## One screen or feature

1. **Imports.** `@/components/ems` (and relative `../components/ems`, deep paths such as
   `components/ems/lib/...`) → `@techraq/ui-react` (or a narrower entry, `imports.md`). If a name
   is not exported, ask for it; never deep-import.
2. **Renames, longest first, whole words** (a selection; the full tables are in the migration
   doc and `docs/naming-pass.md` of the library repo):

   | EMS                                                                                                                                      | Library                                                                                                          |
   | ---------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
   | `EmsUiProvider`, `useEmsServices`, `useEmsToast`, `useEmsTime`, `EmsUiServices`                                                          | `UiProvider`, `useUiServices`, `useUiToast`, `useUiTime`, `UiServices`                                           |
   | `useEmsForm`, `EmsForm`, `EmsFormApi`                                                                                                    | `useAppForm`, `AppForm`, `AppFormApi`                                                                            |
   | `IDropDownOption`, `IRadioOption`                                                                                                        | `Option` (`{ value, label }`)                                                                                    |
   | `FormatDataTypesEnum.X`, `CustomElementTypes.X`                                                                                          | `FormatDataType.X`, `FieldType.X`                                                                                |
   | `isClearable`, `isLabelHidden`, `isSearchable`, `isLoading`, `isReadonly`, `isRequired` (DynamicForm), `isSelectAll`                     | `clearable`, `hideLabel`, `searchable`, `loading`, `readOnly`, `required`, `showSelectAll`                       |
   | column `headerName`, `cellTemplate: (row) =>`, `formatType`, `isEnableSorting`, `isStickyColumn`                                         | `header`, `cell: ({ row }) =>` (use `row.original`), `format`, `enableSorting`, `tableColumns({ sticky: [id] })` |
   | table `isPaginationEnabled`, `isSortingEnabled`, `isManualPagination`, `currentPageNo`, `onRowsPerPageChange`, `isStale`, `emptyMessage` | `enablePagination`, `enableSorting`, `manualPagination`, `pageIndex`, `onPageSizeChange`, `stale`, `emptyText`   |
   | DynamicForm `properties`, `model`, `onSave`, `validationSchema`, `enableButtons`, `saveButtonText`; field `labelName`, `propertyName`    | `fields`, `defaultValues`, `onSubmit`, `schema`, `showActions`, `submitLabel`; `label`, `name`                   |
   | `pageButtons`, `headerRight` / `headerAction`, `leadingIcon`                                                                             | `actions`, `headerActions`, `startIcon`                                                                          |
   | `AppButton size="small"`, `color="secondary"`                                                                                            | `size="sm"`, `variant="secondary"` (drop `color="primary"`)                                                      |
   | `tone="navy"` (progress bar, score pill, charts)                                                                                         | `tone="primary"`                                                                                                 |
   | `setDialog({ isOpen, text, handler, yesBtnText })`, buttons `"Yes"` / `"Outside"`                                                        | `setDialog({ open, description, onClose, yesLabel })`, buttons `"yes"` / `"dismiss"`                             |
   | `AppConfirmDialog pending`                                                                                                               | `loading`                                                                                                        |
   | `--ems-*` CSS variables, `--tr-navy`                                                                                                     | `--tr-*`, `--tr-primary` (map in "Theming (0.2.0)")                                                              |

3. **Table features (0.3.0).** Table props that were features become `features` entries:
   `selection={{ selectedIds, onSelectedIdsChange, isRowSelectable }}` →
   `features={{ selection: tableSelection({ isRowSelectable }) }}` (it receives the row; an id
   predicate is `isRowIdSelectable`) with
   `state={{ selectedIds }}` and `onStateChange={(s) => setSelectedIds(s.selectedIds ?? [])}`;
   `rowActions={(row) => items}` → `features={{ rowActions: tableRowActions({ actions: (row) =>
items }) }}`; `enableColumnResizing`, `renderDetail`, `getSubRows`, `virtualize`, `layout`,
   `cardBreakpoint`, `manualFiltering` → `tableColumns`, `tableExpansion`, `tableVirtualization`,
   `tableCards`, `tableFiltering` options; `columnVisibility`, `columnSizing`, `expanded`,
   `globalFilter` props → the `state` snapshot (`tables.md`).
4. **Things EMS provided at its root.** A screen moved into another app may rely on them:
   `setDialog` / `useDialogContext` need `<DialogProvider>` with `<ConfirmationDialog />` mounted
   once around the routes (`@techraq/ui-react/dialog`); the provider's `linkComponent`,
   `timeZone` and `useNavigationBlocker` services (`setup.md`). Mount what is missing once in the
   app shell rather than rewriting the screen. Those three are deprecated (they keep working until
   1.0): new screens use `useConfirm()`, and a confirmation that calls the server reads better as
   `await confirm({ ..., action })` (busy while the request runs), but moving to it is a
   behaviour change, so say so. Test ids change too: `dialog-no` becomes `confirm-cancel`,
   `dialog-yes` and `dialog-ok` become `confirm-ok` (`<testId>-cancel` and `<testId>-confirm` with
   a `testId` option); the old ids cannot be kept, so update the flow's e2e.
5. **Sorting.** A header click now cycles ascending, descending, unsorted, and sort handlers
   receive `SortModel | undefined`. To keep EMS's behaviour pass `allowUnsorted={false}` on each
   migrated table; otherwise type the handler and the URL state for `undefined`.
   **Keep behaviour.** A migration changes names, not what users see or can do: keep each flow
   (a `setDialog` confirmation stays one), keep the visible text, and list any change you could
   not avoid. Dropping a prop whose new default is the same (`clearable={false}`,
   `enablePagination`) is fine; say so.
6. **Replaced EMS files.** Report filters, result bars, filter drafts, the form renderer,
   scheduler, notification bell and sign-in card have library replacements ("Report blocks and
   the form engine", "EMS components in the library"): use them instead of porting the EMS file.
7. **Remove EMS-only rules from the library side.** Answer sets (`yesNoNaOptions` …), API calls,
   routes and EMS vocabulary stay in EMS and are passed in as props.
8. **Tokens.** Replace raw colours and palette classes in the screen with tokens while you are
   there (`theming.md`); keep EMS's "no raw colours in screens" rule.
9. **Verify:** `tsc -b` (every rename is a type error except string values: `size="small"`,
   `tone="navy"`, dialog button strings, which you grep for), the screen's tests, then specs that
   find elements by name: some names changed ("Previous page" / "Next page", "Rows per page",
   "Close", "Loading…", the Period picker is now radio pills).
