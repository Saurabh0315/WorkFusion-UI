import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AppPageContainer, AppPageHeader, AppPagination } from "@techraq/ui-react";
import {
  ApiError,
  appToast,
  createRole,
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
import { useEffect, useRef, useState, type FormEvent } from "react";
import "./RolesPage.css";

const permissionActions = ["View", "Add", "Edit", "Delete", "Export"] as const;
const dataScopes = ["None", "Own", "All"] as const;
const frontendModules = [
  "All Projects",
  "Resources",
  "Candidates",
  "Job Postings",
  "Interviews",
  "Employees",
  "Assets",
  "Repair History",
  "Users",
  "Access Management",
] as const;
const apiModuleAliases: Record<string, (typeof frontendModules)[number]> = {
  "all project": "All Projects",
  "all projects": "All Projects",
  resource: "Resources",
  resources: "Resources",
  candidate: "Candidates",
  candidates: "Candidates",
  "job posting": "Job Postings",
  "job postings": "Job Postings",
  interview: "Interviews",
  interviews: "Interviews",
  employee: "Employees",
  employees: "Employees",
  asset: "Assets",
  assets: "Assets",
  "repair history": "Repair History",
  user: "Users",
  users: "Users",
  "access management": "Access Management",
};
const apiModuleNames: Record<(typeof frontendModules)[number], string> = {
  "All Projects": "All Project",
  Resources: "Resource",
  Candidates: "Candidate",
  "Job Postings": "Job Posting",
  Interviews: "Interview",
  Employees: "Employee",
  Assets: "Asset",
  "Repair History": "Repair History",
  Users: "User",
  "Access Management": "Access Management",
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

function getFrontendModule(apiModule: string): string {
  return apiModuleAliases[apiModule.trim().toLowerCase()] ?? apiModule;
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
  const roleDialogRef = useRef<HTMLDialogElement>(null);

  const roles = useQuery({
    queryKey: ["pm-roles"],
    queryFn: ({ signal }) => getAllRoles(signal),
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

  useEffect(() => {
    const dialog = roleDialogRef.current;
    if (roleDialogOpen && canManageRoles && dialog && !dialog.open) dialog.showModal();
    else if ((!roleDialogOpen || !canManageRoles) && dialog?.open) dialog.close();
  }, [roleDialogOpen, canManageRoles]);

  const rolesList = roles.data ?? [];
  const rolePermissions = selectedRole.data?.permissions ?? [];
  const roleLoadError = roles.error ?? allPermissions.error;
  const moduleNames: readonly string[] = frontendModules;
  const moduleCount = frontendModules.length;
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
    const module = getFrontendModule(permission.module).toLowerCase();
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
          (permission) => getFrontendModule(permission.module).toLowerCase() === module.toLowerCase(),
        );
        const modulePermission = modulePermissions[0];
        return {
          id: null,
          roleId: selectedRoleId,
          module: modulePermission?.module ?? apiModuleNames[module as (typeof frontendModules)[number]] ?? module,
          permission: action,
          permissionLevel: 1,
          access: modulePermission?.access ?? 0,
          dataScope: scopeDraft[module.toLowerCase()] ??
            (modulePermission ? normalizeScope(modulePermission.dataScope) : "None"),
        };
      });
  const changedEmptyModuleScopes: PermissionUpdate[] = selectedRoleId === null
    ? []
    : frontendModules.flatMap((module) => {
        const dataScope = scopeDraft[module.toLowerCase()];
        const hasPermissions = rolePermissions.some(
          (permission) => getFrontendModule(permission.module).toLowerCase() === module.toLowerCase(),
        );
        if (!dataScope || dataScope === "None" || hasPermissions) return [];

        return permissionActions
          .filter((action) => !unassignedPermissionDraft[`${module.toLowerCase()}::${action.toLowerCase()}`])
          .map((action) => ({
            id: null,
            roleId: selectedRoleId,
            module: apiModuleNames[module],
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
      getFrontendModule(permission.module).toLowerCase() === module.toLowerCase() &&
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

  function scopeForModule(module: string): string {
    const draftScope = scopeDraft[module.toLowerCase()];
    if (draftScope) return draftScope;

    const scopes = new Set(
      rolePermissions
        .filter((permission) => getFrontendModule(permission.module).toLowerCase() === module.toLowerCase())
        .map((permission) => normalizeScope(permission.dataScope)),
    );
    return scopes.size === 0 ? "None" : scopes.size === 1 ? Array.from(scopes)[0] : "Mixed";
  }

  function changeScope(module: string, scope: string) {
    if (!canManageRoles) return;
    setScopeDraft((current) => {
      return { ...current, [module.toLowerCase()]: scope };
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

  function submitRole(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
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

  return (
    <RequirePermission permission="infra.roles.read">
      <AppPageContainer width="wide">
        <AppPageHeader title="Roles & Permissions" subtitle="Manage roles and their permission assignments." />
        <div className="wf-rbac">
          <div className="wf-rbac-stats">
            <div>
              <span>Total roles</span>
              <strong>{roles.data?.length ?? 0}</strong>
            </div>
            <div>
              <span>Permission assignments</span>
              <strong>{allPermissions.data?.length ?? 0}</strong>
            </div>
            <div>
              <span>Data modules</span>
              <strong>{moduleCount}</strong>
            </div>
          </div>

          <dialog
            ref={roleDialogRef}
            className="wf-role-dialog"
            aria-labelledby="wf-role-title"
            onCancel={() => setRoleDialogOpen(false)}
          >
            <div className="wf-dialog-heading">
              <h3 id="wf-role-title">{roleForm.roleId === null ? "Create role" : "Edit role"}</h3>
              <button type="button" aria-label="Close" onClick={() => setRoleDialogOpen(false)}>×</button>
            </div>
            <form className="wf-rbac-form" onSubmit={submitRole}>
              <label>
                Role name
                <input required value={roleForm.name} onChange={(event) => setRoleForm({ ...roleForm, name: event.target.value })} />
              </label>
              <label>
                Description
                <input value={roleForm.description} onChange={(event) => setRoleForm({ ...roleForm, description: event.target.value })} />
              </label>
              {saveRole.error ? <span role="alert">{getErrorMessage(saveRole.error, "Couldn't save the role.")}</span> : null}
              <div className="wf-dialog-actions">
                <button type="button" onClick={() => setRoleDialogOpen(false)}>Cancel</button>
                <button className="primary" type="submit" disabled={saveRole.isPending}>
                  {saveRole.isPending ? "Saving…" : roleForm.roleId === null ? "Create role" : "Save role"}
                </button>
              </div>
            </form>
          </dialog>

          {roleLoadError ? (
            <div className="wf-role-confirm" role="alert">
              <span>{getErrorMessage(roleLoadError, "Couldn't load roles and permissions.")}</span>
              <button type="button" onClick={() => { void roles.refetch(); void allPermissions.refetch(); }}>Retry</button>
            </div>
          ) : null}

          <div className="wf-rbac-layout">
            <aside className="wf-rbac-panel">
              <div className="wf-rbac-rolehead">
                <h3>Roles</h3>
                {canManageRoles ? <button type="button" className="primary" onClick={() => openRoleDialog()}>+ Create</button> : null}
              </div>
              <p>Select a role to configure access.</p>
              {roles.isPending ? <p>Loading roles…</p> : null}
              {rolesList.map((role) => (
                <div className="wf-role-row" key={role.roleId}>
                  <button
                    type="button"
                    aria-pressed={selectedRoleId === role.roleId}
                    className={selectedRoleId === role.roleId ? "selected" : ""}
                    disabled={savePermissions.isPending}
                    onClick={() => { setSelectedRoleId(role.roleId); setMessage(""); }}
                  >
                    <div>{role.name}</div>
                    {/* {role.isSystem ? <span>System</span> : null} */}
                  </button>
                  {canManageRoles ? (
                    <button
                      type="button"
                      className="wf-role-pencil"
                      title={`Edit ${role.name}`}
                      aria-label={`Edit ${role.name}`}
                      onClick={() => openRoleDialog(role)}
                    >
                      <span aria-hidden="true">✎</span>
                    </button>
                  ) : null}
                </div>
              ))}
              {!roles.isPending && !roles.error && rolesList.length === 0 ? <p>No roles found.</p> : null}
            </aside>

            <section className="wf-rbac-panel wf-rbac-main">
              <div className="wf-rbac-top">
                <div>
                  <h3>{selectedRole.data ? `${selectedRole.data.role.name} permissions` : "Role permissions"}</h3>
                  {selectedRole.data?.role.description ? <p>{selectedRole.data.role.description}</p> : null}
                </div>
              </div>
              <div className="wf-rbac-toolbar">
                <input
                  aria-label="Search data modules"
                  placeholder="Search data modules..."
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPermissionPage(1);
                  }}
                />
                <span>
                  {changedPermissions.length
                    ? `${changedPermissions.length} unsaved change(s)`
                    : "No unsaved changes"}
                </span>
              </div>
              {selectedRoleId === null ? <p>Select a role to view its permissions.</p> : null}
              {selectedRole.isPending ? <p>Loading permissions…</p> : null}
              {selectedRole.error ? (
                <div className="wf-role-confirm" role="alert">
                  <span>{getErrorMessage(selectedRole.error, "Couldn't load this role.")}</span>
                  <button type="button" onClick={() => void selectedRole.refetch()}>Retry</button>
                </div>
              ) : null}
              {selectedRole.data ? (
                <>
                  <div className="wf-rbac-scroll">
                    <table>
                      <thead>
                        <tr>
                          <th scope="col">Data / Module</th>
                          {permissionActions.map((action) => <th scope="col" key={action}>{action}</th>)}
                          <th scope="col">Data scope</th>
                        </tr>
                      </thead>
                      <tbody>
                        {visibleModules.map((module) => {
                            const currentScope = scopeForModule(module);
                            return (
                              <tr key={module}>
                                <th scope="row">{module}</th>
                                {permissionActions.map((action) => {
                                  const matching = matchingPermissions(module, action);
                                  const draftKey = `${module.toLowerCase()}::${action.toLowerCase()}`;
                                  const checked = matching.length > 0
                                    ? matching.some(
                                        (permission) => Number(permissionLevelDraft[permission.id] ?? permission.permissionLevel) === 1,
                                      )
                                    : Boolean(unassignedPermissionDraft[draftKey]);
                                  return (
                                    <td key={action}>
                                      <input
                                        type="checkbox"
                                        aria-label={`${selectedRole.data.role.name} ${module} ${action}`}
                                        checked={checked}
                                        disabled={!canManageRoles || savePermissions.isPending}
                                        onChange={(event) => changePermissionLevel(module, action, event.currentTarget.checked ? 1 : 0)}
                                      />
                                    </td>
                                  );
                                })}
                                <td>
                                  <select
                                    aria-label={`${module} data scope`}
                                    value={currentScope}
                                    disabled={!canManageRoles || savePermissions.isPending}
                                    onChange={(event) => changeScope(module, event.target.value)}
                                  >
                                    {currentScope === "Mixed" ? <option value="Mixed" disabled>Mixed</option> : null}
                                    {dataScopes.map((scope) => <option key={scope} value={scope}>{scope}</option>)}
                                  </select>
                                </td>
                              </tr>
                            );
                          })}
                        {filteredModules.length === 0 ? (
                          <tr><td colSpan={7}>No modules match your search.</td></tr>
                        ) : null}
                      </tbody>
                    </table>
                  </div>
                  {filteredModules.length > 0 ? (
                    <div className="wf-permission-pagination">
                      <span>
                        Showing {permissionFrom}–{permissionTo} of {filteredModules.length.toLocaleString()} modules
                      </span>
                      <AppPagination
                        id="infra-role-permissions-pager"
                        label="Permission modules pages"
                        page={currentPermissionPage}
                        pageCount={permissionPageCount}
                        onPageChange={setPermissionPage}
                        pageSize={permissionPageSize}
                        pageSizeOptions={[10, 25, 50]}
                        onPageSizeChange={(size) => {
                          setPermissionPageSize(size);
                          setPermissionPage(1);
                        }}
                        pageSizeLabel="Rows per page"
                        siblingCount={1}
                        boundaryCount={1}
                      />
                    </div>
                  ) : null}
                  <div className="wf-rbac-footer">
                    <span role="status">{message}</span>
                    <button
                      type="button"
                      disabled={!canManageRoles || changedPermissions.length === 0 || savePermissions.isPending}
                      onClick={revertPermissionChanges}
                    >
                      Revert
                    </button>
                    <button
                      type="button"
                      className="primary"
                      disabled={!canManageRoles || changedPermissions.length === 0 || savePermissions.isPending}
                      onClick={submitPermissionChanges}
                    >
                      {savePermissions.isPending ? "Saving…" : `Save changes${changedPermissions.length ? ` (${changedPermissions.length})` : ""}`}
                    </button>
                  </div>
                </>
              ) : null}
              {message && !selectedRole.data ? <p role="status">{message}</p> : null}
            </section>
          </div>
        </div>
      </AppPageContainer>
    </RequirePermission>
  );
}
