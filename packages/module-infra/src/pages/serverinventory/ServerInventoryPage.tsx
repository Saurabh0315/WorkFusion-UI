import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AppAlert, AppPageContainer, AppPageHeader, useConfirm, useUiToast } from "@techraq/ui-react";
import {
  decommissionServerInventory, getServerInventory, getServerInventoryDetail, revokeServerInventoryAccess,
  type ServerInventoryFilters, type ServerInventoryRow,
} from "@techraq-platform/platform";
import { AlertTriangle, Check, ChevronLeft, ChevronRight, CircleCheck, HardDrive, Pencil, Plus, Power, Search, Server, Trash2, X } from "lucide-react";
import { serverInventoryError, useServerInventoryEmployees, useServerInventoryLookup, type ServerInventoryOption } from "./serverInventoryLookups";
import "./ServerInventoryPage.css";

interface RevokeUser {
  key: number;
  user: string;
  date: string;
  enabled: boolean;
}

function InventorySelect({ value, onChange, placeholder, options, label }: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  options: ServerInventoryOption[];
  label: string;
}) {
  return (
    <select aria-label={label} value={value} onChange={(event) => onChange(event.target.value)}>
      <option value="">{placeholder}</option>
      {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
    </select>
  );
}

export function ServerInventoryPage() {
  const navigate = useNavigate();
  const toast = useUiToast();
  const confirm = useConfirm();
  const queryClient = useQueryClient();
  const [query, setQuery] = useState("");
  const [provider, setProvider] = useState("");
  const [environment, setEnvironment] = useState("");
  const [status, setStatus] = useState("");
  const [serverType, setServerType] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [revokeServer, setRevokeServer] = useState<ServerInventoryRow | null>(null);
  const [revokeUsers, setRevokeUsers] = useState<RevokeUser[]>([{ key: 1, user: "", date: "", enabled: true }]);
  const [nextKey, setNextKey] = useState(2);
  const [terminationReason, setTerminationReason] = useState("");
  const [terminationDate, setTerminationDate] = useState("");
  const [comments, setComments] = useState("");

  const filters: ServerInventoryFilters = {
    serverMasterId: serverType ? Number(serverType) : undefined,
    providerId: provider ? Number(provider) : undefined,
    environment: environment.trim() || undefined,
    status: status || undefined,
    search: query.trim() || undefined,
    pageNumber: page,
    pageSize,
  };
  const inventory = useQuery({
    queryKey: ["server-inventory", filters],
    queryFn: ({ signal }) => getServerInventory(filters, signal),
  });
  const serverTypes = useServerInventoryLookup("ServerType");
  const providers = useServerInventoryLookup("ServerProvider");
  const employees = useServerInventoryEmployees(revokeServer !== null);
  const reasons = useServerInventoryLookup("TerminationReason", revokeServer !== null);
  const serverDetail = useQuery({
    queryKey: ["server-inventory-detail", revokeServer?.serverId],
    queryFn: ({ signal }) => {
      if (!revokeServer) throw new Error("Select a server first.");
      return getServerInventoryDetail(revokeServer.serverId, signal);
    },
    enabled: revokeServer !== null,
  });
  const revoke = useMutation({
    mutationFn: revokeServerInventoryAccessRequest,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["server-inventory"] }),
        queryClient.invalidateQueries({ queryKey: ["server-inventory-detail"] }),
      ]);
      setRevokeServer(null);
      toast.success("Revoke / termination details saved.");
    },
    onError: (error) => toast.error(serverInventoryError(error)),
  });
  const decommission = useMutation({
    mutationFn: decommissionServerInventory,
    onSuccess: async (message) => {
      setRevokeServer(null);
      if (rows.length === 1 && page > 1) setPage(page - 1);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["server-inventory"] }),
        queryClient.invalidateQueries({ queryKey: ["server-inventory-detail"] }),
      ]);
      toast.success(message || "Server deleted.");
    },
    onError: (error) => toast.error(serverInventoryError(error)),
  });

  function revokeServerInventoryAccessRequest({ serverId, entries }: {
    serverId: number;
    entries: { userId: number; revokeAccess: boolean; revokeDate: string | null; terminationReasonId: number | null; terminationDate: string | null; comments: string | null }[];
  }) {
    return revokeServerInventoryAccess(serverId, entries);
  }

  function openRevoke(server: ServerInventoryRow) {
    setRevokeServer(server);
    setRevokeUsers([{ key: 1, user: "", date: "", enabled: true }]);
    setNextKey(2);
    setTerminationReason("");
    setTerminationDate("");
    setComments("");
  }

  async function deleteServer(server: ServerInventoryRow) {
    const ok = await confirm({
      title: `Delete ${server.hostname}?`,
      message: "This marks the server as deleted and automatically revokes active user access.",
      confirmLabel: "Delete",
    });
    if (ok) decommission.mutate(server.serverId);
  }

  function saveRevoke(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!revokeServer) return;
    if (new Set(revokeUsers.map((entry) => entry.user)).size !== revokeUsers.length) {
      toast.error("Select a different user for each revocation.");
      return;
    }
    if (terminationDate && !terminationReason) {
      toast.error("Select a termination reason when a termination date is provided.");
      return;
    }
    revoke.mutate({
      serverId: revokeServer.serverId,
      entries: revokeUsers.map((entry) => ({
        userId: Number(entry.user),
        revokeAccess: entry.enabled,
        revokeDate: entry.enabled ? entry.date : null,
        terminationReasonId: terminationReason ? Number(terminationReason) : null,
        terminationDate: terminationDate || null,
        comments: comments.trim() || null,
      })),
    });
  }

  const lookupError = serverTypes.error ?? providers.error;
  const revokeError = employees.error ?? reasons.error ?? serverDetail.error;
  const assignedUserIds = new Set(serverDetail.data?.users.map((user) => user.userId) ?? []);
  const revokedUserIds = new Set(serverDetail.data?.terminations.map((item) => item.userId) ?? []);
  const availableUsers = (employees.data ?? []).filter((employee) =>
    assignedUserIds.has(Number(employee.value)) && !revokedUserIds.has(Number(employee.value)),
  );
  const canSaveRevoke = !revokeError && !employees.isPending && !reasons.isPending && !serverDetail.isPending
    && revokeUsers.every((entry) => availableUsers.some((user) => user.value === entry.user) && (!entry.enabled || entry.date));
  const dialogBusy = revoke.isPending || decommission.isPending;
  const result = inventory.data;
  const rows = result?.data ?? [];
  const total = result?.totalCount ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const first = total > 0 ? (page - 1) * pageSize + 1 : 0;
  const last = Math.min(page * pageSize, total);

  return (
    <AppPageContainer width="wide">
      <div className="wf-server-inventory">
        <AppPageHeader title="Server Inventory" subtitle="Manage and track all physical servers and virtual machines."
          actions={<button className="wf-server-primary" type="button" onClick={() => navigate("/infra/inventory/new")}><Plus size={16} aria-hidden /> Add New Server</button>} />
        {lookupError && <AppAlert tone="error" title="Unable to load filter options">{serverInventoryError(lookupError)}</AppAlert>}
        <div className="wf-server-toolbar" aria-label="Server inventory filters">
          <InventorySelect label="Server type" value={serverType} onChange={(value) => { setServerType(value); setPage(1); }} placeholder="Server Type" options={serverTypes.data ?? []} />
          <InventorySelect label="Provider" value={provider} onChange={(value) => { setProvider(value); setPage(1); }} placeholder="Provider" options={providers.data ?? []} />
          <input aria-label="Environment" placeholder="Environment" value={environment} onChange={(event) => { setEnvironment(event.target.value); setPage(1); }} />
          <InventorySelect label="Status" value={status} onChange={(value) => { setStatus(value); setPage(1); }} placeholder="Status" options={["Running", "Stopped", "Deleted", "Terminated"].map((value) => ({ value, label: value }))} />
          <label className="wf-server-search"><Search size={16} aria-hidden /><input aria-label="Search servers" placeholder="Search by hostname or IP address..." value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} /></label>
        </div>
        {inventory.isPending && <p role="status">Loading server inventory...</p>}
        {inventory.error && <AppAlert tone="error" title="Unable to load server inventory" action={<button type="button" onClick={() => void inventory.refetch()}>Retry</button>}>{serverInventoryError(inventory.error)}</AppAlert>}
        {result && <>
          <section className="wf-server-stats" aria-label="Server totals">
            <div className="wf-server-stat"><span className="wf-server-stat-icon blue"><Server size={20} /></span><span>Total Servers<strong>{result.stats.total}</strong></span></div>
            <div className="wf-server-stat"><span className="wf-server-stat-icon green"><CircleCheck size={20} /></span><span>Running<strong>{result.stats.running}</strong></span></div>
            <div className="wf-server-stat"><span className="wf-server-stat-icon orange"><HardDrive size={20} /></span><span>Stopped<strong>{result.stats.stopped}</strong></span></div>
            <div className="wf-server-stat"><span className="wf-server-stat-icon purple"><AlertTriangle size={20} /></span><span>Deleted<strong>{result.stats.deleted}</strong></span></div>
          </section>
          <section className="wf-server-table-card" aria-label="Server inventory list">
            <div className="wf-server-table-scroll">
              <table className="wf-server-table">
                <thead><tr><th>Server ID</th><th>Hostname</th><th>Provider / Location</th><th>Environment</th><th>IP Address / Endpoint</th><th>OS Version</th><th>Specs (vCPU/RAM)</th><th>Role / Purpose</th><th>Admin</th><th>Owner</th><th>Status</th><th>Actions</th></tr></thead>
                <tbody>
                  {rows.map((server) => <tr key={server.serverId}>
                    <td className="wf-server-id">{server.serverMasterName || server.serverMasterId}</td>
                    <td>{server.hostname}</td><td>{server.provider || server.providerId} / {server.location}</td><td>{server.environment}</td>
                    <td>{server.ipAddress}</td><td>{server.osVersionName || server.osVersion}</td><td>{server.specifications || "-"}</td>
                    <td>{server.rolePurpose || "-"}</td><td>{server.adminTypeName || "-"}</td><td>{server.owner || server.ownerUserId}</td>
                    <td><span className={`wf-server-status ${server.status === "Running" ? "running" : "stopped"}`}><i />{server.status}</span></td>
                    <td><div className="wf-server-actions">
                      <button type="button" className="wf-server-icon-button" aria-label={`Edit ${server.hostname}`} title={server.status === "Deleted" || server.status === "Terminated" ? `${server.status} servers cannot be edited` : "Edit"} disabled={server.status === "Deleted" || server.status === "Terminated"} onClick={() => navigate(`/infra/inventory/${server.serverId}/edit`)}><Pencil size={15} aria-hidden /></button>
                      <button type="button" className="wf-server-icon-button wf-server-revoke" aria-label={`Revoke / termination for ${server.hostname}`} title={server.status === "Deleted" ? "Server is deleted" : "Revoke / Termination (Optional)"} disabled={server.status === "Deleted"} onClick={() => openRevoke(server)}><Power size={16} aria-hidden /></button>
                    </div></td>
                  </tr>)}
                  {rows.length === 0 && <tr><td className="wf-server-empty" colSpan={12}>No servers match the selected filters.</td></tr>}
                </tbody>
              </table>
            </div>
            <footer className="wf-server-pagination">
              <span>Showing {first} to {last} of {total} entries</span>
              <div><button type="button" aria-label="Previous page" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}><ChevronLeft size={16} /></button><button type="button" className="current" aria-current="page">{page}</button><button type="button" aria-label="Next page" disabled={page >= pageCount} onClick={() => setPage((current) => current + 1)}><ChevronRight size={16} /></button><label>Rows per page: <select value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setPage(1); }} aria-label="Rows per page"><option value="10">10</option><option value="25">25</option><option value="50">50</option></select></label></div>
            </footer>
          </section>
        </>}
      </div>

      {revokeServer && <div className="wf-server-overlay" onMouseDown={(event) => { if (event.target === event.currentTarget && !dialogBusy) setRevokeServer(null); }}>
        <form className="wf-revoke-dialog" role="dialog" aria-modal="true" aria-labelledby="wf-revoke-title" onSubmit={saveRevoke}>
          <header className="wf-revoke-header">
            <div><Power size={19} aria-hidden /><h2 id="wf-revoke-title">Revoke / Termination (Optional)</h2></div>
            <button type="button" aria-label="Close dialog" disabled={dialogBusy} onClick={() => setRevokeServer(null)}><X size={19} /></button>
            <p>Revoke access settings for {revokeServer.hostname}.</p>
          </header>
          <div className="wf-revoke-content">
            {revokeError && <AppAlert tone="error" title="Unable to load revocation options">{serverInventoryError(revokeError)}</AppAlert>}
            {(employees.isPending || reasons.isPending || serverDetail.isPending) && <p role="status">Loading revocation options...</p>}
            {!revokeError && serverDetail.data && employees.data && availableUsers.length === 0 && <AppAlert tone="info">No active users with an unrevoked access assignment were found for this server.</AppAlert>}
            <section className="wf-revoke-termination"><h3>Termination details</h3><p>Saving revocation details marks the server as terminated.</p>
              <div className="wf-revoke-termination-fields">
                <label>Termination Reason<select required={!!terminationDate} value={terminationReason} onChange={(event) => setTerminationReason(event.target.value)}><option value="">Select reason</option>{(reasons.data ?? []).map((reason) => <option key={reason.value} value={reason.value}>{reason.label}</option>)}</select></label>
                <label>Termination Date<input type="date" value={terminationDate} onChange={(event) => setTerminationDate(event.target.value)} /></label>
                <label className="wf-revoke-comments">Comments<textarea maxLength={2000} placeholder="Enter comments..." value={comments} onChange={(event) => setComments(event.target.value)} /></label>
              </div>
            </section>
            <section>
              <h3>Users to revoke</h3><p>Add one or more users and set their access revocation details. A saved entry cannot be added again for the same user, even when Revoke Access is off.</p>
              {revokeUsers.map((entry, index) => <div className="wf-revoke-user" key={entry.key}>
                <div className="wf-revoke-user-title">User {index + 1}{revokeUsers.length > 1 && <button type="button" aria-label={`Remove user ${index + 1}`} onClick={() => setRevokeUsers((current) => current.filter((item) => item.key !== entry.key))}><Trash2 size={15} /></button>}</div>
                <div className="wf-revoke-user-fields">
                  <label className="wf-revoke-toggle"><input type="checkbox" role="switch" checked={entry.enabled} onChange={(event) => setRevokeUsers((current) => current.map((item) => item.key === entry.key ? { ...item, enabled: event.target.checked, date: event.target.checked ? item.date : "" } : item))} /> Revoke Access</label>
                  <label>Revoke Date<input type="date" disabled={!entry.enabled} required={entry.enabled} value={entry.date} onChange={(event) => setRevokeUsers((current) => current.map((item) => item.key === entry.key ? { ...item, date: event.target.value } : item))} /></label>
                  <label><span>User <span className="wf-server-required">*</span></span><select required value={entry.user} onChange={(event) => setRevokeUsers((current) => current.map((item) => item.key === entry.key ? { ...item, user: event.target.value } : item))}><option value="">Select user</option>{availableUsers.map((user) => <option key={user.value} value={user.value}>{user.label}</option>)}</select></label>
                </div>
              </div>)}
              <div className="wf-revoke-add-row"><button type="button" onClick={() => { setRevokeUsers((current) => [...current, { key: nextKey, user: "", date: "", enabled: true }]); setNextKey((current) => current + 1); }}><Plus size={15} /> Add user</button><span>{revokeUsers.length}, at least 1</span></div>
            </section>
          </div>
          <footer className="wf-revoke-footer">
            <button type="button" className="wf-server-danger" disabled={dialogBusy} onClick={() => void deleteServer(revokeServer)}><Trash2 size={15} aria-hidden /> {decommission.isPending ? "Deleting..." : "Delete"}</button>
            <button type="button" className="wf-server-secondary" disabled={dialogBusy} onClick={() => setRevokeServer(null)}>Cancel</button>
            <button type="submit" className="wf-server-primary" disabled={!canSaveRevoke || dialogBusy}><Check size={15} aria-hidden /> {revoke.isPending ? "Revoking..." : "Revoke"}</button>
          </footer>
        </form>
      </div>}
    </AppPageContainer>
  );
}
