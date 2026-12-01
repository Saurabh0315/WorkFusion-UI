import { AppGrid, AppLinkCard, AppPageContainer, AppPageHeader } from "@techraq/ui-react";
import { useMe } from "@techraq-platform/platform";
import { modules } from "../modules";

export function HomePage() {
  const me = useMe();
  const available = modules.filter((m) => me.permissions.includes(m.requires));

  return (
    <AppPageContainer width="wide">
      <AppPageHeader title={`Welcome, ${me.displayName}`} size="display" subtitle="Your modules on the TechRaq Platform" />
      <AppGrid columns={{ base: 1, md: 2, xl: 3 }}>
        {available.map((m) => {
          const Icon = m.icon;
          return <AppLinkCard key={m.id} href={m.basePath} title={m.label} description={m.description} icon={<Icon aria-hidden="true" />} />;
        })}
      </AppGrid>
    </AppPageContainer>
  );
}
