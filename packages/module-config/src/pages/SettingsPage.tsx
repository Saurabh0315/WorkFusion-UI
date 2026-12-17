import { AppGrid, AppLinkCard, AppPageContainer, AppPageHeader } from "@techraq/ui-react";
import { RequirePermission } from "@techraq-platform/platform";
import { FileClock, FolderTree, KeyRound, Layers, Mail, UserCog } from "lucide-react";

const sections = [
  { title: "Masters", description: "Reference data used across the modules.", href: "/config/masters", icon: <Layers aria-hidden="true" /> },
  { title: "Role Configuration", description: "Roles and the permissions each one holds.", href: "/infra/roles", icon: <KeyRound aria-hidden="true" /> },
  { title: "User Management", description: "Employees, their roles and access.", href: "/config/settings/users", icon: <UserCog aria-hidden="true" /> },
  { title: "Audit Logs", description: "Who changed what, and when.", href: "/config/audit-logs", icon: <FileClock aria-hidden="true" /> },
  { title: "Email Templates", description: "The messages the platform sends.", href: "/config/email-templates", icon: <Mail aria-hidden="true" /> },
  { title: "Category Management", description: "Categories for assets, requisitions and more.", href: "/config/categories", icon: <FolderTree aria-hidden="true" /> },
];

/** Config > Settings: the places where the platform is set up, one card each. */
export function SettingsPage() {
  return (
    <AppPageContainer width="wide">
      <AppPageHeader title="Settings" subtitle="Set up the platform: reference data, access, templates and audit." />
      <RequirePermission permission="config.settings.read">
        <AppGrid columns={{ base: 1, md: 2, lg: 3 }} gap={4}>
          {sections.map((s) => (
            <AppLinkCard key={s.href} href={s.href} title={s.title} description={s.description} icon={s.icon} />
          ))}
        </AppGrid>
      </RequirePermission>
    </AppPageContainer>
  );
}
