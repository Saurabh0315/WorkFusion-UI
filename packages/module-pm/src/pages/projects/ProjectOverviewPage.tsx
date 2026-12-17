import { AppAvatar, AppBadge, AppEmptyState, AppErrorState, AppLoadingState, AppNote, AppPageContainer, AppPageHeader, AppStack, AppTabs, AppText, useUiTime } from "@techraq/ui-react";
import { RequirePermission, useHasPermission } from "@techraq-platform/platform";
import { useQuery } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { useParams } from "react-router";
import { healthTone, statusTone, type ProjectDetail } from "./model";
import { staticProjectById } from "./staticData";
import { ActivityTab } from "./workspace/ActivityTab";
import { BacklogTab } from "./workspace/BacklogTab";
import { BoardTab } from "./workspace/BoardTab";
import { MilestonesTab } from "./workspace/MilestonesTab";
import { OverviewTab } from "./workspace/OverviewTab";
import { PriorityBadge } from "./workspace/parts";
import { RisksTab } from "./workspace/RisksTab";
import { SettingsTab } from "./workspace/SettingsTab";
import { SprintsTab } from "./workspace/SprintsTab";
import type { TabProps } from "./workspace/tab";
import { TasksTab } from "./workspace/TasksTab";
import { TeamTab } from "./workspace/TeamTab";
import { useWorkspace } from "./workspace/useWorkspace";

const LIST_PATH = "/pm/projects";

const tabs: { id: string; label: string; render: (p: TabProps) => ReactNode }[] = [
  { id: "overview", label: "Overview", render: (p) => <OverviewTab {...p} /> },
  { id: "board", label: "Board", render: (p) => <BoardTab {...p} /> },
  { id: "tasks", label: "Tasks", render: (p) => <TasksTab {...p} /> },
  { id: "backlog", label: "Backlog", render: (p) => <BacklogTab {...p} /> },
  { id: "sprints", label: "Sprints", render: (p) => <SprintsTab {...p} /> },
  { id: "team", label: "Team", render: (p) => <TeamTab {...p} /> },
  { id: "milestones", label: "Milestones", render: (p) => <MilestonesTab {...p} /> },
  { id: "risks", label: "Risks & issues", render: (p) => <RisksTab {...p} /> },
  { id: "activity", label: "Activity", render: (p) => <ActivityTab {...p} /> },
  { id: "settings", label: "Settings", render: (p) => <SettingsTab {...p} /> },
];

/** The project header and workspace tabs, once the project is loaded. */
function Workspace({ project: p }: { project: ProjectDetail }) {
  const { today } = useUiTime();
  const canWrite = useHasPermission("pm.projects.write");
  const [tab, setTab] = useState("overview");
  const { ws, act } = useWorkspace(p, today());

  const canEdit = canWrite && !p.archived;
  const props = ws ? { project: p, ws, act, today: today(), canEdit, goTab: setTab } : null;
  const badge = (id: string) => (!ws ? undefined : id === "tasks" ? ws.tasks.length : id === "team" ? ws.members.length : id === "risks" ? ws.risks.filter((r) => r.status !== "Closed").length : undefined);

  return (
    <AppStack gap="md">
      <AppPageHeader title={p.name} subtitle={`Project ${p.id}`} backHref={LIST_PATH} backLabel="Back to projects" />
      {p.archived ? <AppNote variant="amber">This project is archived and read-only. Restore it from Settings.</AppNote> : null}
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

/** Route /pm/projects/:id: the project workspace (Overview, Board, Tasks, Backlog, Sprints, Team, Milestones, Risks & issues, Activity, Settings), on static data for now. */
export function ProjectOverviewPage() {
  const { id = "" } = useParams();
  const query = useQuery({ queryKey: ["pm-project", id], queryFn: () => Promise.resolve(staticProjectById(id)) });
  const p = query.data;

  return (
    <AppPageContainer width="wide">
      <RequirePermission permission="pm.projects.read">
        {query.isPending ? <AppLoadingState label="Loading project" /> : null}
        {query.error ? <AppErrorState error={query.error} onRetry={() => void query.refetch()} backHref={LIST_PATH} backLabel="Back to projects" /> : null}
        {!query.isPending && !query.error && !p ? <AppEmptyState title="Project not found" description={`There is no project with the ID ${id}.`} /> : null}
        {p ? <Workspace key={p.id} project={p} /> : null}
      </RequirePermission>
    </AppPageContainer>
  );
}
