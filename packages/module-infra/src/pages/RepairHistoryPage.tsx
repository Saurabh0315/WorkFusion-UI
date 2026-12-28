import { useEffect, useState, useRef, type FormEvent } from "react";

import {
  AppBadge,
  AppTooltip,
  useConfirm,
  useUiToast,
  AppPageContainer,
  AppPageHeader,
  AppStack,
  AppAlert,
  AppGrid,
  AppGridItem,
  AppSelect,
  AppMultiSelect,
  AppButton,
  type AppTableColumn,
} from "@techraq/ui-react";

import {
  DataTable,
  RequirePermission,
  useHasPermission,
  type usePagedQuery,
  getAllRepairHistories,
  exportRepairHistories,
  getRepairById,
  updateRepair,
  deleteRepair,
  getAssetMasterDropdowns,
  getAllAssets,
  type RepairHistoryListingDto,
  type RepairHistorySearchDTO,
} from "@techraq-platform/platform";

import {
  useQuery,
  useQueryClient,
  useMutation,
  keepPreviousData,
} from "@tanstack/react-query";

import { FileSpreadsheet, RotateCcw, Search, Pencil, Trash2 } from "lucide-react";
import { useSearchParams } from "react-router";

// --------------------------------------------------
// Filter types and helpers
// --------------------------------------------------

interface RepairHistoryFilters {
  categoryId: string;
  subCategoryId: string;
  assetId: string;
  statusIds: string[];
}

interface AssetOptionRow {
  id: string;
  name: string;
  categoryId: number | null;
  subCategoryId: number | null;
}

const emptyFilters: RepairHistoryFilters = {
  categoryId: "",
  subCategoryId: "",
  assetId: "",
  statusIds: [],
};

function normalizeMasterId(value: string | null): string {
  const id = Number(value);

  return Number.isSafeInteger(id) && id > 0
    ? String(id)
    : "";
}

function parseStatusIds(value: string): string[] {
  return [
    ...new Set(
      value
        .split(",")
        .map(normalizeMasterId)
        .filter(Boolean)
    ),
  ];
}

function useMasterDropdown(
  type: string,
  parentId = 0,
  enabled = true
) {
  return useQuery({
    queryKey: ["infra-master-dropdown", type, parentId],

    queryFn: async ({ signal }) => {
      const items = await getAssetMasterDropdowns(
        type,
        parentId,
        signal
      );

      return items.map((item) => ({
        value: String(item.id),
        label: item.name,
      }));
    },

    enabled,
  });
}

// --------------------------------------------------
// Date formatting
// --------------------------------------------------

function formatDate(value: string | null) {
  if (!value) return "-";

  const [year, month, day] = value.slice(0, 10).split("-");

  return `${day}-${month}-${year}`;
}

// --------------------------------------------------
// Table columns
// --------------------------------------------------

const columns: AppTableColumn<RepairHistoryListingDto>[] = [
  {
    id: "assetNumber",
    header: "Asset #",
    accessorKey: "assetNumber",
    minSize: 130,
    enableSorting: false,
  },
  {
    id: "category",
    header: "Category",
    accessorKey: "category",
    minSize: 130,
    enableSorting: false,
  },
  {
    id: "subCategory",
    header: "Sub Category",
    accessorKey: "subCategory",
    minSize: 130,
    enableSorting: false,
  },
  {
    id: "issueType",
    header: "Issue Type",
    accessorKey: "issueType",
    minSize: 180,
    enableSorting: false,
  },
  {
    id: "requestDate",
    header: "Request Date",
    minSize: 120,
    enableSorting: false,
    cell: ({ row }) =>
      formatDate(row.original.requestDate),
  },
  {
    id: "resolvedDate",
    header: "Resolved Date",
    minSize: 120,
    enableSorting: false,
    cell: ({ row }) =>
      formatDate(row.original.resolvedDate),
  },
  {
    id: "assignedTo",
    header: "Assigned To",
    minSize: 140,
    enableSorting: false,
    cell: ({ row }) =>
      row.original.assignedTo || "-",
  },
  {
    id: "status",
    header: "Status",
    accessorKey: "status",
    minSize: 120,
    enableSorting: false,
    cell: ({ row }) => {
      const status = row.original.status;
      const tone =
        status === "Pending" ? "warn" :
        status === "Assigned" ? "info" :
        status === "Resolved" ? "ok" :
        "mute";

      return (
        <AppBadge tone={tone} dot>
          {status || "-"}
        </AppBadge>
      );
    },
  },
];

// --------------------------------------------------
// Repair History Page
// --------------------------------------------------

const inputStyle = {
  width: "100%", padding: "9px", border: "1px solid #94a3b8",
  borderRadius: "7px", background: "white", color: "#172033",
};

function RepairDialog({ row, close, complete }: {
  row: RepairHistoryListingDto;
  close: () => void;
  complete: () => void;
}) {
  const id = row.repairHistoryId;
  const dialog = useRef<HTMLDialogElement>(null);
  const submitting = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const issues = useMasterDropdown("IssueType");
  const statuses = useMasterDropdown("RepairStatus");
  const vendors = useMasterDropdown("RepairVendor");
  const priorities = useMasterDropdown("RepairPriority");
  const details = useQuery({
    queryKey: ["repair-editor", id],
    queryFn: ({ signal }) => getRepairById(id, signal),
    retry: false,
    gcTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  useEffect(() => {
    const modal = dialog.current;
    modal?.showModal();
    return () => modal?.close();
  }, []);

  const lookups = [issues, statuses, vendors, priorities];
  const failed = details.isError || lookups.some(x => x.isError);
  const data = details.data;
  const ready = !failed && !!data && lookups.every(x => x.isSuccess);

  function selectMaster(label: string, name: string, selected: number | null,
    options: { value: string; label: string }[], required = false) {
    const missing = selected != null && !options.some(x => x.value === String(selected));
    return (
      <label>{label}
        <select name={name} style={inputStyle} required={required}
          defaultValue={String(selected ?? "")}>
          <option value="">{required ? "Select…" : "None"}</option>
          {missing && <option value={String(selected)}>Unavailable (ID {selected})</option>}
          {options.map(x => <option key={x.value} value={x.value}>{x.label}</option>)}
        </select>
        {missing && <small>Previous value unavailable. Review before saving.</small>}
      </label>
    );
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current || !ready) return;
    const form = new FormData(event.currentTarget);
    const value = (key: string) => String(form.get(key) ?? "").trim();
    const optionalId = (key: string) => value(key) ? Number(value(key)) : null;
    submitting.current = true;
    setBusy(true);
    setError("");
    try {
      if (!data) throw new Error("Repair details unavailable.");
      const requestDate = value("requestDate");
      const resolvedDate = value("resolvedDate") || null;
      if (resolvedDate && resolvedDate < requestDate) {
        setError("Resolved date cannot be before request date.");
        return;
      }
      const warranty = value("warranty");
      await updateRepair(id, {
        issueTypeId: Number(value("issueTypeId")),
        statusId: Number(value("statusId")),
        requestDate,
        resolvedDate,
        requestRemarks: value("requestRemarks") || null,
        assignmentRemarks: value("assignmentRemarks") || null,
        vendorId: optionalId("vendorId"),
        priorityId: optionalId("priorityId"),
        assignDate: value("assignDate") || null,
        estimateDate: value("estimateDate") || null,
        assignedUserId: data.assignedUserId,
        isWarrantyCovered: warranty === "" ? null : warranty === "true",
      });
      complete();
    } catch {
      setError("Could not confirm the change. Check access and refresh the list before retrying.");
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  return (
    <dialog ref={dialog} aria-labelledby="repair-dialog-title"
      onCancel={e => { e.preventDefault(); if (!busy) close(); }}
      style={{ width: 650, maxWidth: "94vw", maxHeight: "90vh",
        border: 0, borderRadius: 14, padding: 24, boxShadow: "0 12px 60px #10204444" }}>
      <form onSubmit={submit}>
        <h2 id="repair-dialog-title" style={{ marginTop: 0 }}>
          Edit repair · {row.assetNumber}
        </h2>
        {failed && <AppAlert tone="error" live>Could not load repair details or dropdowns. Check your access.</AppAlert>}
        {!failed && !ready && <p role="status">Loading repair details…</p>}
        {ready && data && (
          <fieldset disabled={busy} style={{ border: 0, padding: 0, margin: 0,
            display: "grid", gap: 14, gridTemplateColumns: "repeat(auto-fit,minmax(min(230px,100%),1fr))" }}>
            {selectMaster("Issue type", "issueTypeId", data.issueTypeId, issues.data ?? [], true)}
            {selectMaster("Status", "statusId", data.statusId, statuses.data ?? [], true)}
            <label>Request date<input style={inputStyle} type="date" name="requestDate" required defaultValue={data.requestDate} /></label>
            <label>Resolved date<input style={inputStyle} type="date" name="resolvedDate" defaultValue={data.resolvedDate ?? ""} /></label>
            {selectMaster("Vendor", "vendorId", data.vendorId, vendors.data ?? [])}
            {selectMaster("Priority", "priorityId", data.priorityId, priorities.data ?? [])}
            <label>Assigned date<input style={inputStyle} type="date" name="assignDate" defaultValue={data.assignDate ?? ""} /></label>
            <label>Estimated date<input style={inputStyle} type="date" name="estimateDate" defaultValue={data.estimateDate ?? ""} /></label>
            <label>Warranty covered
              <select style={inputStyle} name="warranty" defaultValue={String(data.isWarrantyCovered ?? "")}>
                <option value="">Unknown</option><option value="true">Yes</option><option value="false">No</option>
              </select>
            </label>
            <label>Assigned to<input style={inputStyle} readOnly value={row.assignedTo || "Unassigned"} /></label>
            <label>Request remarks<textarea style={inputStyle} name="requestRemarks" rows={3} defaultValue={data.requestRemarks ?? ""} /></label>
            <label>Assignment remarks<textarea style={inputStyle} name="assignmentRemarks" rows={3} defaultValue={data.assignmentRemarks ?? ""} /></label>
          </fieldset>
        )}
        {error && <AppAlert tone="error" live>{error}</AppAlert>}
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 20 }}>
          <AppButton type="button" variant="outline" disabled={busy} onClick={close}>Cancel</AppButton>
          {ready && <AppButton type="submit" disabled={busy}>
            {busy ? "Please wait…" : "Save changes"}
          </AppButton>}
        </div>
      </form>
    </dialog>
  );
}

export function RepairHistoryPage() {
  const [params, setParams] = useSearchParams();

  const rawPage = Number(params.get("page") ?? 1);
  const rawPageSize = Number(params.get("pageSize") ?? 10);

  const page =
    Number.isInteger(rawPage) && rawPage >= 1
      ? rawPage
      : 1;

  const pageSize =
    [10, 25, 50, 100].includes(rawPageSize)
      ? rawPageSize
      : 10;

  const canRead = useHasPermission("infra.repairs.read");

  const canEdit = useHasPermission("infra.repairs.edit");
  const canDelete = useHasPermission("infra.repairs.delete");
  const client = useQueryClient();
  const confirm = useConfirm();
  const toast = useUiToast();
  const [editingRow, setEditingRow] = useState<RepairHistoryListingDto | null>(null);

  // Applied filters are stored in the URL.
  const categoryId = normalizeMasterId(params.get("categoryId"));
  const subCategoryId = normalizeMasterId(params.get("subCategoryId"));
  const assetId = params.get("assetId") ?? "";
  const statusIdsParam = params.get("statusIds") ?? "";

  // Draft selections are not sent to the API until Search is clicked.
  const [filters, setFilters] = useState<RepairHistoryFilters>(() => ({
    categoryId,
    subCategoryId,
    assetId,
    statusIds: parseStatusIds(statusIdsParam),
  }));

  // Keep controls in sync with applied URL filters (including navigation).
  // Paging alone does not discard unsubmitted filter changes.
  useEffect(() => {
    setFilters({
      categoryId,
      subCategoryId,
      assetId,
      statusIds: parseStatusIds(statusIdsParam),
    });
  }, [categoryId, subCategoryId, assetId, statusIdsParam]);

  // --------------------------------------------------
  // Filter dropdowns
  // --------------------------------------------------

  const categories = useMasterDropdown("Category", 0, canRead);

  const subCategories = useMasterDropdown(
    "SubCategory",
    Number(filters.categoryId || 0),
    canRead && Boolean(filters.categoryId)
  );

  const statuses = useMasterDropdown("RepairStatus", 0, canRead);

  // Reuse the existing asset API for asset-number options.
  // AssetDto exposes id and name, not assetId and assetNumber.
  const assets = useQuery({
    queryKey: ["infra-repair-asset-options"],
    queryFn: () => getAllAssets<AssetOptionRow>(),
    enabled: canRead,
  });

  // Narrow asset-number options to the draft category/subcategory.
  const assetOptions = (assets.data?.items ?? [])
    .filter((asset) =>
      (!filters.categoryId ||
        String(asset.categoryId) === filters.categoryId) &&
      (!filters.subCategoryId ||
        String(asset.subCategoryId) === filters.subCategoryId)
    )
    .filter((asset) => Boolean(asset.id && asset.name))
    .map((asset) => ({
      value: asset.id,
      label: asset.name,
    }))
    .sort((a, b) => a.label.localeCompare(b.label));

  // --------------------------------------------------
  // Request DTO
  // --------------------------------------------------

  const searchDto: RepairHistorySearchDTO = {
    pageNumber: page,
    pageSize,
    categoryId: categoryId ? Number(categoryId) : null,
    subCategoryId: subCategoryId ? Number(subCategoryId) : null,
    assetId: assetId || null,
    statusIds: parseStatusIds(statusIdsParam).map(Number),
  };

  // --------------------------------------------------
  // Retrieve Repair History
  // --------------------------------------------------

  const query = useQuery({
    queryKey: ["infra-repair-history", searchDto],

    queryFn: ({ signal }) =>
      getAllRepairHistories(searchDto, signal),

    placeholderData: keepPreviousData,

    enabled: canRead,
  });

  // --------------------------------------------------
  // Update URL pagination parameters
  // --------------------------------------------------

  const updateParams = (
    updates: Record<string, string | undefined>
  ) => {
    const next = new URLSearchParams(params);

    Object.entries(updates).forEach(([key, value]) => {
      if (value) {
        next.set(key, value);
      } else {
        next.delete(key);
      }
    });

    setParams(next, { replace: true });
  };

  // --------------------------------------------------
  // Search and Reset
  // --------------------------------------------------

  const applyFilters = (values: RepairHistoryFilters) => {
    const next = new URLSearchParams(params);

    const updates: Record<string, string> = {
      categoryId: values.categoryId,
      subCategoryId: values.subCategoryId,
      assetId: values.assetId,
      statusIds: values.statusIds.join(","),
    };

    Object.entries(updates).forEach(([key, value]) => {
      if (value) {
        next.set(key, value);
      } else {
        next.delete(key);
      }
    });

    // Every new search starts from page 1.
    next.delete("page");

    if (next.toString() === params.toString()) {
      void query.refetch();
      return;
    }

    setParams(next, { replace: true });
  };

  const resetFilters = () => {
    setFilters({ ...emptyFilters, statusIds: [] });
    applyFilters(emptyFilters);
  };

  // --------------------------------------------------
  // Server-side pagination
  // --------------------------------------------------

  const totalCount = query.data?.totalCount ?? 0;

  const excelExport = useMutation({
    retry: false,
    mutationFn: async (applied: RepairHistorySearchDTO) => {
      const file = await exportRepairHistories(applied);
      if (!file.size || (await file.slice(0, 2).text()) !== "PK") {
        throw new Error("Invalid Excel response.");
      }

      const url = URL.createObjectURL(file);
      const link = document.createElement("a");
      try {
        link.href = url;
        const date = new Date().toISOString().slice(0, 10).replace(/-/g, "");
        link.download = `RepairHistory_${date}.xlsx`;
        document.body.appendChild(link);
        link.click();
      } finally {
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 30000);
      }
    },
    onError: () => toast.error("Unable to export repair history. Please try again."),
  });

  const deletion = useMutation({
    mutationFn: (id: string) => deleteRepair(id),
    retry: false,
    onSuccess: (_, id) => {
      toast.success("Repair deleted successfully.");
      client.removeQueries({ queryKey: ["repair-editor", id] });
      void client.invalidateQueries({ queryKey: ["infra-repair-history"] });
    },
    onError: () => toast.error("Could not confirm deletion. Refresh the list before retrying."),
  });

  const tableColumns: AppTableColumn<RepairHistoryListingDto>[] = [
    ...columns,
    {
      id: "actions",
      header: "Actions",
      enableSorting: false,
      enableHiding: false,
      size: 110,
      minSize: 110,
      cell: ({ row }) => {
        const record = row.original;
        const id = record.repairHistoryId;
        if (!canEdit && !canDelete) return null;
        const disabled = query.isPlaceholderData || deletion.isPending;
        return (
          <AppStack direction="row" gap="sm">
            {canEdit && (
              <AppTooltip content="Edit">
                <AppButton
                  type="button"
                  size="sm"
                  variant="ghost"
                  ariaLabel={`Edit repair for ${record.assetNumber}`}
                  disabled={disabled}
                  onClick={() => setEditingRow(record)}
                >
                  <Pencil aria-hidden="true" />
                </AppButton>
              </AppTooltip>
            )}
            {canDelete && (
              <AppTooltip content="Delete">
                <AppButton
                  type="button"
                  size="sm"
                  variant="ghost"
                  ariaLabel={`Delete repair for ${record.assetNumber}`}
                  disabled={disabled}
                  loading={deletion.isPending && deletion.variables === id}
                  onClick={async () => {
                    const ok = await confirm({
                      title: `Delete repair for ${record.assetNumber}?`,
                      message: `Permanently delete the ${record.issueType} repair requested on ${formatDate(record.requestDate)}? This cannot be undone.`,
                      confirmLabel: "Delete",
                    });
                    if (ok) deletion.mutate(id);
                  }}
                >
                  <Trash2 aria-hidden="true" />
                </AppButton>
              </AppTooltip>
            )}
          </AppStack>
        );
      },
    },
  ];

  useEffect(() => {
    if (!query.isSuccess || query.isPlaceholderData || query.isFetching) return;
    const lastPage = Math.max(1, Math.ceil(totalCount / pageSize));
    if (page > lastPage) {
      const next = new URLSearchParams(params);
      next.set("page", String(lastPage));
      setParams(next, { replace: true });
    }
  }, [query.isSuccess, query.isPlaceholderData, query.isFetching, totalCount, pageSize, page, params, setParams]);

  const paged = {
    state: {
      page,
      pageSize,
      sort: undefined,
      search: "",
    },

    update: (patch: {
      page?: number;
      pageSize?: number;
    }) => {
      if (patch.pageSize !== undefined) {
        updateParams({
          pageSize: String(patch.pageSize),
          page: undefined,
        });
      } else if (patch.page !== undefined) {
        updateParams({
          page: String(patch.page),
        });
      }
    },

    query: query as unknown as ReturnType<
      typeof usePagedQuery<RepairHistoryListingDto>
    >["query"],

    server: {
      totalCount,
      page,
      pageSize,
      sort: undefined,
      stale: query.isPlaceholderData,

      onPageChange: (newPage: number) =>
        updateParams({
          page: String(newPage),
        }),

      onPageSizeChange: (newPageSize: number) =>
        updateParams({
          pageSize: String(newPageSize),
          page: undefined,
        }),

      onSortChange: () => {},
    },
  };

  // --------------------------------------------------
  // UI
  // --------------------------------------------------

  return (
    <AppPageContainer width="wide">
      <AppPageHeader
        title="Repair History"
        subtitle="View asset repair requests and their current status."
      />

      <RequirePermission permission="infra.repairs.read">
        <AppStack gap="lg">
          {(categories.isError ||
            subCategories.isError ||
            statuses.isError) && (
            <AppAlert tone="error" live>
              Unable to load one or more master dropdowns.
              Please refresh and try again.
            </AppAlert>
          )}

          {assets.isError && (
            <AppAlert tone="error" live>
              Unable to load asset numbers.
              Please refresh or check your asset access permission.
            </AppAlert>
          )}

          {query.isError && (
            <AppAlert tone="error" live>
              Unable to load repair history.
              Please refresh and try again.
            </AppAlert>
          )}

          <form
            onSubmit={(event) => {
              event.preventDefault();
              applyFilters(filters);
            }}
            noValidate
          >
            <AppStack gap="md">
              <AppGrid columns={12}>
                <AppGridItem span={3}>
                  <AppSelect
                    label="Category"
                    value={filters.categoryId || "all"}
                    disabled={categories.isLoading || categories.isError}
                    options={[
                      { value: "all", label: "All categories" },
                      ...(categories.data ?? []),
                    ]}
                    onValueChange={(value) => {
                      setFilters((previous) => ({
                        ...previous,
                        categoryId: value === "all" ? "" : value ?? "",
                        subCategoryId: "",
                        assetId: "",
                      }));
                    }}
                  />
                </AppGridItem>

                <AppGridItem span={3}>
                  <AppSelect
                    label="Sub Category"
                    value={filters.subCategoryId || "all"}
                    disabled={
                      !filters.categoryId ||
                      subCategories.isLoading ||
                      subCategories.isError
                    }
                    options={[
                      { value: "all", label: "All subcategories" },
                      ...(subCategories.data ?? []),
                    ]}
                    onValueChange={(value) => {
                      setFilters((previous) => ({
                        ...previous,
                        subCategoryId:
                          value === "all" ? "" : value ?? "",
                        assetId: "",
                      }));
                    }}
                  />
                </AppGridItem>

                <AppGridItem span={3}>
                  <AppSelect
                    label="Asset #"
                    value={filters.assetId || "all"}
                    disabled={assets.isLoading || assets.isError}
                    options={[
                      { value: "all", label: "All assets" },
                      ...assetOptions,
                    ]}
                    onValueChange={(value) => {
                      setFilters((previous) => ({
                        ...previous,
                        assetId: value === "all" ? "" : value ?? "",
                      }));
                    }}
                  />
                </AppGridItem>

                <AppGridItem span={3}>
                  <AppMultiSelect
                    label="Status"
                    placeholder="All statuses"
                    options={statuses.data ?? []}
                    value={filters.statusIds}
                    disabled={statuses.isLoading || statuses.isError}
                    onValueChange={(values) => {
                      setFilters((previous) => ({
                        ...previous,
                        statusIds: values ?? [],
                      }));
                    }}
                  />
                </AppGridItem>
              </AppGrid>

              <AppStack
                direction="row"
                justify="end"
                gap="sm"
              >
                <AppButton
                  type="button"
                  variant="outline"
                  startIcon={<RotateCcw aria-hidden="true" />}
                  onClick={resetFilters}
                >
                  Reset
                </AppButton>

                <AppButton
                  type="submit"
                  startIcon={<Search aria-hidden="true" />}
                >
                  Search
                </AppButton>

                <AppButton
                  type="button"
                  variant="outline"
                  startIcon={<FileSpreadsheet aria-hidden="true" />}
                  loading={excelExport.isPending}
                  disabled={
                    excelExport.isPending || query.isFetching ||
                    query.isPlaceholderData || query.isError || totalCount === 0
                  }
                  onClick={() => excelExport.mutate(searchDto)}
                >
                  Export Excel
                </AppButton>
              </AppStack>
            </AppStack>
          </form>

          {editingRow && canEdit && (
            <RepairDialog
              key={editingRow.repairHistoryId}
              row={editingRow}
              close={() => setEditingRow(null)}
              complete={() => {
                toast.success("Repair updated successfully.");
                setEditingRow(null);
                client.removeQueries({ queryKey: ["repair-editor", editingRow.repairHistoryId] });
                void client.invalidateQueries({ queryKey: ["infra-repair-history"] });
              }}
            />
          )}
          <DataTable<RepairHistoryListingDto>
            id="infra-repair-history"
            label="Repair History"
            itemName="repairs"
            columns={tableColumns}
            paged={paged}
            getRowId={(row) => row.repairHistoryId}
            getRowLabel={(row) => row.assetNumber}
            density="comfortable"
            emptyState={{
              title: "No repair records found",
              description: "Try changing or resetting the filters.",
            }}
          />
        </AppStack>
      </RequirePermission>
    </AppPageContainer>
  );
}
