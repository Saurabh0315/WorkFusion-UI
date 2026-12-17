import { zodResolver } from "@hookform/resolvers/zod";
import { AppBadge, AppButton, AppGrid, AppGridItem, AppSearchInput, AppStack, AppStatTile, AppTagGroup, FormatDataType, useUiTime, type AppTableColumn } from "@techraq/ui-react";
import { appToast, ConfirmDialog, DataTable, fieldColumns, FormDateField, FormSelect, FormTextField } from "@techraq-platform/platform";
import { Check, CirclePlus, Filter, SquarePen, Trash2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { FilterDialog, FormDialog, PersonCell, SectionHead, TwoLine, options, riskKindTone, riskStatusTone, severityTone, useClientPaged } from "./parts";
import type { TabProps } from "./tab";
import { RISK_KINDS, RISK_STATUSES, SEVERITIES, type WorkRisk } from "./types";
import { logActivity } from "./useWorkspace";

const schema = z.object({
  kind: z.enum(RISK_KINDS),
  severity: z.enum(SEVERITIES),
  title: z.string().trim().min(1, "Enter a short summary."),
  description: z.string(),
  owner: z.string().nullable().refine((v) => !!v, "Choose the owner."),
  due: z.string().nullable(),
  status: z.enum(RISK_STATUSES),
  mitigation: z.string(),
});
type RiskForm = z.infer<typeof schema>;

function RiskDialog({ open, onOpenChange, risk, owners, owner, onSave }: { open: boolean; onOpenChange: (open: boolean) => void; risk: WorkRisk | null; owners: string[]; owner: string; onSave: (v: RiskForm) => void }) {
  const { control, handleSubmit } = useForm<RiskForm>({
    resolver: zodResolver(schema),
    values: risk ? { kind: risk.kind, severity: risk.severity, title: risk.title, description: risk.description, owner: risk.owner, due: risk.due || null, status: risk.status, mitigation: risk.mitigation } : { kind: "Risk", severity: "Medium", title: "", description: "", owner, due: null, status: "Open", mitigation: "" },
  });
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={risk ? `${risk.id} · Edit` : "Raise risk or issue"}
      description="Risk = might happen · Issue = happening · Blocker = stopping work"
      submitLabel={risk ? "Save changes" : "Raise"}
      size="lg"
      onSubmit={(e) => {
        void handleSubmit((v) => {
          onSave(v);
          onOpenChange(false);
        })(e);
      }}
    >
      <AppGrid columns={12}>
        <AppGridItem span={fieldColumns.half}>
          <FormSelect control={control} name="kind" label="Type" options={options(RISK_KINDS)} />
        </AppGridItem>
        <AppGridItem span={fieldColumns.half}>
          <FormSelect control={control} name="severity" label="Severity" options={options(SEVERITIES)} />
        </AppGridItem>
        <AppGridItem span={fieldColumns.full}>
          <FormTextField control={control} name="title" inputType="text" label="Title" placeholder="Short summary" required />
        </AppGridItem>
        <AppGridItem span={fieldColumns.full}>
          <FormTextField control={control} name="description" inputType="multiline" minRows={2} label="Description" placeholder="Impact and context" />
        </AppGridItem>
        <AppGridItem span={fieldColumns.half}>
          <FormSelect control={control} name="owner" label="Owner" options={options(owners)} searchable required />
        </AppGridItem>
        <AppGridItem span={fieldColumns.half}>
          <FormDateField control={control} name="due" label="Due date" clearable />
        </AppGridItem>
        {risk ? (
          <AppGridItem span={fieldColumns.half}>
            <FormSelect control={control} name="status" label="Status" options={options(RISK_STATUSES)} />
          </AppGridItem>
        ) : null}
        <AppGridItem span={fieldColumns.full}>
          <FormTextField control={control} name="mitigation" inputType="multiline" minRows={2} label="Mitigation plan" placeholder="How will we reduce or resolve it?" />
        </AppGridItem>
      </AppGrid>
    </FormDialog>
  );
}

function CloseDialog({ risk, onOpenChange, onClose }: { risk: WorkRisk | null; onOpenChange: (open: boolean) => void; onClose: (resolution: string) => void }) {
  const { control, handleSubmit } = useForm<{ resolution: string }>({ resolver: zodResolver(z.object({ resolution: z.string().trim().min(1, "Say how it was resolved.") })), values: { resolution: "" } });
  return (
    <FormDialog
      open={risk !== null}
      onOpenChange={onOpenChange}
      title={`Close ${risk?.id ?? ""}`}
      description={risk?.title}
      submitLabel="Close item"
      onSubmit={(e) => {
        void handleSubmit((v) => {
          onClose(v.resolution.trim());
          onOpenChange(false);
        })(e);
      }}
    >
      <FormTextField control={control} name="resolution" inputType="multiline" minRows={3} label="Resolution" placeholder="How was it resolved or mitigated?" required />
    </FormDialog>
  );
}

const filterLabels = { kind: "Type", severity: "Severity", status: "Status", owner: "Owner" } as const;
type FilterKey = keyof typeof filterLabels;
const noFilters: Record<FilterKey, string | null> = { kind: null, severity: null, status: null, owner: null };

/** Risks & issues: what could go wrong, what has gone wrong and what stops work, with counts, search, filters and actions. */
export function RisksTab({ ws, act, today, canEdit }: TabProps) {
  const time = useUiTime();
  const day = (d: string) => (d ? time.formatData(FormatDataType.Date, d) : "—");
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState(noFilters);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [editing, setEditing] = useState<WorkRisk | null>(null);
  const [raising, setRaising] = useState(false);
  const [closing, setClosing] = useState<WorkRisk | null>(null);
  const [deleting, setDeleting] = useState<WorkRisk | null>(null);

  const text = search.trim().toLowerCase();
  const rows = ws.risks.filter((r) => (!text || `${r.id}${r.title}`.toLowerCase().includes(text)) && (Object.keys(filters) as FilterKey[]).every((k) => !filters[k] || r[k] === filters[k]));
  const paged = useClientPaged(rows, () => 0);
  const open = ws.risks.filter((r) => r.status !== "Closed");
  const owners = ws.members.map((m) => m.name);

  const columns: AppTableColumn<WorkRisk>[] = [
    { id: "title", header: "Item", minSize: 280, enableSorting: false, cell: ({ row }) => <TwoLine title={row.original.title} sub={`${row.original.id}${row.original.mitigation ? ` · Mitigation: ${row.original.mitigation}` : ""}`} /> },
    { id: "kind", header: "Type", minSize: 100, enableSorting: false, cell: ({ row }) => <AppBadge tone={riskKindTone[row.original.kind]}>{row.original.kind}</AppBadge> },
    { id: "severity", header: "Severity", minSize: 110, enableSorting: false, cell: ({ row }) => <AppBadge tone={severityTone[row.original.severity]}>{row.original.severity}</AppBadge> },
    { id: "owner", header: "Owner", minSize: 180, enableSorting: false, cell: ({ row }) => <PersonCell name={row.original.owner} /> },
    { id: "status", header: "Status", minSize: 120, enableSorting: false, cell: ({ row }) => <AppBadge tone={riskStatusTone[row.original.status]} dot>{row.original.status}</AppBadge> },
    { id: "raised", header: "Raised", minSize: 110, enableSorting: false, cell: ({ row }) => row.original.raised },
    {
      id: "due",
      header: "Due",
      minSize: 120,
      enableSorting: false,
      cell: ({ row }) => {
        const r = row.original;
        return r.status !== "Closed" && r.due && r.due < today ? <AppBadge tone="bad">{day(r.due)}</AppBadge> : day(r.due);
      },
    },
    ...(canEdit
      ? [
          {
            id: "actions",
            header: "Action",
            enableSorting: false,
            align: "center",
            minSize: 150,
            cell: ({ row }) => (
              <AppStack direction="row" gap="sm" justify="center">
                {row.original.status !== "Closed" ? (
                  <AppButton iconOnly size="sm" variant="ghost" ariaLabel={`Close ${row.original.id}`} onClick={() => setClosing(row.original)}>
                    <Check aria-hidden="true" />
                  </AppButton>
                ) : null}
                <AppButton iconOnly size="sm" variant="ghost" ariaLabel={`Edit ${row.original.id}`} onClick={() => setEditing(row.original)}>
                  <SquarePen aria-hidden="true" />
                </AppButton>
                <AppButton iconOnly size="sm" variant="ghost" ariaLabel={`Delete ${row.original.id}`} onClick={() => setDeleting(row.original)}>
                  <Trash2 aria-hidden="true" />
                </AppButton>
              </AppStack>
            ),
          } satisfies AppTableColumn<WorkRisk>,
        ]
      : []),
  ];

  const chips = (Object.keys(filterLabels) as FilterKey[]).filter((k) => filters[k]).map((k) => ({ value: k, label: `${filterLabels[k]}: ${filters[k]}` }));
  const save = (v: RiskForm) =>
    act((w) => {
      if (editing) {
        w.risks = w.risks.map((r) => (r.id === editing.id ? { ...r, ...v, owner: v.owner ?? r.owner, due: v.due ?? "" } : r));
        logActivity(w, "risks", `updated ${editing.id}`);
      } else {
        const id = `R-${w.risks.length + 1}`;
        w.risks.unshift({ id, ...v, owner: v.owner ?? "", due: v.due ?? "", status: "Open", raised: day(today) });
        logActivity(w, "risks", `raised ${v.kind.toLowerCase()}: ${v.title}`);
      }
    });

  const tile = (label: string, value: number, note: string, variant: "default" | "warn" | "alert" | "good", pick: Partial<Record<FilterKey, string>>) => (
    <AppGridItem span={{ base: 12, sm: 6, xl: 3 }}>
      <AppStatTile label={label} value={value} note={note} variant={variant} onClick={() => setFilters({ ...noFilters, ...pick })} actionLabel={false} />
    </AppGridItem>
  );

  return (
    <AppStack gap="md">
      <SectionHead
        title="Risks & issues"
        subtitle="Track what could go wrong (risks), what has gone wrong (issues) and what stops work (blockers)."
        actions={
          canEdit ? (
            <AppButton startIcon={<CirclePlus aria-hidden="true" />} onClick={() => setRaising(true)}>
              Raise risk or issue
            </AppButton>
          ) : undefined
        }
      />
      <AppGrid columns={12}>
        {tile("Open risks", open.filter((r) => r.kind === "Risk").length, "Could affect delivery", "warn", { kind: "Risk" })}
        {tile("Open issues", open.filter((r) => r.kind === "Issue").length, "Happening now", "alert", { kind: "Issue" })}
        {tile("Blockers", open.filter((r) => r.kind === "Blocker").length, "Stopping work", "alert", { kind: "Blocker" })}
        {tile("Closed", ws.risks.length - open.length, "Resolved or mitigated", "good", { status: "Closed" })}
      </AppGrid>
      <AppStack direction="row" gap="sm" align="center" wrap>
        <AppSearchInput label="Search risks" hideLabel placeholder="Search by ID or title" defaultValue={search} onSearch={setSearch} width="md" />
        <AppButton variant="outline" startIcon={<Filter aria-hidden="true" />} badgeCount={chips.length || undefined} onClick={() => setFiltersOpen(true)}>
          {chips.length ? `Filters · ${chips.length}` : "Filters"}
        </AppButton>
        {chips.length ? <AppTagGroup label="Applied filters" items={chips} onRemove={(k) => setFilters({ ...filters, [k]: null })} /> : null}
        {chips.length ? (
          <AppButton variant="ghost" onClick={() => setFilters(noFilters)}>
            Clear all
          </AppButton>
        ) : null}
      </AppStack>
      <DataTable<WorkRisk> id="pm-risks" label="Risks and issues" itemName="items" columns={columns} paged={paged} getRowId={(r) => r.id} getRowLabel={(r) => r.title} density="comfortable" emptyState={{ title: "No risks or issues match", description: "Try another search or clear the filters." }} />
      <FilterDialog
        open={filtersOpen}
        onOpenChange={setFiltersOpen}
        title="Filter risks & issues"
        fields={[
          { key: "kind", label: "Type", options: RISK_KINDS },
          { key: "severity", label: "Severity", options: SEVERITIES },
          { key: "status", label: "Status", options: RISK_STATUSES },
          { key: "owner", label: "Owner", options: owners },
        ]}
        values={filters}
        onApply={(v) => setFilters(v as typeof filters)}
      />
      <RiskDialog open={raising || editing !== null} onOpenChange={(o) => !o && (setRaising(false), setEditing(null))} risk={editing} owners={owners} owner={owners[0] ?? ""} onSave={save} />
      <CloseDialog
        risk={closing}
        onOpenChange={(o) => !o && setClosing(null)}
        onClose={(resolution) => {
          if (!closing) return;
          act((w) => {
            w.risks = w.risks.map((r) => (r.id === closing.id ? { ...r, status: "Closed", mitigation: resolution } : r));
            logActivity(w, "risks", `closed ${closing.id}`);
          });
          appToast.success("Item closed", { description: closing.id });
        }}
      />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete ${deleting?.id ?? "this item"}?`}
        message="This item will be removed. This cannot be undone."
        tone="danger"
        confirmLabel="Delete"
        onConfirm={() => {
          if (!deleting) return;
          act((w) => {
            w.risks = w.risks.filter((r) => r.id !== deleting.id);
            logActivity(w, "risks", `deleted ${deleting.id}`);
          });
          appToast.success("Item deleted");
        }}
      />
    </AppStack>
  );
}
