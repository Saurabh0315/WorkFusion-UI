import { AppAvatar, AppBadge, AppEmptyState, AppErrorState, AppLoadingState, AppNote, AppPageContainer, AppPageHeader, AppStack, AppTabs, AppText, useUiTime } from "@techraq/ui-react";
import { RequirePermission, useHasPermission } from "@techraq-platform/platform";
import { useQuery } from "@tanstack/react-query";
import { type ReactNode } from "react";
import { useParams, useSearchParams } from "react-router";
import { CURRENT_USER, healthTone, statusTone, type ProjectDetail } from "./model";
import { addStaticProject, staticProjectById } from "./staticData";
import { ActivityTab } from "./workspace/ActivityTab";
import { MilestonesTab } from "./workspace/MilestonesTab";
import { OverviewTab } from "./workspace/OverviewTab";
import { PriorityBadge } from "./workspace/parts";
import { RisksTab } from "./workspace/RisksTab";
import { SettingsTab } from "./workspace/SettingsTab";
import type { TabProps } from "./workspace/tab";
import { TeamTab } from "./workspace/TeamTab";
import { useWorkspace } from "./workspace/useWorkspace";
import { useRisks } from "./workspace/useRisks";

const LIST_PATH = "/pm/projects";

const tabs: { id: string; label: string; render: (p: TabProps) => ReactNode }[] = [
  { id: "overview", label: "Overview", render: (p) => <OverviewTab {...p} /> },
  { id: "team", label: "Team", render: (p) => <TeamTab {...p} /> },
  { id: "milestones", label: "Milestones", render: (p) => <MilestonesTab {...p} /> },
  { id: "risks", label: "Risks & issues", render: (p) => <RisksTab {...p} /> },
  { id: "activity", label: "Activity", render: (p) => <ActivityTab {...p} /> },
  { id: "settings", label: "Settings", render: (p) => <SettingsTab {...p} /> },
];

/** The project header and workspace tabs, once the project is loaded. */
function Workspace({ project: p, previewCode }: { project: ProjectDetail; previewCode: string | null }) {
  const { today } = useUiTime();
  const canWrite = useHasPermission("pm.projects.write");
  const [params, setParams] = useSearchParams();
  const requestedTab = params.get("tab") ?? "overview";
  const tab = tabs.find((entry) => entry.id === requestedTab)?.id ?? "overview";
  const setTab = (nextTab: string) => {
    if (nextTab === tab) return;
    setParams((previous) => {
      const next = new URLSearchParams(previous);
      if (nextTab === "overview") next.delete("tab");
      else next.set("tab", nextTab);
      next.delete("action");
      next.delete("itemId");
      return next;
    });
  };
  const { ws, act } = useWorkspace(p, today());

  const canEdit = canWrite && !p.archived;
  const projectIdText = /^PREVIEW-(\d+)$/.exec(p.id)?.[1];
  const parsedProjectId = projectIdText ? Number(projectIdText) : null;
  const projectId = parsedProjectId && Number.isSafeInteger(parsedProjectId) && parsedProjectId > 0 ? parsedProjectId : null;
  const risks = useRisks(projectId);
  const props = ws ? { project: p, projectId, ws, act, today: today(), canEdit, canEditMilestones: canWrite, canEditRisks: canWrite, goTab: setTab } : null;
  const badge = (id: string) => (!ws ? undefined : id === "team" ? ws.members.length : id === "risks" && !risks.error ? risks.data?.length : undefined);

  return (
    <AppStack gap="md">
      <AppPageHeader title={p.name} subtitle={`Project ${previewCode || p.id}`} backHref={LIST_PATH} backLabel="Back to projects" />
      <AppNote variant="amber">Milestones and risks & issues are connected to the backend for saved projects. Other workspace sections contain sample data and their changes are temporary.</AppNote>
      {p.archived ? <AppNote variant="amber">The preview project is archived and read-only. Restore it from Settings. This does not affect backend milestones or risks & issues.</AppNote> : null}
      {tab !== requestedTab ? <AppNote variant="amber">The requested project section was not found. Showing Overview.</AppNote> : null}
      <AppStack direction="row" gap="sm" align="center" wrap>
        <AppBadge tone={statusTone[p.status]} dot>{p.status}</AppBadge>
        <AppBadge tone={healthTone[p.health]} dot>{p.health}</AppBadge>
        <PriorityBadge priority={p.priority} />
        <AppText variant="muted">Manager:</AppText>
        <AppAvatar name={p.manager} size="sm" decorative />
        <AppText variant="strong">{p.manager}</AppText>
      </AppStack>
      {props ? (
        <AppTabs id="pm-project-tabs" label="Project sections" variant="underline" overflow value={tab} onValueChange={setTab} tabs={tabs.map((t) => ({ id: t.id, label: t.label, badge: badge(t.id), content: t.render(props) }))} />
      ) : (
        <AppLoadingState label="Loading project workspace" />
      )}
    </AppStack>
  );
}

/** Route /pm/projects/:id: the project workspace and its sections. */
export function ProjectOverviewPage() {
  const { id = "" } = useParams();
  const [params] = useSearchParams();
  const previewName = params.get("name");
  const query = useQuery({
    queryKey: ["pm-project", id],
    queryFn: () => {
      let project = staticProjectById(id);
      if (!project && /^preview-\d+$/i.test(id) && previewName) {
        addStaticProject({
          id: id.toUpperCase(), name: previewName, entityName: "", manager: CURRENT_USER, status: "Planning", priority: "Medium",
          health: "Not measured", startDate: "", endDate: "", tags: [], leadDeveloper: "", qaLead: "", members: [],
        });
        project = staticProjectById(id);
      }
      return Promise.resolve(project);
    },
  });
  const p = query.data;

  return (
    <AppPageContainer width="wide">
      <RequirePermission permission="pm.projects.read">
        {query.isPending ? <AppLoadingState label="Loading project" /> : null}
        {query.error ? <AppErrorState error={query.error} onRetry={() => void query.refetch()} backHref={LIST_PATH} backLabel="Back to projects" /> : null}
        {!query.isPending && !query.error && !p ? <AppEmptyState title="Project not found" description={`There is no project with the ID ${id}.`} /> : null}
        {p ? <Workspace key={p.id} project={p} previewCode={params.get("code")} /> : null}
      </RequirePermission>
    </AppPageContainer>
  );
}
