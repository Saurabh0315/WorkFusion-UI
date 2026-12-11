import { useEffect, useRef, useState } from "react";
import { AppPageContainer, AppPageHeader } from "@techraq/ui-react";
import {
  RequirePermission,
  useHasPermission,
} from "@techraq-platform/platform";
import "./RolesPage.css";

const initialRoles = [
  "Employee (base role)",
  "CEO / Director",
  "Product Owner / Product Manager",
  "Project Manager",
  "CTO / VP Engineering",
  "DevOps / SRE",
  "Finance Manager",
  "Tech Lead / Architect",
  "QA Lead / Test Manager",
  "Accounts Executive",
  "HR Manager",
  "Developer",
  "UI/UX Designer",
  "HR Executive / Recruiter",
  "Intern / Trainee",
  "Senior Manager / Delivery Head",
  "Scrum Master",
  "Automation Engineer",
  "Contractor / Vendor",
  "Client / Stakeholder",
  "IT Support / Helpdesk",
  "Security / Compliance Officer",
  "IT Administrator (Super Admin)",
  "Business Analyst",
  "QA Engineer / Tester",
  "Senior Developer",
];
type Role = string;
const initialResources = [
  "All Projects",
  "Resources",
  "Candidates",
  "Job Postings",
  "Interviews",
  "Employees",
  "Assets",
  "Repair History",
  "Users",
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
  // matrix.CEO.Employee = { ...empty(), View: true, scope: "Organization" };
  return matrix;
}

const storageKey = "workfusion.infra.role-permissions.v1";

type RoleSettings = {
  resources: string[];
  matrix: Matrix;
};

type LoadedRoleSettings = {
  settings: RoleSettings;
  message: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isSafeKey(value: string): boolean {
  return !["__proto__", "constructor", "prototype"].includes(
    value.toLowerCase(),
  );
}

function isNonEmptyStringArray(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.every(
      (item) =>
        typeof item === "string" && item.trim().length > 0 && isSafeKey(item),
    ) &&
    new Set(value).size === value.length
  );
}

function isGrant(value: unknown): value is Grant {
  return (
    isRecord(value) &&
    actions.every((action) => typeof value[action] === "boolean") &&
    typeof value.scope === "string" &&
    scopes.some((scope) => scope === value.scope)
  );
}

function defaultRoleSettings(): RoleSettings {
  return { resources: [...initialResources], matrix: initial() };
}

function loadRoleSettings(): LoadedRoleSettings {
  const defaults = defaultRoleSettings();
  let serialized: string | null;
  try {
    serialized = window.localStorage.getItem(storageKey);
  } catch (error) {
    if (error instanceof DOMException) {
      return {
        settings: defaults,
        message: "Browser storage is unavailable; role changes cannot be saved.",
      };
    }
    throw error;
  }
  if (serialized === null) return { settings: defaults, message: "" };

  let parsed: unknown;
  try {
    parsed = JSON.parse(serialized);
  } catch (error) {
    if (error instanceof SyntaxError) {
      return {
        settings: defaults,
        message: "Saved role data is invalid; default roles are shown.",
      };
    }
    throw error;
  }

  if (
    !isRecord(parsed) ||
    !isNonEmptyStringArray(parsed.resources) ||
    !isRecord(parsed.matrix)
  ) {
    return {
      settings: defaults,
      message: "Saved role data is invalid; default roles are shown.",
    };
  }

  const roleEntries: Array<[Role, Record<Resource, Grant>]> = [];
  for (const [role, roleResources] of Object.entries(parsed.matrix)) {
    if (
      !role.trim() ||
      !isSafeKey(role) ||
      !isRecord(roleResources) ||
      Object.keys(roleResources).length !== parsed.resources.length
    ) {
      return {
        settings: defaults,
        message: "Saved role data is invalid; default roles are shown.",
      };
    }
    const grantEntries: Array<[Resource, Grant]> = [];
    for (const resource of parsed.resources) {
      const grant = roleResources[resource];
      if (!isGrant(grant)) {
        return {
          settings: defaults,
          message: "Saved role data is invalid; default roles are shown.",
        };
      }
      grantEntries.push([resource, grant]);
    }
    roleEntries.push([
      role,
      Object.fromEntries(grantEntries) as Record<Resource, Grant>,
    ]);
  }

  if (roleEntries.length === 0) {
    return {
      settings: defaults,
      message: "Saved role data is invalid; default roles are shown.",
    };
  }

  return {
    settings: {
      resources: parsed.resources,
      matrix: Object.fromEntries(roleEntries) as Matrix,
    },
    message: "",
  };
}

export function RolesPage() {
  const canManageRoles = useHasPermission("infra.roles.manage");
  const [loadedSettings] = useState(loadRoleSettings);
  const [resources, setResources] = useState(loadedSettings.settings.resources);
  const [savedResources, setSavedResources] = useState(
    loadedSettings.settings.resources,
  );
  const [role, setRole] = useState<Role>(
    Object.keys(loadedSettings.settings.matrix)[0],
  );
  const [saved, setSaved] = useState(loadedSettings.settings.matrix);
  const [draft, setDraft] = useState(loadedSettings.settings.matrix);
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState(loadedSettings.message);
  const roles = Object.keys(draft);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (creating && canManageRoles && dialog && !dialog.open)
      dialog.showModal();
    else if ((!creating || !canManageRoles) && dialog?.open) dialog.close();
  }, [creating, canManageRoles]);
  function editRole(r: string) {
    if (!canManageRoles) return;
    setEditing(r);
    setName(r);
    setCreating(true);
    setError("");
  }
  function createRole() {
    if (!canManageRoles) return;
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
      setDraft((prev) =>
        Object.fromEntries(
          Object.entries(prev).map(([key, grants]) => [
            key === editing ? clean : key,
            grants,
          ]),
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
    setRole(clean);
    setName("");
    setCreating(false);
    setError("");
    setMessage("");
  }
  const changes =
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
    if (!canManageRoles) return;
    setDraft((prev) => ({
      ...prev,
      [role]: { ...prev[role], [resource]: grant },
    }));
    setMessage("");
  }
  function toggle(resource: Resource, action: Action) {
    if (!canManageRoles) return;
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

  function saveChanges() {
    if (!canManageRoles) return;
    try {
      window.localStorage.setItem(
        storageKey,
        JSON.stringify({ resources, matrix: draft }),
      );
    } catch (error) {
      if (error instanceof DOMException) {
        setMessage("Could not save roles to this browser. Check storage and retry.");
        return;
      }
      throw error;
    }
    setSavedResources([...resources]);
    setSaved(draft);
    setMessage("Changes saved in this browser.");
  }

  return (
    <RequirePermission permission="infra.roles.read">
      <AppPageContainer width="wide">
        <AppPageHeader title="Roles & Permissions" />
        <div className="wf-rbac">
          <div className="wf-rbac-note">
            {canManageRoles ? "Role management access" : "Read-only access"}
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
                }}
              >
                ×
              </button>
            </div>
            {canManageRoles && creating && (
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
                    required
                    maxLength={60}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </label>
                {error && <span role="alert">{error}</span>}
                <div className="wf-dialog-actions">
                  <button
                    type="button"
                    onClick={() => {
                      setCreating(false);
                      setEditing(null);
                    }}
                  >
                    Cancel
                  </button>
                  <button className="primary" type="submit">
                    {editing ? "Save role" : "Create role"}
                  </button>
                </div>
              </form>
            )}
          </dialog>
          <div className="wf-rbac-layout">
            <aside className="wf-rbac-panel">
              <div className="wf-rbac-rolehead">
                <h3>Roles</h3>
                {canManageRoles && (
                  <button
                    type="button"
                    className="primary"
                    onClick={() => {
                      setCreating((v) => !v);
                      setEditing(null);
                      setName("");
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
                    <div>{r}</div>
                    {/* <span>
                      {resources.filter((d) => draft[r][d].View).length} modules
                    </span> */}
                  </button>
                  {canManageRoles && (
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
                                    !canManageRoles ||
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
                                disabled={!canManageRoles}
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
                  disabled={!canManageRoles || !changes}
                  onClick={() => {
                    if (!canManageRoles) return;
                    setResources(savedResources);
                    setDraft(saved);
                    if (!Object.prototype.hasOwnProperty.call(saved, role))
                      setRole(Object.keys(saved)[0]);
                    setCreating(false);
                    setEditing(null);
                    setMessage("Changes reverted.");
                  }}
                >
                  Revert
                </button>
                <button
                  type="button"
                  className="primary"
                  disabled={!canManageRoles || !changes}
                  onClick={saveChanges}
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
