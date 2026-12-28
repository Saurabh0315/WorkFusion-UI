import { zodResolver } from "@hookform/resolvers/zod";
import { AppAlert, AppAutocomplete, AppBadge, AppButton, AppErrorState, AppGrid, AppGridItem, AppLoadingState, AppNote, AppSearchInput, AppStack, AppStatTile, AppTagGroup, formatDate, FormatDataType, useUiTime, type AppTableColumn } from "@techraq/ui-react";
import { ApiError, appToast, ConfirmDialog, createRisk, DataTable, deleteRisk, fieldColumns, FormDateField, FormSelect, FormTextField, getRisk, getRiskOwners, updateRisk } from "@techraq-platform/platform";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, CircleCheck, CircleX, Filter, Plus, SquarePen, Trash2, TriangleAlert } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import type { ProjectRisk, RiskFilters, RiskOwner, RiskWrite } from "../model";
import { FormDialog, PersonCell, SectionHead, options, riskKindTone, riskStatusTone, severityTone } from "./parts";
import type { TabProps } from "./tab";
import { RISK_KINDS, RISK_STATUSES, SEVERITIES } from "./types";
import { emptyRiskFilters, riskCreatedAt, riskKey, riskTone, useRisks } from "./useRisks";
import { useProjectAction } from "./useProjectAction";

const ownerIdSchema = z.string().regex(/^[1-9]\d*$/, "Choose a valid owner.").refine((value) => Number.isSafeInteger(Number(value)), "Choose a valid owner.").nullable();
const schema = z.object({
  type: z.string().trim().min(1, "Choose a type.").max(50),
  severity: z.string().trim().min(1, "Choose a severity.").max(50),
  title: z.string().trim().min(1, "Enter a short summary.").max(255, "Use at most 255 characters."),
  description: z.string(),
  ownerId: ownerIdSchema,
  dueDate: z.string().nullable(),
  status: z.string().trim().min(1, "Choose a status.").max(50),
  mitigationPlan: z.string(),
});
type RiskForm = z.infer<typeof schema>;
type OwnerOption = { value: string; label: string };
const withCurrent = (values: readonly string[], current: string) => options(values.includes(current) ? values : [...values, current]);
const kindTones = { ...riskKindTone, Issue: "warn" } as const;
const severityTones = { ...severityTone, High: "warn", Low: "mute" } as const;
const badgeDot = <span className="block size-1.5 rounded-full bg-current" />;

function errorText(error: unknown) {
  if (error instanceof ApiError) return error.detail || error.message;
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}

function riskWrite(risk: ProjectRisk): RiskWrite {
  return { type: risk.type, severity: risk.severity, title: risk.title, description: risk.description, ownerId: risk.ownerId, dueDate: risk.dueDate, status: risk.status, mitigationPlan: risk.mitigationPlan };
}

function RiskDialog({ open, onOpenChange, risk, owners, ownerState, onSave, loading, error }: { open: boolean; onOpenChange: (open: boolean) => void; risk: ProjectRisk | null; owners: OwnerOption[]; ownerState: ReactNode; onSave: (values: RiskForm) => void; loading: boolean; error: unknown }) {
  const { control, handleSubmit, reset } = useForm<RiskForm>({
    resolver: zodResolver(schema),
    values: risk
      ? { ...riskWrite(risk), description: risk.description ?? "", mitigationPlan: risk.mitigationPlan ?? "", ownerId: risk.ownerId === null ? null : String(risk.ownerId) }
      : { type: "Risk", severity: "Medium", title: "", description: "", ownerId: null, dueDate: null, status: "Open", mitigationPlan: "" },
  });
  useEffect(() => {
    if (open) reset();
  }, [open, reset]);

  return (
    <FormDialog open={open} onOpenChange={onOpenChange} title={risk ? `R-${risk.riskId} · Edit` : "Raise risk or issue"} description="Risk = might happen · Issue = happening · Blocker = stopping work" submitLabel={risk ? "Save changes" : "Raise"} size="lg" loading={loading} onSubmit={(event) => void handleSubmit(onSave)(event)}>
      <AppStack gap="md">
        {error ? <AppAlert tone="error" title="Couldn't save risk or issue" live>{errorText(error)}</AppAlert> : null}
        {ownerState}
        <AppGrid columns={12}>
          <AppGridItem span={fieldColumns.half}><FormSelect control={control} name="type" label="Type" options={withCurrent(RISK_KINDS, risk?.type ?? "Risk")} required /></AppGridItem>
          <AppGridItem span={fieldColumns.half}><FormSelect control={control} name="severity" label="Severity" options={withCurrent(SEVERITIES, risk?.severity ?? "Medium")} required /></AppGridItem>
          <AppGridItem span={fieldColumns.full}><FormTextField control={control} name="title" inputType="text" label="Title" placeholder="Short summary" maxLength={255} required /></AppGridItem>
          <AppGridItem span={fieldColumns.full}><FormTextField control={control} name="description" inputType="multiline" minRows={2} label="Description" placeholder="Impact and context" /></AppGridItem>
          <AppGridItem span={fieldColumns.half}>
            <Controller control={control} name="ownerId" render={({ field, fieldState }) => <AppAutocomplete id="risk-owner" name={field.name} label="Owner" value={field.value} onValueChange={field.onChange} onBlur={field.onBlur} error={fieldState.error?.message} options={owners} placeholder="Unassigned" />} />
          </AppGridItem>
          <AppGridItem span={fieldColumns.half}><FormDateField control={control} name="dueDate" label="Due date" clearable /></AppGridItem>
          <AppGridItem span={fieldColumns.half}><FormSelect control={control} name="status" label="Status" options={withCurrent(RISK_STATUSES, risk?.status ?? "Open")} required /></AppGridItem>
          <AppGridItem span={fieldColumns.full}><FormTextField control={control} name="mitigationPlan" inputType="multiline" minRows={2} label="Mitigation plan" placeholder="How will we reduce or resolve it?" /></AppGridItem>
        </AppGrid>
      </AppStack>
    </FormDialog>
  );
}

function CloseDialog({ risk, onOpenChange, onClose, loading, error }: { risk: ProjectRisk | null; onOpenChange: (open: boolean) => void; onClose: (resolution: string) => void; loading: boolean; error: unknown }) {
  const { control, handleSubmit } = useForm<{ resolution: string }>({ resolver: zodResolver(z.object({ resolution: z.string().trim().min(1, "Say how it was resolved.") })), values: { resolution: "" } });
  return (
    <FormDialog open={risk !== null} onOpenChange={onOpenChange} title={`Close R-${risk?.riskId ?? ""}`} description={risk?.title} submitLabel="Close item" loading={loading} onSubmit={(event) => void handleSubmit((values) => onClose(values.resolution))(event)}>
      <AppStack gap="md">
        {error ? <AppAlert tone="error" title="Couldn't close item" live>{errorText(error)}</AppAlert> : null}
        <FormTextField control={control} name="resolution" inputType="multiline" minRows={3} label="Resolution" placeholder="How was it resolved or mitigated?" required />
      </AppStack>
    </FormDialog>
  );
}

const filterLabels = { type: "Type", severity: "Severity", status: "Status", ownerId: "Owner" } as const;
type FilterKey = keyof RiskFilters;
type FilterForm = Omit<RiskFilters, "ownerId"> & { ownerId: string | null };

function RiskFilterDialog({ open, onOpenChange, values, onApply, owners, ownerState }: { open: boolean; onOpenChange: (open: boolean) => void; values: RiskFilters; onApply: (values: RiskFilters) => void; owners: OwnerOption[]; ownerState: ReactNode }) {
  const { control, handleSubmit } = useForm<FilterForm>({ values: { ...values, ownerId: values.ownerId === null ? null : String(values.ownerId) } });
  return (
    <FormDialog open={open} onOpenChange={onOpenChange} title="Filter risks & issues" description="Show only the items that match all of these." submitLabel="Apply filters"
      leading={<AppButton variant="ghost" onClick={() => { onApply(emptyRiskFilters); onOpenChange(false); }}>Clear all</AppButton>}
      onSubmit={(event) => void handleSubmit((form) => { onApply({ ...form, ownerId: form.ownerId === null ? null : Number(form.ownerId) }); onOpenChange(false); })(event)}>
      <AppStack gap="md">
        {ownerState}
        <AppGrid columns={12}>
          <AppGridItem span={fieldColumns.half}><FormSelect control={control} name="type" label="Type" options={options(RISK_KINDS)} placeholder="Any" clearable /></AppGridItem>
          <AppGridItem span={fieldColumns.half}><FormSelect control={control} name="severity" label="Severity" options={options(SEVERITIES)} placeholder="Any" clearable /></AppGridItem>
          <AppGridItem span={fieldColumns.half}><FormSelect control={control} name="status" label="Status" options={options(RISK_STATUSES)} placeholder="Any" clearable /></AppGridItem>
          <AppGridItem span={fieldColumns.half}>
            <Controller control={control} name="ownerId" render={({ field }) => <AppAutocomplete id="risk-filter-owner" name={field.name} label="Owner" value={field.value} onValueChange={field.onChange} onBlur={field.onBlur} options={owners} placeholder="Any" />} />
          </AppGridItem>
        </AppGrid>
      </AppStack>
    </FormDialog>
  );
}

/** Project-scoped backend risks, with server search/filtering and local paging of the returned list. */
export function RisksTab({ projectId, today, canEditRisks }: TabProps) {
  const time = useUiTime();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState(emptyRiskFilters);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const all = useRisks(projectId);
  const query = useRisks(projectId, search, filters);
  const action = useProjectAction("risks", projectId, canEditRisks, async (id, signal) => {
    const risk = await getRisk<ProjectRisk>(id, signal);
    if (risk.projectId !== projectId || risk.riskId !== id) throw new Error("The risk or issue does not belong to this project.");
    return risk;
  });
  const editing = action.action === "edit" ? action.item : null;
  const closing = action.action === "close" ? action.item : null;
  const deleting = action.action === "delete" ? action.item : null;
  const raising = action.action === "add";
  const filtersOpen = action.action === "filter";
  const ownersQuery = useQuery({
    queryKey: ["pm-risk-owners"],
    queryFn: ({ signal }) => getRiskOwners<RiskOwner>(signal),
    enabled: projectId !== null && (raising || editing !== null || filtersOpen),
    retry: false,
  });
  const refresh = () => queryClient.invalidateQueries({ queryKey: riskKey(projectId) });
  const latest = async (id: number) => {
    const risk = await getRisk<ProjectRisk>(id);
    if (risk.projectId !== projectId || risk.riskId !== id) throw new Error("The risk or issue does not belong to this project.");
    return risk;
  };
  const save = useMutation({
    mutationKey: ["pm-risk-save", action.key],
    mutationFn: async (values: RiskForm) => {
      const dismiss = action.dismiss;
      if (projectId === null) throw new Error("A saved project is required.");
      const body: RiskWrite = { ...values, ownerId: values.ownerId === null ? null : Number(values.ownerId) };
      if (editing) await updateRisk(editing.riskId, body);
      else await createRisk({ ...body, projectId });
      return { dismiss, edited: editing !== null };
    },
    onSuccess: async ({ dismiss, edited }) => {
      await refresh();
      appToast.success(edited ? "Item updated" : "Item raised");
      dismiss();
    },
  });
  const close = useMutation({
    mutationKey: ["pm-risk-close", action.key],
    mutationFn: async (resolution: string) => {
      const dismiss = action.dismiss;
      if (!closing) throw new Error("Choose an item to close.");
      const risk = await latest(closing.riskId);
      const mitigationPlan = [risk.mitigationPlan, `Resolution: ${resolution}`].filter(Boolean).join("\n\n");
      await updateRisk(risk.riskId, { ...riskWrite(risk), status: "Closed", mitigationPlan });
      return dismiss;
    },
    onSuccess: async (dismiss) => { await refresh(); appToast.success("Item closed"); dismiss(); },
  });
  const remove = useMutation({
    mutationKey: ["pm-risk-delete", action.key],
    mutationFn: (id: number) => deleteRisk(id),
    onSuccess: async () => { await refresh(); appToast.success("Item deleted"); },
  });

  const ownerNames = new Map<number, string>();
  for (const risk of [...(all.data ?? []), ...(editing ? [editing] : [])]) {
    if (risk.ownerId !== null) ownerNames.set(risk.ownerId, risk.ownerName || `Owner ${risk.ownerId}`);
  }
  for (const owner of ownersQuery.data ?? []) ownerNames.set(owner.entityId, owner.name);
  const owners = [...ownerNames].map(([id, name]) => ({ value: String(id), label: name }));
  const ownerState = ownersQuery.error ? <AppErrorState error={ownersQuery.error} onRetry={() => void ownersQuery.refetch()} /> : ownersQuery.isPending ? <AppLoadingState label="Loading owners" /> : null;
  const day = (date: string | null) => date ? time.formatData(FormatDataType.Date, date) : "—";
  const busy = save.isPending || close.isPending || action.loading || remove.isPending;
  const rows = query.data ?? [];
  const currentPage = Math.min(page, Math.max(1, Math.ceil(rows.length / pageSize)));
  const paged = {
    state: { page: currentPage, pageSize, search },
    update: () => {},
    query: {
      data: query.data ? { items: rows.slice((currentPage - 1) * pageSize, currentPage * pageSize), totalCount: rows.length, page: currentPage, pageSize } : undefined,
      isPending: query.isPending, error: query.error, refetch: query.refetch,
    },
    server: {
      totalCount: rows.length, page: currentPage, pageSize, sort: undefined, stale: query.isFetching,
      onPageChange: setPage,
      onPageSizeChange: (size: number) => { setPageSize(size); setPage(1); },
      onSortChange: () => {},
    },
  };
  const applyFilters = (next: RiskFilters) => { setFilters(next); setPage(1); };
  const columns: AppTableColumn<ProjectRisk>[] = [
    { id: "title", header: "Item", size: 330, minSize: 260, enableSorting: false, cell: ({ row }) => (
      <div className="flex min-w-0 flex-col gap-0.5 leading-tight">
        <span className="font-semibold">{row.original.title}</span>
        <span className="text-caption text-muted-foreground">R-{row.original.riskId}{row.original.mitigationPlan ? ` · Mitigation: ${row.original.mitigationPlan}` : ""}</span>
      </div>
    ) },
    { id: "type", header: "Type", size: 80, minSize: 76, enableSorting: false, cell: ({ row }) => <AppBadge tone={riskTone(row.original.type, kindTones)} icon={badgeDot}>{row.original.type}</AppBadge> },
    { id: "severity", header: "Severity", size: 90, minSize: 86, enableSorting: false, cell: ({ row }) => <AppBadge tone={riskTone(row.original.severity, severityTones)} icon={badgeDot}>{row.original.severity}</AppBadge> },
    { id: "owner", header: "Owner", size: 140, minSize: 130, enableSorting: false, cell: ({ row }) => <PersonCell name={row.original.ownerName || (row.original.ownerId === null ? "" : `Owner ${row.original.ownerId}`)} /> },
    { id: "status", header: "Status", size: 110, minSize: 100, enableSorting: false, cell: ({ row }) => <AppBadge tone={riskTone(row.original.status, riskStatusTone)} icon={badgeDot}>{row.original.status}</AppBadge> },
    { id: "raised", header: "Raised", size: 110, minSize: 100, enableSorting: false, cell: ({ row }) => <time dateTime={riskCreatedAt(row.original.createdAt)}>{formatDate(riskCreatedAt(row.original.createdAt), { locale: time.locale, timeZone: time.timeZone, format: { date: { day: "2-digit", month: "2-digit", year: "numeric" } } })}</time> },
    { id: "due", header: "Due", size: 110, minSize: 104, enableSorting: false, cell: ({ row }) => row.original.dueDate ? <time dateTime={row.original.dueDate} className={row.original.status !== "Closed" && row.original.dueDate < today ? "text-(--tr-bad-text)" : undefined}>{day(row.original.dueDate)}</time> : day(null) },
    ...(canEditRisks ? [{
      id: "actions", header: "Action", enableSorting: false, align: "right", size: 112, minSize: 112,
      cell: ({ row }) => (
        <AppStack direction="row" gap="sm" justify="end">
          {row.original.status !== "Closed" ? <AppButton iconOnly size="sm" variant="ghost" ariaLabel={`Close R-${row.original.riskId}`} disabled={busy} onClick={() => action.open("close", row.original.riskId)}><Check aria-hidden="true" /></AppButton> : null}
          <AppButton iconOnly size="sm" variant="ghost" ariaLabel={`Edit R-${row.original.riskId}`} disabled={busy} onClick={() => action.open("edit", row.original.riskId)}><SquarePen aria-hidden="true" /></AppButton>
          <AppButton iconOnly size="sm" variant="ghost" ariaLabel={`Delete R-${row.original.riskId}`} disabled={busy} onClick={() => action.open("delete", row.original.riskId)}><Trash2 aria-hidden="true" /></AppButton>
        </AppStack>
      ),
    } satisfies AppTableColumn<ProjectRisk>] : []),
  ];
  const chips = (Object.keys(filterLabels) as FilterKey[]).filter((key) => filters[key] !== null).map((key) => ({ value: key, label: `${filterLabels[key]}: ${key === "ownerId" && filters.ownerId !== null ? ownerNames.get(filters.ownerId) || `Owner ${filters.ownerId}` : filters[key]}` }));
  const open = (all.data ?? []).filter((risk) => risk.status !== "Closed");
  const tile = (label: string, value: number, note: string, tone: "warn" | "bad" | "ok", icon: ReactNode, pick: Partial<RiskFilters>) => (
    <AppGridItem span={{ base: 12, sm: 6, xl: 3 }}>
      <AppStack direction="row">
        <AppStatTile
          label={<span className="flex items-start justify-between gap-3"><span>{label}</span><span aria-hidden="true" className={`flex size-7 shrink-0 items-center justify-center rounded-md ${tone === "warn" ? "bg-(--tr-warn-bg) text-(--tr-warn-text)" : tone === "bad" ? "bg-(--tr-bad-bg) text-(--tr-bad-text)" : "bg-(--tr-ok-bg) text-(--tr-ok-text)"}`}>{icon}</span></span>}
          labelText={label} value={<span className="text-foreground">{value}</span>} note={note}
          loading={all.isPending} error={all.error} onRetry={() => void all.refetch()}
          onClick={() => applyFilters({ ...emptyRiskFilters, ...pick })} actionLabel={false}
        />
      </AppStack>
    </AppGridItem>
  );

  if (projectId === null) return <AppNote variant="amber">Risks and issues are available only for projects saved in the backend.</AppNote>;

  return (
    <>
      <div className="[--tr-card-shadow:none] [--tr-card-radius:var(--tr-radius)] [--tr-card-padding:1rem] [--tr-button-height:2.25rem] [--tr-control-height:2.25rem] [--tr-table-header-transform:uppercase] [--tr-table-header-tracking:0.08em] [--tr-table-header-size:var(--tr-font-size-caption)] [--tr-table-header-bg:var(--tr-surface-muted)]">
        <AppStack gap="md">
          <SectionHead title="Risks & issues" subtitle="Track what could go wrong (risks), what has gone wrong (issues) and what stops work (blockers)." actions={canEditRisks ? <AppButton startIcon={<Plus aria-hidden="true" />} disabled={busy} onClick={() => action.open("add")}>Raise risk or issue</AppButton> : undefined} />
          {action.loading ? <AppLoadingState label="Loading risk or issue details" /> : null}
          {action.error ? <AppAlert tone="error" title="Couldn't open risk or issue action">
            <AppStack gap="sm">
              <span>{errorText(action.error)}</span>
              <AppStack direction="row" gap="sm">
                {action.retry ? <AppButton variant="outline" onClick={action.retry}>Retry</AppButton> : null}
                <AppButton variant="ghost" onClick={action.dismiss}>Back to risks & issues</AppButton>
              </AppStack>
            </AppStack>
          </AppAlert> : null}
          <AppGrid columns={12}>
            {tile("Open risks", open.filter((risk) => risk.type === "Risk").length, "Could affect delivery", "warn", <TriangleAlert className="size-4" />, { type: "Risk" })}
            {tile("Open issues", open.filter((risk) => risk.type === "Issue").length, "Happening now", "bad", <TriangleAlert className="size-4" />, { type: "Issue" })}
            {tile("Blockers", open.filter((risk) => risk.type === "Blocker").length, "Stopping work", "bad", <CircleX className="size-4" />, { type: "Blocker" })}
            {tile("Closed", (all.data?.length ?? 0) - open.length, "Resolved or mitigated", "ok", <CircleCheck className="size-4" />, { status: "Closed" })}
          </AppGrid>
          <DataTable<ProjectRisk> id="pm-risks" label="Risks and issues" itemName="items" columns={columns} paged={paged} getRowId={(risk) => String(risk.riskId)} getRowLabel={(risk) => risk.title} density="comfortable" resizable={false} hideSinglePagePagination
            toolbar={<div className="border-b border-border p-3">
              <AppStack gap="sm">
                <AppStack direction="row" gap="md" justify="between" align="center" wrap>
                  <AppStack direction="row" gap="sm" align="center" wrap>
                    <AppSearchInput label="Search risks" hideLabel placeholder="Search by ID or title" defaultValue={search} onSearch={(text) => { setSearch(text); setPage(1); }} width="md" />
                    <AppButton variant="outline" startIcon={<Filter aria-hidden="true" />} badgeCount={chips.length || undefined} onClick={() => action.open("filter")}>{chips.length ? `Filters · ${chips.length}` : "Filters"}</AppButton>
                    {chips.length ? <AppTagGroup label="Applied filters" items={chips} onRemove={(key) => applyFilters({ ...filters, [key]: null })} /> : null}
                    {chips.length ? <AppButton variant="ghost" onClick={() => applyFilters(emptyRiskFilters)}>Clear all</AppButton> : null}
                  </AppStack>
                  <span className="text-caption text-muted-foreground">{query.data ? `${rows.length.toLocaleString(time.locale)} ${rows.length === 1 ? "item" : "items"}` : query.isPending ? "Loading items..." : "Items unavailable"}</span>
                </AppStack>
              </AppStack>
            </div>}
            emptyState={{ title: "No risks or issues match", description: "Raise a new item, try another search or clear the filters." }} />
        </AppStack>
      </div>
      <RiskFilterDialog key={`filter-${action.key}`} open={filtersOpen} onOpenChange={(value) => { if (!value) action.dismiss(); }} values={filters} onApply={applyFilters} owners={owners} ownerState={ownerState} />
      <RiskDialog key={`save-${action.key}`} open={raising || editing !== null} onOpenChange={(value) => { if (!value && !save.isPending) action.dismiss(); }} risk={editing} owners={owners} ownerState={ownerState} onSave={(values) => { if (!save.isPending) save.mutate(values); }} loading={save.isPending} error={save.error} />
      <CloseDialog key={`close-${action.key}`} risk={closing} onOpenChange={(value) => { if (!value && !close.isPending) action.dismiss(); }} onClose={(resolution) => { if (!close.isPending) close.mutate(resolution); }} loading={close.isPending} error={close.error} />
      <ConfirmDialog key={`delete-${action.key}`} open={deleting !== null} onOpenChange={(value) => { if (!value) action.dismiss(); }} title={`Delete R-${deleting?.riskId ?? ""}?`} message="This item will be removed. This cannot be undone." tone="danger" confirmLabel="Delete" onConfirm={async () => {
        if (!deleting) throw new Error("Choose an item to delete.");
        await remove.mutateAsync(deleting.riskId);
      }} />
    </>
  );
}
