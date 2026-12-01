import { useQuery } from "@tanstack/react-query";
import { AppButton, AppDonutChart, AppGrid, AppGridItem, AppPageContainer, AppPageHeader, AppPanel, AppStack, AppStatTile, AppTable, statTarget } from "@techraq/ui-react";
import { api, RequirePermission, useMe } from "@techraq-platform/platform";
import { projectColumns } from "../columns";
import { inr, statusMeta, type DashboardSummary } from "../model";

export function DashboardPage() {
  const me = useMe();
  const summary = useQuery({ queryKey: ["pm-dashboard"], queryFn: ({ signal }) => api.get<DashboardSummary>("/pm/dashboard", signal) });
  const data = summary.data;
  const loading = summary.isPending;
  const usedPercent = data && data.budget > 0 ? Math.round((data.spent / data.budget) * 100) : 0;

  return (
    <AppPageContainer width="wide">
      <AppPageHeader
        title="Project dashboard"
        size="display"
        subtitle={`Welcome, ${me.displayName}. Portfolio health across active projects.`}
        actions={<AppButton href="/pm/projects" variant="outline">All projects</AppButton>}
      />
      <RequirePermission permission="pm.projects.read">
        <AppStack gap="lg">
          <AppGrid columns={{ base: 1, md: 2, xl: 4 }}>
            <AppStatTile label="Active projects" value={data?.activeProjects ?? 0} loading={loading} error={summary.error} onRetry={() => void summary.refetch()} href="/pm/projects" />
            <AppStatTile label="Open work items" value={data?.openWorkItems ?? 0} loading={loading} />
            <AppStatTile
              label="Overdue work items"
              value={data?.overdueWorkItems ?? 0}
              loading={loading}
              variant={data && data.overdueWorkItems > 0 ? "warn" : "default"}
              note={data && data.overdueWorkItems > 0 ? "Past their due date and not done" : "Nothing overdue"}
            />
            <AppStatTile
              label="Budget used"
              value={data ? inr(data.spent) : "–"}
              note={data ? `of ${inr(data.budget)} on active projects (${usedPercent}%)` : undefined}
              loading={loading}
              target={data ? statTarget({ value: usedPercent, target: 100 }) : undefined}
            />
          </AppGrid>
          <AppGrid columns={{ base: 1, lg: 12 }}>
            <AppGridItem span={{ base: 1, lg: 4 }}>
              <AppPanel title="Projects by status" fill>
                <AppDonutChart
                  title="Projects by status"
                  hideTitle
                  loading={loading}
                  error={summary.error}
                  segments={(data?.byStatus ?? []).map((s) => ({
                    id: s.status,
                    label: statusMeta[s.status].label,
                    value: s.count,
                    tone: statusMeta[s.status].tone === "ok" ? "ok" : statusMeta[s.status].tone === "warn" ? "warn" : statusMeta[s.status].tone === "bad" ? "bad" : statusMeta[s.status].tone === "info" ? "series1" : "mute",
                  }))}
                />
              </AppPanel>
            </AppGridItem>
            <AppGridItem span={{ base: 1, lg: 8 }}>
              <AppPanel title="Due next" subtitle="The five active projects with the nearest due date" flush fill>
                <AppTable
                  id="due-soon"
                  label="Projects due next"
                  hideCaption
                  columns={projectColumns}
                  data={data?.dueSoon ?? []}
                  getRowId={(p) => p.id}
                  loading={loading}
                  error={summary.error}
                  enablePagination={false}
                  enableSorting={false}
                />
              </AppPanel>
            </AppGridItem>
          </AppGrid>
        </AppStack>
      </RequirePermission>
    </AppPageContainer>
  );
}
