import { zodResolver } from "@hookform/resolvers/zod";
import { AppBadge, AppGrid, AppGridItem, AppPanel, AppProgressBar, AppStack, AppText, AppAvatar, AppButton, FormatDataType, useUiTime, type AppTableColumn } from "@techraq/ui-react";
import { appToast, ConfirmDialog, DataTable, fieldColumns, FormDateField, FormSelect } from "@techraq-platform/platform";
import { CirclePlus } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { PEOPLE, PEOPLE_NAMES } from "../model";
import { FormDialog, PersonCell, SectionHead, options, useClientPaged } from "./parts";
import type { TabProps } from "./tab";
import { ALLOCATIONS, MEMBER_ROLES, type Member } from "./types";
import { logActivity } from "./useWorkspace";

const schema = z.object({ name: z.string().nullable().refine((v) => !!v, "Choose a person."), role: z.string(), allocation: z.string(), joined: z.string().nullable() });
type MemberForm = z.infer<typeof schema>;

function MemberDialog({ open, onOpenChange, member, available, today, onSave }: { open: boolean; onOpenChange: (open: boolean) => void; member: Member | null; available: string[]; today: string; onSave: (v: MemberForm) => void }) {
  const { control, handleSubmit } = useForm<MemberForm>({
    resolver: zodResolver(schema),
    values: member ? { name: member.name, role: member.role, allocation: String(member.allocation), joined: member.joined } : { name: null, role: "Developer", allocation: "100", joined: today },
  });
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={member ? `Edit ${member.name}` : "Add member"}
      description={member ? member.role : undefined}
      submitLabel={member ? "Save changes" : "Add member"}
      onSubmit={(e) => {
        void handleSubmit((v) => {
          onSave(v);
          onOpenChange(false);
        })(e);
      }}
    >
      <AppGrid columns={12}>
        {member ? null : (
          <AppGridItem span={fieldColumns.full}>
            <FormSelect control={control} name="name" label="Person" options={available.map((n) => ({ value: n, label: `${n} · ${PEOPLE[n]?.role}` }))} placeholder="Select a person" searchable required />
          </AppGridItem>
        )}
        <AppGridItem span={fieldColumns.half}>
          {member?.leader ? <FormSelect control={control} name="role" label="Project role" options={options([member.role])} disabled /> : <FormSelect control={control} name="role" label="Project role" options={options(MEMBER_ROLES)} />}
        </AppGridItem>
        <AppGridItem span={fieldColumns.half}>
          <FormSelect control={control} name="allocation" label="Allocation" options={ALLOCATIONS.map((a) => ({ value: String(a), label: `${a}%` }))} />
        </AppGridItem>
        <AppGridItem span={fieldColumns.half}>
          <FormDateField control={control} name="joined" label="Start date" clearable />
        </AppGridItem>
      </AppGrid>
    </FormDialog>
  );
}

/** Team: the three leaders and every member with role, department and allocation; add, edit and remove members. */
export function TeamTab({ project, ws, act, today, canEdit }: TabProps) {
  const time = useUiTime();
  const [editing, setEditing] = useState<Member | null>(null);
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState<Member | null>(null);
  const paged = useClientPaged(ws.members, (a, b, id) => String(a[id as keyof Member]).localeCompare(String(b[id as keyof Member])), 25);
  const available = PEOPLE_NAMES.filter((n) => !ws.members.some((m) => m.name === n));

  const columns: AppTableColumn<Member>[] = [
    { id: "name", header: "Member", minSize: 220, enableSorting: false, cell: ({ row }) => <PersonCell name={row.original.name} detail={PEOPLE[row.original.name]?.role} /> },
    {
      id: "role",
      header: "Project role",
      minSize: 200,
      enableSorting: false,
      cell: ({ row }) => (
        <AppStack direction="row" gap="sm" align="center">
          <span>{row.original.role}</span>
          {row.original.leader ? <AppBadge tone="info">Leadership</AppBadge> : null}
        </AppStack>
      ),
    },
    { id: "department", header: "Department", minSize: 160, enableSorting: false, cell: ({ row }) => PEOPLE[row.original.name]?.department ?? "—" },
    { id: "allocation", header: "Allocation", minSize: 170, enableSorting: false, cell: ({ row }) => <AppProgressBar label={`${row.original.name} allocation`} hideLabel value={row.original.allocation} valueText={`${row.original.allocation}%`} /> },
    { id: "joined", header: "Joined", minSize: 120, enableSorting: false, cell: ({ row }) => (row.original.joined ? time.formatData(FormatDataType.Date, row.original.joined) : "—") },
  ];

  const save = (v: MemberForm) =>
    act((w) => {
      if (editing) {
        w.members = w.members.map((m) => (m.name === editing.name ? { ...m, role: editing.leader ? m.role : v.role, allocation: Number(v.allocation), joined: v.joined ?? m.joined } : m));
        logActivity(w, "team", `updated ${editing.name}`);
      } else if (v.name) {
        w.members.push({ name: v.name, role: v.role, allocation: Number(v.allocation), joined: v.joined ?? today, leader: false });
        logActivity(w, "team", `added ${v.name} to the team`);
      }
    });

  return (
    <AppStack gap="md">
      <SectionHead
        title="Team"
        subtitle={`${ws.members.length} members · leaders are changed in Settings`}
        actions={
          canEdit ? (
            <AppButton startIcon={<CirclePlus aria-hidden="true" />} onClick={() => setAdding(true)}>
              Add member
            </AppButton>
          ) : undefined
        }
      />
      <AppGrid columns={12}>
        {[
          { role: "Project manager", name: project.manager },
          { role: "Lead developer", name: project.leadDeveloper },
          { role: "QA lead", name: project.qaLead },
        ].map((l) => (
          <AppGridItem key={l.role} span={{ base: 12, md: 4 }}>
            <AppPanel>
              <AppStack direction="row" gap="sm" align="center">
                <AppAvatar name={l.name || "Not assigned"} initials={l.name ? undefined : "—"} decorative />
                <div className="flex flex-col leading-tight">
                  <AppText variant="strong">{l.name || "Not assigned"}</AppText>
                  <AppText variant="muted">{l.role}</AppText>
                </div>
              </AppStack>
            </AppPanel>
          </AppGridItem>
        ))}
      </AppGrid>
      <DataTable<Member>
        id="pm-team"
        label="Team members"
        itemName="members"
        columns={columns}
        paged={paged}
        getRowId={(m) => m.name}
        getRowLabel={(m) => m.name}
        density="comfortable"
        actions={
          canEdit
            ? (m) => [{ id: "edit", label: `Edit ${m.name}`, kind: "edit", onSelect: () => setEditing(m) }, ...(m.leader ? [] : [{ id: "remove", label: `Remove ${m.name}`, kind: "delete" as const, onSelect: () => setRemoving(m) }])]
            : undefined
        }
        emptyState={{ title: "No members yet" }}
      />
      <MemberDialog open={adding || editing !== null} onOpenChange={(o) => !o && (setAdding(false), setEditing(null))} member={editing} available={available} today={today} onSave={save} />
      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(o) => !o && setRemoving(null)}
        title={`Remove ${removing?.name ?? "this member"}?`}
        message="They are taken off the project. Their tasks stay assigned until you change them."
        tone="danger"
        confirmLabel="Remove"
        onConfirm={() => {
          if (!removing) return;
          act((w) => {
            w.members = w.members.filter((m) => m.name !== removing.name);
            logActivity(w, "team", `removed ${removing.name} from the team`);
          });
          appToast.success("Member removed");
        }}
      />
    </AppStack>
  );
}
