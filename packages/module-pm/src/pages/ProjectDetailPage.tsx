import { useQuery } from "@tanstack/react-query";
import { AppBadge, AppErrorState, AppGrid, AppKeyValue, AppLoadingState, AppPageContainer, AppPageHeader, AppPanel, AppProgressBar, AppTable, FormatDataType, useUiTime } from "@techraq/ui-react";
import { api, RequirePermission } from "@techraq-platform/platform";
import { useParams } from "react-router";
import { inr, statusMeta, type ProjectDetail } from "../model";

export function ProjectDetailPage() {
  const { id = "" } = useParams();
  const time = useUiTime();
  const project = useQuery({ queryKey: ["pm-project", id], queryFn: ({ signal }) => api.get<ProjectDetail>(`/pm/projects/${id}`, signal) });

  return (
    <RequirePermission permission="pm.projects.read">
      {project.isPending ? (
        <AppLoadingState label="Loading project" />
      ) : project.isError ? (
        <AppPageContainer>
          <AppErrorState error={project.error} onRetry={() => void project.refetch()} backHref="/pm/projects" backLabel="Back to projects" />
        </AppPageContainer>
      ) : (
        <AppPageContainer width="wide">
          <AppPageHeader
            title={project.data.name}
            backHref="/pm/projects"
            backLabel="Projects"
            subtitle={`${project.data.code} · ${project.data.client}`}
            status={<AppBadge tone={statusMeta[project.data.status].tone}>{statusMeta[project.data.status].label}</AppBadge>}
          />
          <AppGrid columns={{ base: 1, lg: 2 }}>
            <AppPanel title="Overview">
              <AppKeyValue
                items={[
                  { label: "Owner", value: project.data.owner },
                  { label: "Start", value: time.formatData(FormatDataType.Date, project.data.startDate) },
                  { label: "Due", value: time.formatData(FormatDataType.Date, project.data.dueDate) },
                  { label: "Budget", value: inr(project.data.budget) },
                  { label: "Spent", value: inr(project.data.spent) },
                  { label: "Description", value: project.data.description },
                ]}
              />
              <AppProgressBar label="Progress" value={project.data.progress} valueText={`${project.data.progress}%`} />
            </AppPanel>
            <AppPanel title="Team" flush>
              <AppTable
                id="project-members"
                label="Team"
                hideCaption
                columns={[
                  { id: "fullName", header: "Name", accessorKey: "fullName" },
                  { id: "role", header: "Role", accessorKey: "role" },
                ]}
                data={project.data.members}
                getRowId={(m) => m.employeeId}
                enablePagination={false}
              />
            </AppPanel>
          </AppGrid>
        </AppPageContainer>
      )}
    </RequirePermission>
  );
}
