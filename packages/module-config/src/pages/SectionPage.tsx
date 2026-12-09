import { AppEmptyState, AppPageContainer, AppPageHeader } from "@techraq/ui-react";
import { RequirePermission } from "@techraq-platform/platform";

/** A settings section that is not built yet: a titled page with a short note, reached from a Settings card. */
export function SectionPage({ title }: { title: string }) {
  return (
    <AppPageContainer>
      <AppPageHeader title={title} backHref="/config/settings" backLabel="Back to settings" />
      <RequirePermission permission="config.settings.read">
        <AppEmptyState title={`${title} is coming soon`} description="This section is not available yet." />
      </RequirePermission>
    </AppPageContainer>
  );
}
