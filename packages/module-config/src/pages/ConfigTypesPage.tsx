import { AppButton, AppPageContainer, AppPageHeader, AppAutocomplete, AppStack, AppSearchInput, type AppTableColumn } from "@techraq/ui-react";
import { ConfirmDialog, DataTable, deleteCommonData, getAllCommonData, appToast, RequirePermission, useHasPermission, ApiError, type usePagedQuery } from "@techraq-platform/platform";
import { getConfigTypes } from "@techraq-platform/platform";
import { CirclePlus, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { AddMasterDialog } from "./AddMasterDialog";
import { toMasterRows, type MasterRow, type MasterType } from "./masters";

/**
 * Masters: the lists shared by every module ("Asset Category", "Manufacturer" ...). "Select Type" picks the list; the page
 * title and the table's column follow it, and + opens a pop-up to add a value to it.
 */
export function ConfigTypesPage() {
  const [params, setParams] = useSearchParams();
  const canWrite = useHasPermission("config.settings.write");
  
  // Load master types from API
  const [masterTypes, setMasterTypes] = useState<MasterType[]>([]);
  const [typesLoading, setTypesLoading] = useState(true);
  
  // Load types only once on mount
  useEffect(() => {
    console.log("🔄 ConfigTypesPage mounted - loading types");
    const loadTypes = async () => {
      setTypesLoading(true);
      try {
        console.log("🔄 Loading configuration types...");
        const response = await getConfigTypes();
        console.log("📥 Response from getConfigTypes:", response);
        let types: any[] = [];
        if (Array.isArray(response)) {
          types = response;
          console.log("✅ Response is array");
        } else if (response && typeof response === "object") {
          const obj = response as any;
          types = obj.items || obj.result || obj.data || [];
          console.log("✅ Extracted types from object:", { items: !!obj.items, result: !!obj.result, data: !!obj.data });
        }
        console.log("📋 Types array:", types);
        
        // Step 1: Detect which types are child types
        // Method: Try calling the backend endpoint - if it returns parents, it's a child type
        const childTypeDetection = new Map<string, boolean>();
        
        for (const t of types) {
          const typeName = t.name || t.type || t.label || "";
          try {
            console.log(`🔎 Checking if "${typeName}" is a child type via backend endpoint...`);
            
            // Try to get parents using the backend endpoint
            // If it returns parents, this is a child type
            const response = await (async () => {
              try {
                const result = await fetch(`/api/common/getparentdropdowns?childType=${encodeURIComponent(typeName)}&pageNumber=1&pageSize=1`);
                if (!result.ok) return null;
                return result.json();
              } catch (err) {
                console.warn(`Failed to call endpoint for "${typeName}":`, err);
                return null;
              }
            })();
            
            // Check for parents in different response formats
            let parentItems: any[] = [];
            if (response?.result?.data && Array.isArray(response.result.data)) {
              parentItems = response.result.data;
            } else if (response?.data?.data && Array.isArray(response.data.data)) {
              parentItems = response.data.data;
            } else if (response?.data?.items && Array.isArray(response.data.items)) {
              parentItems = response.data.items;
            }
            
            if (response && response.isSuccess && parentItems.length > 0) {
              console.log(`✅ "${typeName}" IS a child type (has ${parentItems.length} parent option(s))`);
              childTypeDetection.set(typeName, true);
            } else {
              // Fallback: Check if first item has parentId > 0
              const itemsResponse = await getAllCommonData(typeName, 1, 1);
              const itemsArray = Array.isArray(itemsResponse) ? itemsResponse : (itemsResponse as any)?.items || [];
              
              if (itemsArray.length > 0) {
                const firstItem = itemsArray[0];
                const parentId = (firstItem as any).parentId || (firstItem as any).parent_id;
                
                if (parentId && Number(parentId) > 0) {
                  console.log(`✅ "${typeName}" IS a child type (has parentId: ${parentId})`);
                  childTypeDetection.set(typeName, true);
                } else {
                  console.log(`❌ "${typeName}" is NOT a child type (no parentId in items)`);
                  childTypeDetection.set(typeName, false);
                }
              } else {
                console.log(`⚠️ "${typeName}" has no items`);
                childTypeDetection.set(typeName, false);
              }
            }
          } catch (err) {
            console.warn(`⚠️ Error checking "${typeName}":`, err);
            childTypeDetection.set(typeName, false);
          }
        }
        
        console.log("🗺️ Child Type Detection Map:", Object.fromEntries(childTypeDetection));
        
        // Step 2: Map types with parentType from API response or auto-detected
        const mappedTypes: MasterType[] = types.map((t: any) => {
          const typeName = t.name || t.type || t.label || "";
          // Use parentType from API response first
          let parentType = t.parentType || t.parent_type || t.parentTypeName;
          
          // If not provided by backend but this is a child type, set parentType to trigger dropdown
          if (!parentType && childTypeDetection.get(typeName)) {
            parentType = "dynamic"; // Special marker to show parent dropdown
            console.log(`💡 "${typeName}" marked as child type (will use dynamic parent detection)`);
          }
          
          console.log(`✨ Type "${typeName}" → parentType = ${parentType || "(none)"}`);
          
          return {
            type: typeName,
            singular: typeName,
            parentType: parentType
          };
        });
        
        console.log("🎨 Mapped types (auto-detected child types):", mappedTypes);
        setMasterTypes(mappedTypes);
        
        // If no type is selected in URL and we have types, set the first one
        if (!params.get("type") && mappedTypes.length > 0) {
          console.log("🔗 Setting initial type:", mappedTypes[0].type);
          setParams({ type: mappedTypes[0].type }, { replace: true });
        }
      } catch (err) {
        console.error("❌ Failed to load configuration types", err);
        setMasterTypes([]);
      } finally {
        setTypesLoading(false);
      }
    };
    void loadTypes();
  }, []);
  
  const master = masterTypes.find((m) => m.type === params.get("type")) ?? masterTypes[0];

  const [data, setData] = useState<MasterRow[]>();
  const [error, setError] = useState<Error | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sort, setSort] = useState<{ id: string; desc: boolean } | undefined>({ id: "name", desc: false });
  const [addOpen, setAddOpen] = useState(false);
  const [editing, setEditing] = useState<MasterRow | null>(null);
  const [deleting, setDeleting] = useState<MasterRow | null>(null);
  const [search, setSearch] = useState("");
  const [total, setTotal] = useState(0);

  const load = useCallback(async () => {
    if (!master) return;
    setError(null);
    setData(undefined);
    try {
      const sortBy = sort?.id === "name" ? "name" : undefined;
      const sortOrder = sort?.desc ? "desc" : "asc";
      console.log(`📦 Loading ${master.type} data...`, { page, pageSize, sortBy, sortOrder });
      const response = await getAllCommonData(
        master.type,
        page,
        pageSize,
        sortBy,
        sortOrder
      );
      
      console.log(`✅ API Response:`, response);
      
      // Handle PagedResult format - the response structure from backend
      let items: any[] = [];
      let total = 0;
      
      if (response && typeof response === "object") {
        const raw = response as any;
        // Accept both the bare paged result and the full envelope ({ isSuccess, result: { data, totalCount } }).
        const resp = raw.result && !Array.isArray(raw.result) && typeof raw.result === "object" ? raw.result : raw;
        // Try different response structures
        items = resp.items || resp.result || resp.data || [];
        total = resp.totalCount || resp.total || resp.count || items.length;
      }
      
      console.log(`📋 Extracted items (count: ${items.length}):`, items);
      console.log(`📊 Total count: ${total}`);
      
      const rows = toMasterRows(items);
      console.log(`🎯 Mapped rows (count: ${rows.length}):`, rows);
      
      setTotal(Math.max(total, rows.length));
      setData(rows);
    } catch (err) {
      console.error(`❌ Error loading ${master.type}:`, err);
      setError(err instanceof Error ? err : new Error("The list could not be loaded."));
    }
  }, [master, page, pageSize, sort]);

  // Load data when page, pageSize, sort, or master changes
  useEffect(() => {
    void load();
  }, [master, page, pageSize, sort, load]);

  // Reset pagination when master type changes
  useEffect(() => {
    console.log("🔄 Master type changed, resetting pagination");
    setPage(1);
    setSearch("");
  }, [master?.type]);

  // Reset search and pagination
  const handleReset = () => {
    console.log("🔄 Resetting search and pagination");
    setSearch("");
    setPage(1);
  };

  // When search changes, reset to page 1
  useEffect(() => {
    if (search !== "") {
      console.log(`🔍 Search changed to: "${search}" - filtering results`);
      setPage(1);
    }
  }, [search]);

  // Client-side filtering: search is applied to the data after fetching
  const filteredData = useMemo(() => {
    if (!data) return undefined;
    if (!search.trim()) return data;
    const searchLower = search.toLowerCase();
    return data.filter((row) => row.name.toLowerCase().includes(searchLower));
  }, [data, search]);

  // For client-side filtered data, recalculate pagination
  // The API may return only the requested page (total > rows received) or everything at once (rows > pageSize).
  const loadedCount = data?.length ?? 0;
  const serverPaged = loadedCount <= pageSize && total > loadedCount;
  const searching = search.trim() !== "";
  // Server paging without a search: the rows are already the current page and the total comes from the API.
  const useServerTotal = serverPaged && !searching;
  const totalCount = useServerTotal ? total : filteredData?.length ?? 0;
  const filteredPageCount = Math.max(1, Math.ceil(totalCount / pageSize));
  const filteredCurrentPage = Math.min(page, filteredPageCount);
  const pageItems = serverPaged
    ? filteredData ?? []
    : filteredData?.slice((filteredCurrentPage - 1) * pageSize, filteredCurrentPage * pageSize) ?? [];

  const paged = {
    state: { page: filteredCurrentPage, pageSize, sort, search },
    update: () => {},
    query: { data: { items: pageItems, totalCount, page: filteredCurrentPage, pageSize }, isPending: data === undefined && !error, error, refetch: load } as unknown as ReturnType<typeof usePagedQuery<MasterRow>>["query"],
    server: {
      totalCount,
      page: filteredCurrentPage,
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

  const columns: AppTableColumn<MasterRow>[] = master ? [{ id: "name", header: `${master.singular} name`, accessorKey: "name" }] : [];

  if (typesLoading) {
    return (
      <AppPageContainer width="wide">
        <AppPageHeader title="Configuration Masters" backHref="/config/settings" backLabel="Back to settings" />
        <RequirePermission permission="config.settings.read">
          <div style={{ padding: "2rem", textAlign: "center" }}>
            <p>Loading configuration types...</p>
            <p style={{ fontSize: "0.9em", color: "#666" }}>Check browser console (F12) for status</p>
          </div>
        </RequirePermission>
      </AppPageContainer>
    );
  }

  if (!master || masterTypes.length === 0) {
    return (
      <AppPageContainer width="wide">
        <AppPageHeader title="Configuration Masters" backHref="/config/settings" backLabel="Back to settings" />
        <RequirePermission permission="config.settings.read">
          <div style={{ padding: "2rem", textAlign: "center" }}>
            <p>⚠️ No configuration types available</p>
            <p style={{ fontSize: "0.9em", color: "#666" }}>
              Check backend API: GET /common/getalltypes should return array of types
            </p>
            <p style={{ fontSize: "0.9em", color: "#666" }}>
              Open browser console (F12) to see detailed error logs (🔄, 📥, ❌)
            </p>
          </div>
        </RequirePermission>
      </AppPageContainer>
    );
  }

  return (
    <AppPageContainer width="wide">
      <AppPageHeader title={`Global Master : ${master.type}`}  backHref="/config/settings" backLabel="Back to settings" />
      <RequirePermission permission="config.settings.read">
        <div>
          <AppStack gap="md">
          <AppStack direction="row" gap="sm" align="center" justify="between" wrap>
            <AppStack direction="row" gap="sm" align="center" wrap>
              <div>
                <AppAutocomplete
                  label="Select Type"
                  hideLabel
                  clearable={false}
                  placeholder="Select Type"
                  width="md"
                  options={masterTypes.map((m) => ({ value: m.type, label: m.type }))}
                  value={master.type}
                  onValueChange={(value) => value && setParams({ type: value }, { replace: true })}
                />
              </div>
              <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
                <AppSearchInput
                  label={`Search ${master.type.toLowerCase()}`}
                  hideLabel
                  placeholder={`Search ${master.type.toLowerCase()}...`}
                  value={search}
                  onValueChange={(value) => {
                    console.log(`💬 Search input changed to: "${value}"`);
                    setSearch(value);
                  }}
                  width="md"
                />
              </div>
              <AppButton iconOnly variant="outline" ariaLabel={`Refresh ${master.type}`} onClick={handleReset}>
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
            resizable={false}
            columns={columns}
            paged={paged}
            getRowId={(r) => r.id}
            getRowLabel={(r) => r.name}
            actions={canWrite ? (r) => [{ id: "edit", label: `Edit ${r.name}`, kind: "edit", onSelect: () => setEditing(r) }, { id: "delete", label: `Delete ${r.name}`, kind: "delete", onSelect: () => setDeleting(r) }] : undefined}
            emptyState={{ title: `No ${master.type.toLowerCase()} values`, description: "Try another search, or add the first one with +." }}
          />
        </AppStack>
        </div>
      </RequirePermission>
      <AddMasterDialog open={addOpen} onOpenChange={setAddOpen} master={master} onAdded={() => void load()} existingItems={data || []} />
      <AddMasterDialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)} master={master} row={editing} onAdded={() => void load()} existingItems={data || []} />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Delete ${deleting?.name ?? ""}?`}
        message={`This removes it from the ${master.type.toLowerCase()} list.`}
        tone="danger"
        confirmLabel="Delete"
        onConfirm={async () => {
          if (!deleting) return;
          try {
            await deleteCommonData(deleting.id);
            appToast.success(`${master.singular} deleted`, { description: deleting.name });
            setDeleting(null);
            await load();
          } catch (error) {
            const errorMsg = error instanceof ApiError ? (error.detail ?? error.message) : (error instanceof Error ? error.message : "Try again.");
            appToast.error(`Failed to delete ${master.singular}`, { description: errorMsg });
          }
        }}
      />
    </AppPageContainer>
  );
}
