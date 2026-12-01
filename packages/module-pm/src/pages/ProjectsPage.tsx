import { AppPageContainer, AppPageHeader, AppPanel, AppSearchInput, AppSelect, AppStack, AppTable } from "@techraq/ui-react";
import { RequirePermission, usePagedQuery } from "@techraq-platform/platform";
import { useSearchParams } from "react-router";
import { projectColumns } from "../columns";
import { statusMeta, type ProjectListItem, type ProjectStatus } from "../model";

const statusOptions = (Object.keys(statusMeta) as ProjectStatus[]).map((s) => ({ value: s, label: statusMeta[s].label }));

export function ProjectsPage() {
  const [params, setParams] = useSearchParams();
  const status = params.get("status") ?? undefined;
  const { state, update, query, server } = usePagedQuery<ProjectListItem>("pm-projects", "/pm/projects", { sort: { id: "dueDate", desc: false } }, { status });

  return (
    <AppPageContainer width="wide">
      <AppPageHeader title="Projects" subtitle="Every project across clients, with owner, progress and spend." />
      <RequirePermission permission="pm.projects.read">
        <AppStack gap="md">
          <AppStack direction="row" gap="md" align="end" wrap>
            <AppSearchInput label="Search projects" placeholder="Name, code or client" defaultValue={state.search} onSearch={(search) => update({ search, page: 1 })} width="md" />
            <AppSelect
              label="Status"
              options={statusOptions}
              value={status ?? null}
              placeholder="All statuses"
              clearable
              width="sm"
              onValueChange={(value) => {
                const next = new URLSearchParams(params);
                if (value) next.set("status", value);
                else next.delete("status");
                next.delete("page");
                setParams(next, { replace: true });
              }}
            />
          </AppStack>
          <AppPanel flush>
            <AppTable<ProjectListItem>
              id="projects"
              label="Projects"
              hideCaption
              columns={projectColumns}
              data={query.data?.items ?? []}
              getRowId={(p) => p.id}
              getRowLabel={(p) => p.name}
              getRowTone={(p) => (p.status === "Delayed" ? "bad" : p.status === "AtRisk" ? "warn" : undefined)}
              loading={query.isPending}
              error={query.error}
              onRetry={() => void query.refetch()}
              emptyState={{ title: "No projects match", description: "Try another search or status." }}
              server={server}
            />
          </AppPanel>
        </AppStack>
      </RequirePermission>
    </AppPageContainer>
  );
}
