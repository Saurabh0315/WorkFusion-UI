import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useNavigate, useParams } from "react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AppAlert, AppPageContainer, AppPageHeader, useUiToast } from "@techraq/ui-react";
import { Check, Plus, Trash2 } from "lucide-react";
import { createServerInventory, getServerInventoryDetail, updateServerInventory, type UpdateServerInventory } from "@techraq-platform/platform";
import { serverInventoryError, useServerInventoryEmployees, useServerInventoryLookup, type ServerInventoryOption } from "./serverInventoryLookups";
import "./ServerInventoryPage.css";

interface ServerDraft {
  id: string;
  hostname: string;
  provider: string;
  location: string;
  environment: string;
  endpoint: string;
  osVersion: string;
  specs: string;
  role: string;
  admin: string;
  owner: string;
  description: string;
}

const emptyDraft: ServerDraft = {
  id: "",
  hostname: "",
  provider: "",
  location: "",
  environment: "",
  endpoint: "",
  osVersion: "",
  specs: "",
  role: "",
  admin: "",
  owner: "",
  description: "",
};

interface ServerAccessAssignment {
  id: number;
  user: string;
  accessDate: string;
  privilege: string;
}

const roles = ["Development", "QA", "UAT", "PROD"].map((value) => ({ value, label: value }));
const admins = ["IT Support", "Administrator"].map((value) => ({ value, label: value }));
const privileges = ["Standard", "Admin", "Privilege"].map((value) => ({ value, label: value }));

function ServerInventoryFormField({
  label,
  required = false,
  children,
}: {
  label: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <label className="wf-server-field">
      <span>{label}{required && <span className="wf-server-required"> *</span>}</span>
      {children}
    </label>
  );
}

function ServerSelect({
  value,
  onChange,
  placeholder,
  options,
  required = false,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  options: ServerInventoryOption[];
  required?: boolean;
}) {
  return (
    <select value={value} required={required} onChange={(event) => onChange(event.target.value)}>
      <option value="">{placeholder}</option>
      {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
    </select>
  );
}

export function NewServerInventoryPage() {
  const navigate = useNavigate();
  const { serverId: serverIdParam } = useParams();
  const editing = serverIdParam !== undefined;
  const serverId = Number(serverIdParam);
  const validServerId = Number.isSafeInteger(serverId) && serverId > 0;
  const toast = useUiToast();
  const queryClient = useQueryClient();
  const serverTypes = useServerInventoryLookup("ServerType");
  const providers = useServerInventoryLookup("ServerProvider");
  const osVersions = useServerInventoryLookup("OsVersion");
  const employees = useServerInventoryEmployees();
  const lookupError = serverTypes.error ?? providers.error ?? osVersions.error ?? employees.error;
  const lookupsPending = serverTypes.isPending || providers.isPending || osVersions.isPending || employees.isPending;
  const [draft, setDraft] = useState<ServerDraft>(emptyDraft);
  const [accessAssignments, setAccessAssignments] = useState<ServerAccessAssignment[]>([
    { id: 1, user: "", accessDate: "", privilege: "" },
  ]);
  const [nextAssignmentId, setNextAssignmentId] = useState(2);
  const initializedId = useRef<number | null>(null);
  const detail = useQuery({
    queryKey: ["server-inventory-detail", serverId],
    queryFn: ({ signal }) => getServerInventoryDetail(serverId, signal),
    enabled: editing && validServerId,
  });
  useEffect(() => {
    const server = detail.data;
    if (!editing || !server || initializedId.current === serverId) return;
    setDraft({
      id: String(server.serverMasterId),
      hostname: server.hostname,
      provider: String(server.providerId),
      location: server.location,
      environment: server.environment,
      endpoint: server.ipAddress,
      osVersion: server.osVersion,
      specs: server.specifications ?? "",
      role: server.rolePurpose ?? "",
      admin: server.adminType,
      owner: String(server.ownerUserId),
      description: server.description ?? "",
    });
    initializedId.current = serverId;
  }, [detail.data, editing, serverId]);
  const save = useMutation({
    mutationFn: async (request: UpdateServerInventory) => {
      if (editing) {
        await updateServerInventory(serverId, request);
      } else {
        await createServerInventory({
          ...request,
          isDecommissioned: false,
          users: accessAssignments.map((assignment) => ({
            userId: Number(assignment.user),
            accessDate: assignment.accessDate,
            privilege: assignment.privilege,
          })),
        });
      }
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["server-inventory"] }),
        queryClient.invalidateQueries({ queryKey: ["server-inventory-detail"] }),
      ]);
      toast.success(editing ? "Server updated successfully." : "Server added successfully.");
      navigate("/infra/inventory");
    },
    onError: (error) => toast.error(serverInventoryError(error)),
  });

  function updateDraft(key: keyof ServerDraft, value: string) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  function updateAssignment(id: number, key: keyof Omit<ServerAccessAssignment, "id">, value: string) {
    setAccessAssignments((current) => current.map((assignment) =>
      assignment.id === id ? { ...assignment, [key]: value } : assignment,
    ));
  }

  function saveServer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing && new Set(accessAssignments.map((assignment) => assignment.user)).size !== accessAssignments.length) {
      toast.error("Select a different user for each access assignment.");
      return;
    }
    const request: UpdateServerInventory = {
      serverMasterId: Number(draft.id),
      hostname: draft.hostname.trim(),
      providerId: Number(draft.provider),
      location: draft.location.trim(),
      environment: draft.environment.trim(),
      ipAddress: draft.endpoint.trim(),
      osVersion: draft.osVersion,
      specifications: draft.specs.trim(),
      rolePurpose: draft.role,
      adminType: draft.admin,
      ownerUserId: Number(draft.owner),
      description: draft.description.trim() || null,
    };
    save.mutate(request);
  }

  const hasOption = (options: ServerInventoryOption[] | undefined, value: string) =>
    options?.some((option) => option.value === value) ?? false;
  const readOnly = editing && (detail.data?.status === "Deleted" || detail.data?.status === "Terminated");
  const missingSelection = editing && !!detail.data && !lookupsPending && !lookupError && (
    !hasOption(serverTypes.data, draft.id) || !hasOption(providers.data, draft.provider)
    || !hasOption(osVersions.data, draft.osVersion) || !hasOption(employees.data, draft.owner)
  );
  const withCurrent = (options: ServerInventoryOption[] | undefined, value: string, label: string | undefined) =>
    editing && value && !hasOption(options, value)
      ? [{ value, label: `${label || value} (unavailable)` }, ...(options ?? [])]
      : options ?? [];
  // Servers saved while this field was free text keep their value until another one is picked.
  const environmentOptions = draft.environment && !roles.some((option) => option.value === draft.environment)
    ? [{ value: draft.environment, label: draft.environment }, ...roles]
    : roles;
  const isFormValid = [
    draft.id,
    draft.hostname,
    draft.provider,
    draft.location,
    draft.environment,
    draft.endpoint,
    draft.osVersion,
    draft.role,
    draft.admin,
    draft.owner,
  ].every((value) => value.trim().length > 0)
    && (editing || (draft.specs.trim().length > 0 && accessAssignments.length > 0
    && accessAssignments.every((assignment) =>
      assignment.user.trim().length > 0
      && assignment.accessDate.trim().length > 0
      && assignment.privilege.trim().length > 0,
    )));

  return (
    <AppPageContainer width="wide">
      <div className="wf-server-inventory wf-server-add-page">
        <AppPageHeader
          title={editing ? "Edit Server" : "Add New Server"}
          subtitle={editing ? "Update server details in your infrastructure inventory." : "Register a new server in your infrastructure inventory."}
          backHref="/infra/inventory"
          backLabel="Back to Server Inventory"
        />
        {lookupError && <AppAlert tone="error" title="Unable to load form options">{serverInventoryError(lookupError)}</AppAlert>}
        {lookupsPending && <p role="status">Loading form options...</p>}
        {!lookupsPending && !lookupError && (!serverTypes.data?.length || !providers.data?.length || !osVersions.data?.length || !employees.data?.length) &&
          <AppAlert tone="error">A required server type, provider, OS version, or active employee list is empty. Add the missing data before saving.</AppAlert>}
        {editing && !validServerId && <AppAlert tone="error">Invalid server ID.</AppAlert>}
        {editing && validServerId && detail.isPending && <p role="status">Loading server details...</p>}
        {editing && detail.error && <AppAlert tone="error" title="Unable to load server details">{serverInventoryError(detail.error)}</AppAlert>}
        {missingSelection && <AppAlert tone="error">A saved server type, provider, OS version, or owner is no longer available. Select an active option before saving.</AppAlert>}
        {editing && readOnly && <AppAlert tone="error">A {detail.data?.status.toLowerCase()} server cannot be edited.</AppAlert>}
        {(!editing || (validServerId && detail.data && initializedId.current === serverId)) &&
        <form className="wf-server-form" onSubmit={saveServer}>
          <section className="wf-server-form-card">
            <header>Server Details</header>
            <div className="wf-server-form-grid">
              <ServerInventoryFormField label="Server ID" required><ServerSelect required value={draft.id} onChange={(value) => updateDraft("id", value)} placeholder="Select server ID" options={withCurrent(serverTypes.data, draft.id, detail.data?.serverMasterName)} /></ServerInventoryFormField>
              <ServerInventoryFormField label="OS Version" required><ServerSelect required value={draft.osVersion} onChange={(value) => updateDraft("osVersion", value)} placeholder="Select OS version" options={withCurrent(osVersions.data, draft.osVersion, detail.data?.osVersionName)} /></ServerInventoryFormField>
              <ServerInventoryFormField label="Hostname" required><input required value={draft.hostname} onChange={(event) => updateDraft("hostname", event.target.value)} placeholder="Enter hostname" /></ServerInventoryFormField>
              <ServerInventoryFormField label="Specs (vCPU/RAM)" required={!editing}><input required={!editing} value={draft.specs} onChange={(event) => updateDraft("specs", event.target.value)} placeholder="e.g. 8 vCPU, 32 GB RAM" /></ServerInventoryFormField>
              <ServerInventoryFormField label="Provider" required><ServerSelect required value={draft.provider} onChange={(value) => updateDraft("provider", value)} placeholder="Select provider" options={withCurrent(providers.data, draft.provider, detail.data?.providerName)} /></ServerInventoryFormField>
              <ServerInventoryFormField label="Role / Purpose" required><ServerSelect required value={draft.role} onChange={(value) => updateDraft("role", value)} placeholder="Select role or purpose" options={roles} /></ServerInventoryFormField>
              <ServerInventoryFormField label="Location" required><input required value={draft.location} onChange={(event) => updateDraft("location", event.target.value)} placeholder="Enter location" /></ServerInventoryFormField>
              <ServerInventoryFormField label="Admin" required><ServerSelect required value={draft.admin} onChange={(value) => updateDraft("admin", value)} placeholder="Select admin" options={admins} /></ServerInventoryFormField>
              <ServerInventoryFormField label="Environment" required><ServerSelect required value={draft.environment} onChange={(value) => updateDraft("environment", value)} placeholder="Select environment" options={environmentOptions} /></ServerInventoryFormField>
              <ServerInventoryFormField label="Owner" required><ServerSelect required value={draft.owner} onChange={(value) => updateDraft("owner", value)} placeholder="Select owner" options={withCurrent(employees.data, draft.owner, detail.data?.ownerName)} /></ServerInventoryFormField>
              <ServerInventoryFormField label="IP Address / Endpoint" required><input required value={draft.endpoint} onChange={(event) => updateDraft("endpoint", event.target.value)} placeholder="Enter IP address or endpoint" /></ServerInventoryFormField>
              <ServerInventoryFormField label="Description"><textarea value={draft.description} onChange={(event) => updateDraft("description", event.target.value)} placeholder="Enter server description" /></ServerInventoryFormField>
            </div>
          </section>

          {!editing && <section className="wf-server-form-card wf-server-access-card">
            <header>
              <strong>User Access</strong>
              <span>Add each user who should receive access to this hostname.</span>
            </header>
            <div className="wf-server-access-content">
              <h3>Access assignments</h3>
              <p>Choose a user, access date, and privilege for each assignment.</p>
              {accessAssignments.map((assignment, index) => (
                <div className="wf-server-assignment" key={assignment.id}>
                  <div className="wf-server-assignment-heading">
                    <span>Access assignment {index + 1}</span>
                    <button
                      type="button"
                      aria-label={`Remove access assignment ${index + 1}`}
                      disabled={accessAssignments.length === 1}
                      onClick={() => setAccessAssignments((current) => current.filter((item) => item.id !== assignment.id))}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                  <div className="wf-server-assignment-fields">
                    <ServerInventoryFormField label="User" required><ServerSelect required value={assignment.user} onChange={(value) => updateAssignment(assignment.id, "user", value)} placeholder="Select user" options={employees.data ?? []} /></ServerInventoryFormField>
                    <ServerInventoryFormField label="Access Date" required><input required type="date" value={assignment.accessDate} onChange={(event) => updateAssignment(assignment.id, "accessDate", event.target.value)} /></ServerInventoryFormField>
                    <ServerInventoryFormField label="Privilege" required><ServerSelect required value={assignment.privilege} onChange={(value) => updateAssignment(assignment.id, "privilege", value)} placeholder="Select privilege" options={privileges} /></ServerInventoryFormField>
                  </div>
                </div>
              ))}
              <div className="wf-server-add-assignment">
                <button type="button" onClick={() => {
                  setAccessAssignments((current) => [...current, { id: nextAssignmentId, user: "", accessDate: "", privilege: "" }]);
                  setNextAssignmentId((current) => current + 1);
                }}><Plus size={15} /> Add user access</button>
                <span>{accessAssignments.length}, at least 1</span>
              </div>
            </div>
          </section>}

          <footer className="wf-server-form-actions">
            <button type="button" className="wf-server-secondary" onClick={() => navigate("/infra/inventory")}>Cancel</button>
            <button type="submit" className="wf-server-primary" disabled={!isFormValid || lookupsPending || !!lookupError || !!missingSelection || save.isPending || (editing && readOnly)}><Check size={16} aria-hidden /> {save.isPending ? "Saving..." : editing ? "Save Changes" : "Save Server"}</button>
          </footer>
        </form>}
      </div>
    </AppPageContainer>
  );
}