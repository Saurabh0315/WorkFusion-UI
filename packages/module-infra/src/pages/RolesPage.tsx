import { useEffect, useRef, useState } from "react";
import { AppPageContainer, AppPageHeader } from "@techraq/ui-react";
import { RequirePermission, useMe } from "@techraq-platform/platform";
import "./RolesPage.css";

const initialRoles = [ "Admin", "HR", "CEO","Manager", "Employee", "Finance"];
type Role = string;
const initialResources = [
  "Employee",
  "Department",
  "Recruitment",
  "Payroll",
  "Assets",
  "Reports",
] as const;
type Resource = string;
const actions = ["View", "Add", "Edit", "Delete", "Export"] as const;
type Action = (typeof actions)[number];
const scopes = ["None", "Own", "Department", "Organization"] as const;
type Scope = (typeof scopes)[number];
type Grant = Record<Action, boolean> & { scope: Scope };
type Matrix = Record<Role, Record<Resource, Grant>>;
const empty = (): Grant => ({
  View: false,
  Add: false,
  Edit: false,
  Delete: false,
  Export: false,
  scope: "None",
});
function initial(): Matrix {
  const matrix = Object.fromEntries(
    initialRoles.map((role) => [
      role,
      Object.fromEntries(
        initialResources.map((resource) => [resource, empty()]),
      ),
    ]),
  ) as Matrix;
  matrix.HR.Employee = {
    ...empty(),
    View: true,
    Edit: true,
    scope: "Organization",
  };
  matrix.CEO.Employee = { ...empty(), View: true, scope: "Organization" };
  return matrix;
}
export function RolesPage() {
  const me = useMe();
  const isAdmin = me.roles.some((r) =>
    ["admin", "administrator", "adm"].includes(r.trim().toLowerCase()),
  );
  const [resources, setResources] = useState<string[]>([...initialResources]);
  const [savedResources, setSavedResources] = useState<string[]>([
    ...initialResources,
  ]);
  const [moduleName, setModuleName] = useState("");
  const [creatingModule, setCreatingModule] = useState(false);
  const [moduleError, setModuleError] = useState("");
  const [role, setRole] = useState<Role>("HR");
  const [saved, setSaved] = useState<Matrix>(initial);
  const [draft, setDraft] = useState<Matrix>(initial);
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");
  const roles = Object.keys(draft);
  const [descriptions, setDescriptions] = useState<Record<string, string>>({});
  const [savedDescriptions, setSavedDescriptions] = useState<
    Record<string, string>
  >({});
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (creating && isAdmin && dialog && !dialog.open) dialog.showModal();
    else if ((!creating || !isAdmin) && dialog?.open) dialog.close();
  }, [creating, isAdmin]);
  const protectedRole = (r: string) =>
    ["admin", "administrator", "adm"].includes(r.toLowerCase());
  function editRole(r: string) {
    if (!isAdmin) return;
    setEditing(r);
    setName(r);
    setDescription(descriptions[r] || "");
    setCreating(true);
    setDeleting(null);
    setError("");
  }
  function deleteRole(r: string) {
    if (!isAdmin || protectedRole(r)) return;
    setDraft((prev) =>
      Object.fromEntries(Object.entries(prev).filter(([key]) => key !== r)),
    );
    setDescriptions((prev) =>
      Object.fromEntries(Object.entries(prev).filter(([key]) => key !== r)),
    );
    if (role === r) setRole(roles.find((key) => key !== r) || "Admin");
    setDeleting(null);
    setCreating(false);
    setEditing(null);
    setMessage("");
  }
  function createRole() {
    if (!isAdmin) return;
    const clean = name.trim();
    if (
      !clean ||
      roles.some(
        (r) => r !== editing && r.toLowerCase() === clean.toLowerCase(),
      ) ||
      ["__proto__", "constructor", "prototype"].includes(clean.toLowerCase())
    ) {
      setError("Enter a unique, valid role name.");
      return;
    }
    if (editing) {
      if (protectedRole(editing) && clean !== editing) {
        setError("The built-in Admin name cannot be changed.");
        return;
      }
      setDraft((prev) =>
        Object.fromEntries(
          Object.entries(prev).map(([key, grants]) => [
            key === editing ? clean : key,
            grants,
          ]),
        ),
      );
      setDescriptions((prev) =>
        Object.fromEntries(
          Object.entries(prev).filter(([key]) => key !== editing),
        ),
      );
    } else {
      setDraft((prev) => ({
        ...prev,
        [clean]: Object.fromEntries(
          resources.map((r) => [r, empty()]),
        ) as Record<Resource, Grant>,
      }));
    }
    setEditing(null);
    setDescriptions((prev) => ({ ...prev, [clean]: description.trim() }));
    setRole(clean);
    setName("");
    setDescription("");
    setCreating(false);
    setError("");
    setMessage("");
  }
  function createModule() {
    if (!isAdmin) return;
    const clean = moduleName.trim();
    if (
      !clean ||
      resources.some((r) => r.toLowerCase() === clean.toLowerCase()) ||
      ["__proto__", "constructor", "prototype"].includes(clean.toLowerCase())
    ) {
      setModuleError("Enter a unique, valid module name.");
      return;
    }
    setResources((prev) => [...prev, clean]);
    setDraft((prev) =>
      Object.fromEntries(
        Object.entries(prev).map(([r, grants]) => [
          r,
          { ...grants, [clean]: empty() },
        ]),
      ),
    );
    setModuleName("");
    setCreatingModule(false);
    setModuleError("");
    setMessage("");
  }
  const changes =
    (JSON.stringify(descriptions) !== JSON.stringify(savedDescriptions)
      ? 1
      : 0) +
    Object.keys(saved).filter((r) => !roles.includes(r)).length +
    roles.reduce(
      (n, r) =>
        n +
        resources.filter(
          (d) => JSON.stringify(saved[r]?.[d]) !== JSON.stringify(draft[r][d]),
        ).length,
      0,
    );
  function update(resource: Resource, grant: Grant) {
    if (!isAdmin) return;
    setDraft((prev) => ({
      ...prev,
      [role]: { ...prev[role], [resource]: grant },
    }));
    setMessage("");
  }
  function toggle(resource: Resource, action: Action) {
    if (!isAdmin) return;
    const next = {
      ...draft[role][resource],
      [action]: !draft[role][resource][action],
    };
    const hasOtherPermission = actions.some((a) => a !== "View" && next[a]);
    if (action === "View") {
      if (hasOtherPermission) return;
    } else {
      next.View = hasOtherPermission;
    }
    if (!next.View) next.scope = "None";
    else if (next.scope === "None") next.scope = "Own";
    update(resource, next);
  }
  return (
    <RequirePermission permission="infra.roles.read">
      <AppPageContainer width="wide">
        <AppPageHeader
          title="Roles & Permissions"
          subtitle="Manage role-based actions and data access across modules."
        />
        <div className="wf-rbac">
          <div className="wf-rbac-note">
            {isAdmin ? "Administrator access" : "Read-only access"}
          </div>
          <div className="wf-rbac-stats">
            <div>
              <span>Total roles</span>
              <strong>{roles.length}</strong>
            </div>
            <div>
              <span>Permission types</span>
              <strong>{actions.length}</strong>
            </div>
            <div>
              <span>Data modules</span>
              <strong>{resources.length}</strong>
            </div>
          </div>
          <dialog
            ref={dialogRef}
            className="wf-role-dialog"
            aria-labelledby="wf-role-title"
            onCancel={() => {
              setCreating(false);
              setEditing(null);
              setDeleting(null);
            }}
          >
            <div className="wf-dialog-heading">
              <h3 id="wf-role-title">
                {editing ? `Edit ${editing}` : "Create role"}
              </h3>
              <button
                type="button"
                aria-label="Close"
                onClick={() => {
                  setCreating(false);
                  setEditing(null);
                  setDeleting(null);
                }}
              >
                ×
              </button>
            </div>
            {isAdmin && creating && (
              <form
                className="wf-rbac-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  createRole();
                }}
              >
                <label>
                  Role name
                  <input
                    readOnly={!!editing && protectedRole(editing)}
                    required
                    maxLength={60}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </label>
                <label>
                  Description
                  <input
                    maxLength={250}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </label>
                {editing && protectedRole(editing) && (
                  <p>
                    The built-in administrator name is protected. You can edit
                    its description.
                  </p>
                )}
                {error && <span role="alert">{error}</span>}
                <div className="wf-dialog-actions">
                  <button
                    type="button"
                    onClick={() => {
                      setCreating(false);
                      setEditing(null);
                      setDeleting(null);
                    }}
                  >
                    Cancel
                  </button>
                  <button className="primary" type="submit">
                    {editing ? "Save role" : "Create role"}
                  </button>
                </div>
                {editing && !protectedRole(editing) && (
                  <button
                    type="button"
                    className="wf-role-delete"
                    onClick={() => setDeleting(editing)}
                  >
                    Delete role
                  </button>
                )}
              </form>
            )}
            {isAdmin && deleting && (
              <div className="wf-role-confirm" role="alert">
                <strong>Delete {deleting}?</strong>
                <p>This removes its permission configuration.</p>
                <button type="button" onClick={() => setDeleting(null)}>
                  Cancel
                </button>
                <button
                  type="button"
                  className="wf-role-delete"
                  onClick={() => deleteRole(deleting)}
                >
                  Confirm delete
                </button>
              </div>
            )}
          </dialog>
          <div className="wf-rbac-layout">
            <aside className="wf-rbac-panel">
              <div className="wf-rbac-rolehead">
                <h3>Roles</h3>
                {isAdmin && (
                  <button
                    type="button"
                    className="primary"
                    onClick={() => {
                      setCreating((v) => !v);
                      setEditing(null);
                      setName("");
                      setDescription("");
                      setError("");
                    }}
                  >
                    {creating ? "Cancel" : "+ Create"}
                  </button>
                )}
              </div>
              <p>Select a role to configure access.</p>
              {roles.map((r) => (
                <div className="wf-role-row" key={r}>
                  <button
                    type="button"
                    aria-pressed={role === r}
                    className={role === r ? "selected" : ""}
                    onClick={() => {
                      setRole(r);
                      setMessage("");
                    }}
                  >
                    <div>
                      {r}
                      {descriptions[r] && <small>{descriptions[r]}</small>}
                    </div>
                    <span>
                      {resources.filter((d) => draft[r][d].View).length} modules
                    </span>
                  </button>
                  {isAdmin && (
                    <button
                      type="button"
                      className="wf-role-pencil"
                      title={`Edit ${r}`}
                      aria-label={`Edit ${r}`}
                      onClick={() => editRole(r)}
                    >
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L9 17l-4 1 1-4z" />
                      </svg>
                    </button>
                  )}
                </div>
              ))}
            </aside>
            <section className="wf-rbac-panel wf-rbac-main">
              <div className="wf-rbac-top">
                <div>
                  <h3>{role} permissions</h3>
                </div>
                <span className="wf-rbac-tag">
                  {resources.filter((d) => draft[role][d].View).length}{" "}
                  accessible modules
                </span>
              </div>
              <div className="wf-rbac-toolbar">
                <input
                  aria-label="Search data modules"
                  placeholder="Search data modules..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                <span>
                  {changes
                    ? `${changes} unsaved change(s)`
                    : "No unsaved changes"}
                </span>
              </div>
              <div className="wf-rbac-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Data / Module</th>
                      {actions.map((a) => (
                        <th key={a}>{a}</th>
                      ))}
                      <th>Data scope</th>
                    </tr>
                  </thead>
                  <tbody>
                    {resources
                      .filter((d) =>
                        d.toLowerCase().includes(search.toLowerCase()),
                      )
                      .map((d) => {
                        const g = draft[role][d];
                        return (
                          <tr
                            key={d}
                            className={
                              JSON.stringify(g) !==
                              JSON.stringify(saved[role]?.[d])
                                ? "changed"
                                : ""
                            }
                          >
                            <th scope="row">{d}</th>
                            {actions.map((a) => (
                              <td key={a}>
                                <input
                                  type="checkbox"
                                  aria-label={`${role} ${d} ${a}`}
                                  checked={g[a]}
                                  disabled={
                                    !isAdmin ||
                                    (a === "View" &&
                                      actions.some(
                                        (other) => other !== "View" && g[other],
                                      ))
                                  }
                                  onChange={() => toggle(d, a)}
                                />
                              </td>
                            ))}
                            <td>
                              <select
                                aria-label={`${d} data scope`}
                                value={g.scope}
                                disabled={!isAdmin}
                                onChange={(e) => {
                                  const scope = e.target.value as Scope;
                                  update(
                                    d,
                                    scope === "None"
                                      ? empty()
                                      : { ...g, View: true, scope },
                                  );
                                }}
                              >
                                {scopes.map((s) => (
                                  <option key={s}>{s}</option>
                                ))}
                              </select>
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
              <div className="wf-rbac-footer">
                <span role="status">{message}</span>
                <button
                  type="button"
                  disabled={!isAdmin || !changes}
                  onClick={() => {
                    if (!isAdmin) return;
                    setResources(savedResources);
                    setDraft(saved);
                    setDescriptions(savedDescriptions);
                    if (!Object.prototype.hasOwnProperty.call(saved, role))
                      setRole(Object.keys(saved)[0]);
                    setCreating(false);
                    setEditing(null);
                    setDeleting(null);
                    setMessage("Changes reverted.");
                  }}
                >
                  Revert
                </button>
                <button
                  type="button"
                  className="primary"
                  disabled={!isAdmin || !changes}
                  onClick={() => {
                    if (!isAdmin) return;
                    setSavedResources(resources);
                    setSaved(draft);
                    setSavedDescriptions(descriptions);
                    setMessage("Preview changes saved for this session only.");
                  }}
                >
                  Save changes{changes ? ` (${changes})` : ""}
                </button>
              </div>
            </section>
          </div>
        </div>
      </AppPageContainer>
    </RequirePermission>
  );

}
