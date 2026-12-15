import { AppButton, AppPageContainer, AppPageHeader, AppSearchInput, AppSelect, AppStack, type AppTableColumn } from "@techraq/ui-react";
import { ConfirmDialog, DataTable, deleteCommonData, getAllCommonData, appToast, RequirePermission, useHasPermission, type usePagedQuery } from "@techraq-platform/platform";
import { CirclePlus, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { AddMasterDialog } from "./AddMasterDialog";
import { masterTypes, toMasterRows, type MasterRow } from "./masters";

/**
 * Masters: the lists shared by every module ("Asset Category", "Manufacturer" ...). "Select Type" picks the list; the page
 * title and the table's column follow it, and + opens a pop-up to add a value to it.
 */
export function ConfigTypesPage() {
  const [params, setParams] = useSearchParams();
  const canWrite = useHasPermission("config.settings.write");
  const master = masterTypes.find((m) => m.type === params.get("type")) ?? masterTypes[0]!;

  const [data, setData] = useState<MasterRow[]>();
  const [error, setError] = useState<Error | null>(null);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sort, setSort] = useState<{ id: string; desc: boolean } | undefined>({ id: "name", desc: false });
  const [addOpen, setAddOpen] = useState(false);
  const [editing, setEditing] = useState<MasterRow | null>(null);
  const [deleting, setDeleting] = useState<MasterRow | null>(null);

  const load = useCallback(async () => {
    setError(null);
    setData(undefined);
    try {
      setData(toMasterRows(await getAllCommonData(master.type, "0")));
    } catch (err) {
      setError(err instanceof Error ? err : new Error("The list could not be loaded."));
    }
  }, [master.type]);

  useEffect(() => {
    void load();
    setPage(1);
    setSearch("");
  }, [load]);

  // The endpoint returns the whole list, so searching, sorting and paging happen here.
  const rows = useMemo(() => {
    const text = search.trim().toLowerCase();
    const found = (data ?? []).filter((r) => !text || r.name.toLowerCase().includes(text));
    return [...found].sort((a, b) => a.name.localeCompare(b.name) * (sort?.desc ? -1 : 1));
  }, [data, search, sort]);

  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const paged = {
    state: { page: currentPage, pageSize, sort, search },
    update: () => {},
    query: { data: { items: rows.slice((currentPage - 1) * pageSize, currentPage * pageSize), totalCount: rows.length, page: currentPage, pageSize }, isPending: data === undefined && !error, error, refetch: load } as unknown as ReturnType<typeof usePagedQuery<MasterRow>>["query"],
    server: {
      totalCount: rows.length,
      page: currentPage,
      pageSize,
      sort,
      stale: false,
      onPageChange: setPage,
      onPageSizeChange: (size: number) => {
        setPageSize(size);
        setPage(1);
      },
      onSortChange: (next: { id: string; desc: boolean } | undefined) => {
        setSort(next);
        setPage(1);
      },
    },
  };

  const columns: AppTableColumn<MasterRow>[] = [{ id: "name", header: `${master.singular} name`, accessorKey: "name" }];

  return (
    <AppPageContainer width="wide">
      <AppPageHeader title={master.type} subtitle={data ? `${data.length} values` : undefined} backHref="/config/settings" backLabel="Back to settings" />
      <RequirePermission permission="config.settings.read">
        <AppStack gap="md">
          <AppStack direction="row" gap="sm" align="center" justify="between" wrap>
            <AppStack direction="row" gap="sm" align="center" wrap>
              <AppSelect
                label="Select Type"
                hideLabel
                placeholder="Select Type"
                width="md"
                options={masterTypes.map((m) => ({ value: m.type, label: m.type }))}
                value={master.type}
                onValueChange={(value) => value && setParams({ type: value }, { replace: true })}
              />
              <AppSearchInput
                key={master.type}
                label={`Search ${master.type}`}
                hideLabel
                placeholder={`Search ${master.singular.toLowerCase()}`}
                onSearch={(text) => {
                  setSearch(text);
                  setPage(1);
                }}
                width="md"
              />
              <AppButton iconOnly variant="outline" ariaLabel={`Refresh ${master.type}`} onClick={() => void load()}>
                <RefreshCw aria-hidden="true" />
              </AppButton>
            </AppStack>
            {canWrite ? (
              <AppButton iconOnly ariaLabel={`Add ${master.singular.toLowerCase()}`} onClick={() => setAddOpen(true)}>
                <CirclePlus aria-hidden="true" />
              </AppButton>
            ) : null}
          </AppStack>
          <DataTable<MasterRow>
            id="config-masters"
            label={master.type}
            itemName="values"
            columns={columns}
            paged={paged}
            getRowId={(r) => r.id}
            getRowLabel={(r) => r.name}
            actions={canWrite ? (r) => [{ id: "edit", label: `Edit ${r.name}`, kind: "edit", onSelect: () => setEditing(r) }, { id: "delete", label: `Delete ${r.name}`, kind: "delete", onSelect: () => setDeleting(r) }] : undefined}
            emptyState={{ title: `No ${master.type.toLowerCase()} values`, description: "Try another search, or add the first one with +." }}
          />
        </AppStack>
      </RequirePermission>
      <AddMasterDialog open={addOpen} onOpenChange={setAddOpen} master={master} onAdded={() => void load()} />
      <AddMasterDialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)} master={master} row={editing} onAdded={() => void load()} />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Delete ${deleting?.name ?? ""}?`}
        message={`This removes it from the ${master.type.toLowerCase()} list.`}
        tone="danger"
        confirmLabel="Delete"
        onConfirm={async () => {
          if (!deleting) return;
          await deleteCommonData(master.type, deleting.id);
          appToast.success(`${master.singular} deleted`, { description: deleting.name });
          void load();
        }}
      />
    </AppPageContainer>
  );
}
