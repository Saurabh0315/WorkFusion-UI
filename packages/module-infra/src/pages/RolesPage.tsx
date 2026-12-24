import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AppBadge, AppButton, AppCheckbox, AppDialog, AppPageContainer, AppPageHeader, AppPagination, AppPanel, AppProgressBar, AppSearchInput, AppSegmentedChoice, AppStack, AppStatStrip, AppSwitch, AppText, AppTextBox } from "@techraq/ui-react";
import { ChevronDown, ChevronUp, LayoutGrid, Pencil, Plus, ShieldCheck } from "lucide-react";
import {
  ApiError,
  appToast,
  createRole,
  getAllModules,
  getAllRolePermissions,
  getAllRoles,
  getRoleDetails,
  RequirePermission,
  updateRole,
  updateRolePermission,
  upsertRolePermission,
  useHasPermission,
  type RoleDto,
  type RolePermissionDto,
} from "@techraq-platform/platform";
import { useEffect, useState, type FormEvent } from "react";

const permissionActions = ["View", "Add", "Edit", "Delete", "Export"] as const;
const dataScopes = ["None", "Own", "All"] as const;
const moduleAliases: Record<string, string> = {
  "all projects": "all project",
  resources: "resource",
  candidates: "candidate",
  "job postings": "job posting",
  interviews: "interview",
  employees: "employee",
  assets: "asset",
  users: "user",
};

interface RoleForm {
  roleId: number | null;
  name: string;
  description: string;
}

interface PermissionUpdate {
  id: number | null;
  roleId: number;
  module: string;
  permission: string;
  permissionLevel: number;
  access: number;
  dataScope: string | null;
}

interface PermissionUpdateBatch {
  roleId: number;
  updates: PermissionUpdate[];
}

interface UnassignedPermissionDraft {
  module: string;
  action: string;
}

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError && error.detail) return error.detail;
  return error instanceof Error ? error.message : fallback;
}

function normalizeScope(scope: string | null): string {
  return dataScopes.find((option) => option.toLowerCase() === scope?.toLowerCase()) ?? "None";
}

function normalizeModuleName(module: string): string {
  const normalized = module.trim().toLowerCase().replace(/\s+/g, " ");
  return moduleAliases[normalized] ?? normalized;
}

export function RolesPage() {
  const canRead = useHasPermission("infra.roles.read");
  const canManageRoles = useHasPermission("infra.roles.manage");
  const queryClient = useQueryClient();
  const [selectedRoleId, setSelectedRoleId] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [permissionPage, setPermissionPage] = useState(1);
  const [permissionPageSize, setPermissionPageSize] = useState(10);
  const [message, setMessage] = useState("");
  const [roleDialogOpen, setRoleDialogOpen] = useState(false);
  const [roleForm, setRoleForm] = useState<RoleForm>({ roleId: null, name: "", description: "" });
  const [permissionLevelDraft, setPermissionLevelDraft] = useState<Record<number, number>>({});
  const [scopeDraft, setScopeDraft] = useState<Record<string, string>>({});
  const [unassignedPermissionDraft, setUnassignedPermissionDraft] = useState<Record<string, UnassignedPermissionDraft>>({});
  const [openModules, setOpenModules] = useState<string[]>([]);

  const roles = useQuery({
    queryKey: ["pm-roles"],
    queryFn: ({ signal }) => getAllRoles(signal),
    enabled: canRead,
  });
  const modules = useQuery({
    queryKey: ["pm-role-modules"],
    queryFn: ({ signal }) => getAllModules(signal),
    enabled: canRead,
  });
  const allPermissions = useQuery({
    queryKey: ["pm-role-permissions"],
    queryFn: ({ signal }) => getAllRolePermissions(signal),
    enabled: canRead,
  });
  const selectedRole = useQuery({
    queryKey: ["pm-role", selectedRoleId],
    queryFn: ({ signal }) => {
      if (selectedRoleId === null) throw new Error("Select a role to load its details.");
      return getRoleDetails(selectedRoleId, signal);
    },
    enabled: canRead && selectedRoleId !== null,
  });

  const saveRole = useMutation({
    mutationFn: async (form: RoleForm) => {
      const request = { name: form.name.trim(), description: form.description.trim() };
      return form.roleId === null
        ? createRole(request)
        : updateRole(form.roleId, request);
    },
    onSuccess: (savedRole, form) => {
      void queryClient.invalidateQueries({ queryKey: ["pm-roles"] });
      void queryClient.invalidateQueries({ queryKey: ["pm-role", savedRole.roleId] });
      setSelectedRoleId(savedRole.roleId);
      setRoleDialogOpen(false);
      if (form.roleId === null) {
        setMessage("");
        appToast.success("Role created.");
      } else {
        setMessage("Role updated.");
      }
    },
    onError: (error) => setMessage(getErrorMessage(error, "Couldn't save the role.")),
  });

  const savePermissions = useMutation({
    mutationFn: async ({ updates }: PermissionUpdateBatch) => {
      const results = await Promise.allSettled(updates.map(async (permission) => {
        const request = {
          roleId: permission.roleId,
          module: permission.module,
          permission: permission.permission,
          permissionLevel: permission.permissionLevel,
          access: permission.access,
          dataScope: permission.dataScope,
        };
        if (permission.id === null) await upsertRolePermission(request);
        else await updateRolePermission(permission.id, request);
      }));
      const failures = results.filter((result) => result.status === "rejected");
      if (failures.length > 0) {
        const firstFailure = failures[0];
        const reason = firstFailure.status === "rejected"
          ? getErrorMessage(firstFailure.reason, "The request failed.")
          : "The request failed.";
        throw new Error(`${failures.length} of ${updates.length} permission changes failed. ${reason}`);
      }
    },
    onSuccess: async (_result, { roleId }) => {
      setPermissionLevelDraft({});
      setScopeDraft({});
      setUnassignedPermissionDraft({});
      setMessage("");
      appToast.success("Permission changes saved.");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["pm-role-permissions"] }),
        queryClient.invalidateQueries({ queryKey: ["pm-role", roleId] }),
      ]);
    },
    onError: async (error, { roleId }) => {
      setUnassignedPermissionDraft({});
      setMessage(getErrorMessage(error, "Some permission changes may not have been saved. Reload the role and check the values."));
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["pm-role-permissions"] }),
        queryClient.invalidateQueries({ queryKey: ["pm-role", roleId] }),
      ]);
    },
  });

  useEffect(() => {
    if (selectedRoleId !== null || !roles.data || !allPermissions.data) return;
    const roleWithPermissions = roles.data.find((role) =>
      allPermissions.data.some((permission) => permission.roleId === role.roleId),
    );
    const initialRole = roleWithPermissions ?? roles.data[0];
    if (initialRole) setSelectedRoleId(initialRole.roleId);
  }, [roles.data, allPermissions.data, selectedRoleId]);

  useEffect(() => {
    setPermissionLevelDraft({});
    setScopeDraft({});
    setUnassignedPermissionDraft({});
  }, [selectedRoleId]);

  const rolesList = roles.data ?? [];
  const rolePermissions = selectedRole.data?.permissions ?? [];
  const roleLoadError = roles.error ?? modules.error ?? allPermissions.error;
  const moduleNames = Array.from(new Set(
    (modules.data ?? [])
      .filter((item) => item.page?.trim())
      .sort((left, right) => left.id - right.id)
      .map((item) => item.page.trim()),
  ));
  const moduleCount = moduleNames.length;
  const filteredModules = moduleNames.filter((module) =>
    module.toLowerCase().includes(search.toLowerCase()),
  );
  const permissionPageCount = Math.max(1, Math.ceil(filteredModules.length / permissionPageSize));
  const currentPermissionPage = Math.min(permissionPage, permissionPageCount);
  const permissionFrom = filteredModules.length === 0
    ? 0
    : (currentPermissionPage - 1) * permissionPageSize + 1;
  const permissionTo = Math.min(currentPermissionPage * permissionPageSize, filteredModules.length);
  const visibleModules = filteredModules.slice(permissionFrom - 1, permissionTo);
  const changedAssignedPermissions: PermissionUpdate[] = rolePermissions.flatMap((permission) => {
    const permissionLevel = permissionLevelDraft[permission.id] ?? permission.permissionLevel;
    const module = normalizeModuleName(permission.module);
    const dataScope = scopeDraft[module] ?? permission.dataScope;
    return permissionLevel !== permission.permissionLevel || dataScope !== permission.dataScope
      ? [{
          id: permission.id,
          roleId: permission.roleId,
          module: permission.module,
          permission: permission.permission,
          permissionLevel,
          access: permission.access,
          dataScope,
        }]
      : [];
  });
  const changedUnassignedPermissions: PermissionUpdate[] = selectedRoleId === null
    ? []
    : Object.values(unassignedPermissionDraft).map(({ module, action }) => {
        const modulePermissions = rolePermissions.filter(
          (permission) => normalizeModuleName(permission.module) === normalizeModuleName(module),
        );
        const modulePermission = modulePermissions[0];
        return {
          id: null,
          roleId: selectedRoleId,
          module: modulePermission?.module ?? module,
          permission: action,
          permissionLevel: 1,
          access: modulePermission?.access ?? 0,
          dataScope: scopeDraft[normalizeModuleName(module)] ??
            (modulePermission ? normalizeScope(modulePermission.dataScope) : "None"),
        };
      });
  const changedEmptyModuleScopes: PermissionUpdate[] = selectedRoleId === null
    ? []
    : moduleNames.flatMap((module) => {
        const dataScope = scopeDraft[normalizeModuleName(module)];
        const hasPermissions = rolePermissions.some(
          (permission) => normalizeModuleName(permission.module) === normalizeModuleName(module),
        );
        if (!dataScope || dataScope === "None" || hasPermissions) return [];

        return permissionActions
          .filter((action) => !unassignedPermissionDraft[`${module.toLowerCase()}::${action.toLowerCase()}`])
          .map((action) => ({
            id: null,
            roleId: selectedRoleId,
            module,
            permission: action,
            permissionLevel: 0,
            access: 0,
            dataScope,
          }));
      });
  const changedPermissions = [
    ...changedAssignedPermissions,
    ...changedUnassignedPermissions,
    ...changedEmptyModuleScopes,
  ];
  function matchingPermissions(module: string, action: string): RolePermissionDto[] {
    return rolePermissions.filter((permission) =>
      normalizeModuleName(permission.module) === normalizeModuleName(module) &&
      permission.permission.toLowerCase() === action.toLowerCase(),
    );
  }

  function changePermissionLevel(module: string, action: string, permissionLevel: number) {
    const matching = matchingPermissions(module, action);
    if (!canManageRoles) return;
    if (matching.length === 0) {
      const key = `${module.toLowerCase()}::${action.toLowerCase()}`;
      setUnassignedPermissionDraft((current) => {
        const next = { ...current };
        if (permissionLevel === 1) next[key] = { module, action };
        else delete next[key];
        return next;
      });
      setMessage("");
      return;
    }
    setPermissionLevelDraft((current) => {
      const next = { ...current };
      for (const permission of matching) next[permission.id] = permissionLevel;
      return next;
    });
    setMessage("");
  }

  /** The page switch turns every action of the module on or off together; Save changes then writes them. */
  function setModuleAccess(module: string, on: boolean) {
    for (const action of permissionActions) changePermissionLevel(module, action, on ? 1 : 0);
  }

  function scopeForModule(module: string): string {
    const draftScope = scopeDraft[normalizeModuleName(module)];
    if (draftScope) return draftScope;

    const scopes = new Set(
      rolePermissions
        .filter((permission) => normalizeModuleName(permission.module) === normalizeModuleName(module))
        .map((permission) => normalizeScope(permission.dataScope)),
    );
    return scopes.size === 0 ? "None" : scopes.size === 1 ? Array.from(scopes)[0] : "Mixed";
  }

  function changeScope(module: string, scope: string) {
    if (!canManageRoles) return;
    setScopeDraft((current) => {
      return { ...current, [normalizeModuleName(module)]: scope };
    });
    setMessage("");
  }

  function openRoleDialog(role?: RoleDto) {
    setRoleForm({
      roleId: role?.roleId ?? null,
      name: role?.name ?? "",
      description: role?.description ?? "",
    });
    setMessage("");
    setRoleDialogOpen(true);
  }

  function submitRole(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    if (!canManageRoles) return;
    if (!roleForm.name.trim()) {
      setMessage("Enter a role name.");
      return;
    }
    saveRole.mutate(roleForm);
  }

  function submitPermissionChanges() {
    if (!canManageRoles || selectedRoleId === null || changedPermissions.length === 0) return;
    savePermissions.mutate({ roleId: selectedRoleId, updates: changedPermissions });
  }

  function revertPermissionChanges() {
    setPermissionLevelDraft({});
    setScopeDraft({});
    setUnassignedPermissionDraft({});
    setMessage("Unsaved permission changes reverted.");
  }

  function isChecked(module: string, action: string): boolean {
    const matching = matchingPermissions(module, action);
    return matching.length > 0
      ? matching.some((permission) => Number(permissionLevelDraft[permission.id] ?? permission.permissionLevel) === 1)
      : Boolean(unassignedPermissionDraft[`${module.toLowerCase()}::${action.toLowerCase()}`]);
  }

  const grantedPages = moduleNames.filter((module) => isChecked(module, "View")).length;
  const grantedActions = moduleNames.reduce((sum, module) => sum + permissionActions.filter((action) => isChecked(module, action)).length, 0);
  const totalActions = moduleNames.length * permissionActions.length;
  const initials = (name: string) => name.split(/[\s/]+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("");
  const toggleOpen = (module: string) => setOpenModules((cur) => (cur.includes(module) ? cur.filter((m) => m !== module) : [...cur, module]));

  return (
    <RequirePermission permission="infra.roles.read">
      <AppPageContainer width="wide">
        <AppPageHeader title="Roles & Permissions" subtitle="Choose a role, then set what it can open, do and see in each module." />
        <AppStack gap="lg">
          <AppStatStrip
            label="Roles and permissions figures"
            items={[
              { id: "roles", label: "Total roles", value: String(roles.data?.length ?? 0), note: "Including ones with no users yet" },
              { id: "assignments", label: "Permission assignments", value: String(allPermissions.data?.length ?? 0), note: "Pages and actions granted across roles" },
              { id: "modules", label: "Data modules", value: String(moduleCount), note: "Each with its own data scope" },
            ]}
          />

          <AppDialog
            open={roleDialogOpen && canManageRoles}
            onOpenChange={setRoleDialogOpen}
            title={roleForm.roleId === null ? "Create role" : "Edit role"}
            footer={
              <AppStack direction="row" gap="sm" justify="end">
                <AppButton variant="outline" onClick={() => setRoleDialogOpen(false)}>Cancel</AppButton>
                <AppButton loading={saveRole.isPending} onClick={() => submitRole()}>
                  {roleForm.roleId === null ? "Create role" : "Save role"}
                </AppButton>
              </AppStack>
            }
          >
            <form noValidate onSubmit={submitRole}>
              <AppStack gap="md">
                <AppTextBox inputType="text" label="Role name" required value={roleForm.name} onValueChange={(v) => setRoleForm({ ...roleForm, name: v ?? "" })} />
                <AppTextBox inputType="text" label="Description" value={roleForm.description} onValueChange={(v) => setRoleForm({ ...roleForm, description: v ?? "" })} />
                {saveRole.error ? <div role="alert" className="text-sm text-(--tr-bad-text)">{getErrorMessage(saveRole.error, "Couldn't save the role.")}</div> : null}
                {message ? <div role="status" className="text-sm text-muted-foreground">{message}</div> : null}
              </AppStack>
            </form>
          </AppDialog>

          {roleLoadError ? (
            <div role="alert" className="flex items-center justify-between gap-3 rounded-xl border border-border bg-(--tr-surface) p-4">
              <span className="text-sm">{getErrorMessage(roleLoadError, "Couldn't load roles, modules, and permissions.")}</span>
              <AppButton variant="outline" onClick={() => { void roles.refetch(); void modules.refetch(); void allPermissions.refetch(); }}>Retry</AppButton>
            </div>
          ) : null}

          <div className="grid gap-6 lg:grid-cols-[16rem_minmax(0,1fr)]">
            <div className="lg:sticky lg:top-4 lg:self-start">
              <AppPanel title="Roles" headerActions={canManageRoles ? <AppButton variant="outline" size="sm" startIcon={<Plus aria-hidden="true" />} onClick={() => openRoleDialog()}>New</AppButton> : undefined}>
                <div className="flex flex-col gap-1">
                  {roles.isPending ? <AppText variant="muted">Loading roles…</AppText> : null}
                  {rolesList.map((role) => {
                    const active = selectedRoleId === role.roleId;
                    return (
                      <div key={role.roleId} className="flex items-center gap-1">
                        <button
                          type="button"
                          aria-pressed={active}
                          disabled={savePermissions.isPending}
                          onClick={() => { setSelectedRoleId(role.roleId); setMessage(""); }}
                          className={`flex min-w-0 flex-1 items-center gap-3 rounded-lg border-l-4 px-2.5 py-2 text-left text-sm transition-colors ${active ? "border-primary bg-(--tr-surface-muted) font-semibold" : "border-transparent hover:bg-(--tr-surface-muted)"}`}
                        >
                          <span className={`grid size-8 shrink-0 place-items-center rounded-full text-xs font-semibold ${active ? "bg-primary text-primary-foreground" : "bg-(--tr-surface-muted) text-muted-foreground"}`}>{initials(role.name)}</span>
                          <span className="truncate">{role.name}</span>
                        </button>
                        {canManageRoles ? (
                          <AppButton iconOnly size="sm" variant="ghost" ariaLabel={`Edit ${role.name}`} onClick={() => openRoleDialog(role)}>
                            <Pencil aria-hidden="true" />
                          </AppButton>
                        ) : null}
                      </div>
                    );
                  })}
                  {!roles.isPending && !roles.error && rolesList.length === 0 ? <AppText variant="muted">No roles found.</AppText> : null}
                </div>
              </AppPanel>
            </div>

            <div className="min-w-0">
              <AppStack gap="md">
                {selectedRoleId === null ? <AppText variant="muted">Select a role to view its permissions.</AppText> : null}
                {modules.isPending || selectedRole.isPending ? <AppText variant="muted">Loading permissions…</AppText> : null}
                {selectedRole.error ? (
                  <div role="alert" className="flex items-center justify-between gap-3 rounded-xl border border-border bg-(--tr-surface) p-4">
                    <span className="text-sm">{getErrorMessage(selectedRole.error, "Couldn't load this role.")}</span>
                    <AppButton variant="outline" onClick={() => void selectedRole.refetch()}>Retry</AppButton>
                  </div>
                ) : null}

                {selectedRole.data ? (
                  <>
                    <div className="rounded-2xl border border-border bg-linear-to-br from-primary/15 via-(--tr-surface-muted) to-transparent p-6 shadow-sm">
                      <div className="flex flex-wrap items-center gap-4">
                        <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-primary text-xl font-semibold text-primary-foreground shadow-sm">{initials(selectedRole.data.role.name)}</span>
                        <div className="min-w-0 flex-1">
                          <div className="text-xl font-semibold">{selectedRole.data.role.name}</div>
                          <div className="text-sm text-muted-foreground">{selectedRole.data.role.description || "Set what this role can open, do and see."}</div>
                        </div>
                        <div className="flex items-center gap-6">
                          <div className="text-center"><div className="text-xl font-semibold">{grantedPages}<span className="text-sm font-normal text-muted-foreground"> / {moduleCount}</span></div><div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Pages</div></div>
                          <div className="text-center"><div className="text-xl font-semibold">{grantedActions}<span className="text-sm font-normal text-muted-foreground"> / {totalActions}</span></div><div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Actions</div></div>
                          <AppBadge tone={changedPermissions.length ? "warn" : "ok"} dot>{changedPermissions.length ? `${changedPermissions.length} unsaved` : "All changes saved"}</AppBadge>
                        </div>
                      </div>
                      <div className="mt-4">
                        <AppProgressBar label="Actions granted" hideLabel value={grantedActions} max={Math.max(1, totalActions)} />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <AppSearchInput
                        label="Search data modules"
                        hideLabel
                        placeholder="Search data modules..."
                        defaultValue={search}
                        onSearch={(term) => { setSearch(term); setPermissionPage(1); }}
                        width="md"
                      />
                      <AppSwitch
                        label="All modules on or off"
                        checked={moduleNames.length > 0 && grantedPages === moduleNames.length}
                        disabled={!canManageRoles || savePermissions.isPending || moduleNames.length === 0}
                        onCheckedChange={(next) => moduleNames.forEach((module) => setModuleAccess(module, next))}
                      />
                    </div>

                    {visibleModules.map((module) => {
                      const currentScope = scopeForModule(module);
                      const on = isChecked(module, "View");
                      const open = openModules.includes(module);
                      const count = permissionActions.filter((action) => isChecked(module, action)).length;
                      const locked = !canManageRoles || savePermissions.isPending;
                      return (
                        <div key={module} className={`rounded-2xl border border-border bg-(--tr-surface) transition-all ${on ? "shadow-md ring-1 ring-primary/30" : "opacity-90 hover:opacity-100"}`}>
                          <div className="flex flex-wrap items-center gap-4 p-4">
                            <span className={`grid size-11 shrink-0 place-items-center rounded-xl shadow-sm ${on ? "bg-primary text-primary-foreground" : "bg-(--tr-surface-muted) text-muted-foreground"}`}><LayoutGrid aria-hidden="true" className="size-5" /></span>
                            <div className="min-w-0 flex-1">
                              <div className="font-semibold">{module}</div>
                              <div className="text-sm text-muted-foreground">{count} of {permissionActions.length} actions allowed</div>
                            </div>
                            <AppBadge tone={on ? "ok" : "mute"}>{on ? "Can view" : "No access"}</AppBadge>
                            <AppBadge tone="info">{currentScope === "Mixed" ? "Mixed scope" : `Scope: ${currentScope}`}</AppBadge>
                            <AppSwitch label={`${selectedRole.data.role.name} ${module} view`} hideLabel checked={on} disabled={locked} onCheckedChange={(next) => setModuleAccess(module, next)} />
                            <AppButton iconOnly size="sm" variant="ghost" ariaLabel={`${open ? "Collapse" : "Expand"} ${module}`} onClick={() => toggleOpen(module)}>
                              {open ? <ChevronUp aria-hidden="true" /> : <ChevronDown aria-hidden="true" />}
                            </AppButton>
                          </div>
                          {open ? (
                            <div className="flex flex-col gap-4 border-t border-border p-4">
                              <div className="flex flex-wrap items-center gap-3 rounded-xl bg-(--tr-surface-muted) px-4 py-3">
                                <span className="text-sm font-semibold">Data scope</span>
                                <AppSegmentedChoice
                                  label={`${module} data scope`}
                                  hideLabel
                                  size="sm"
                                  options={dataScopes.map((scope) => ({ value: scope, label: scope }))}
                                  value={currentScope === "Mixed" ? null : currentScope}
                                  disabled={locked}
                                  onValueChange={(value) => changeScope(module, value)}
                                />
                                {currentScope === "Mixed" ? <span className="text-sm text-muted-foreground">Actions have different scopes. Pick one to apply it to all.</span> : null}
                              </div>
                              <div className="flex items-center gap-2 text-sm font-semibold"><ShieldCheck aria-hidden="true" className="size-4" />Allowed actions</div>
                              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                                {permissionActions.filter((action) => action !== "View").map((action) => {
                                  const checked = isChecked(module, action);
                                  return (
                                    <div key={action} className={`rounded-xl border px-3.5 py-2.5 transition-colors ${checked ? "border-primary bg-(--tr-surface-muted)" : "border-border"}`}>
                                      <AppCheckbox label={action} checked={checked} disabled={locked} onCheckedChange={(next) => changePermissionLevel(module, action, next ? 1 : 0)} />
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          ) : null}
                        </div>
                      );
                    })}
                    {filteredModules.length === 0 && modules.data ? (
                      <AppText variant="muted">{moduleNames.length === 0 ? "No data modules available." : "No modules match your search."}</AppText>
                    ) : null}

                    {filteredModules.length > 0 ? (
                      <div className="rounded-xl border border-border bg-(--tr-surface-muted) px-4 py-2.5 [--tr-button-height:2rem] [--tr-control-height:2rem] [--tr-control-padding-x:0.625rem]">
                        <AppStack direction="row" justify="between" align="center" wrap gap="md">
                          <AppText variant="muted">Showing {permissionFrom}–{permissionTo} of {filteredModules.length.toLocaleString()} modules</AppText>
                          <AppPagination
                            id="infra-role-permissions-pager"
                            label="Permission modules pages"
                            page={currentPermissionPage}
                            pageCount={permissionPageCount}
                            onPageChange={setPermissionPage}
                            pageSize={permissionPageSize}
                            pageSizeOptions={[10, 25, 50]}
                            onPageSizeChange={(size) => { setPermissionPageSize(size); setPermissionPage(1); }}
                            pageSizeLabel="Rows per page"
                            siblingCount={1}
                            boundaryCount={1}
                          />
                        </AppStack>
                      </div>
                    ) : null}
                    {message && !roleDialogOpen ? <div role="status" className="text-sm text-muted-foreground">{message}</div> : null}
                  </>
                ) : null}
                {message && !selectedRole.data && !roleDialogOpen ? <div role="status" className="text-sm text-muted-foreground">{message}</div> : null}
              </AppStack>
            </div>
          </div>
        </AppStack>

        {canManageRoles && selectedRole.data && (changedPermissions.length > 0 || savePermissions.isPending) ? (
          <div className="fixed bottom-6 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 rounded-full border border-border bg-(--tr-surface) py-2 pl-5 pr-2 shadow-lg">
            <span className="text-sm">Unsaved changes to <strong>{selectedRole.data.role.name}</strong> ({changedPermissions.length})</span>
            <AppButton variant="ghost" disabled={savePermissions.isPending} onClick={revertPermissionChanges}>Discard</AppButton>
            <AppButton loading={savePermissions.isPending} disabled={changedPermissions.length === 0} onClick={submitPermissionChanges}>Save changes</AppButton>
          </div>
        ) : null}
      </AppPageContainer>
    </RequirePermission>
  );
}
