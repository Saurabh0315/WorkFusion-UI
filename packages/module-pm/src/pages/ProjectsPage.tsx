import { AppPageContainer, AppPageHeader, AppSearchInput, AppSelect, AppStack } from "@techraq/ui-react";
import { RequirePermission, DataTable, usePagedQuery } from "@techraq-platform/platform";
import { useSearchParams } from "react-router";
import { projectColumns } from "../columns";
import { statusMeta, type ProjectListItem, type ProjectStatus } from "../model";

const statusOptions = (Object.keys(statusMeta) as ProjectStatus[]).map((s) => ({ value: s, label: statusMeta[s].label }));

export function ProjectsPage() {
  const [params, setParams] = useSearchParams();
  const status = params.get("status") ?? undefined;
  const paged = usePagedQuery<ProjectListItem>("pm-projects", "/pm/projects", { sort: { id: "dueDate", desc: false } }, { status });
  const { state, update } = paged;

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
          <DataTable<ProjectListItem>
            id="projects"
            label="Projects"
            itemName="projects"
            columns={projectColumns}
            paged={paged}
            getRowId={(p) => p.id}
            getRowLabel={(p) => p.name}
            getRowTone={(p) => (p.status === "Delayed" ? "bad" : p.status === "AtRisk" ? "warn" : undefined)}
            emptyState={{ title: "No projects match", description: "Try another search or status." }}
          />
        </AppStack>
      </RequirePermission>
    </AppPageContainer>
  );
}
