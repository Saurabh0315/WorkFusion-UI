import { AppButton, AppEmptyState, AppPageContainer, AppPageHeader } from "@techraq/ui-react";

export function NotFoundPage() {
  return (
    <AppPageContainer>
      <AppPageHeader title="Page not found" />
      <AppEmptyState title="This address doesn't match a page" description="It may be mistyped, or the page has moved." action={<AppButton href="/">Go home</AppButton>} />
    </AppPageContainer>
  );
}
