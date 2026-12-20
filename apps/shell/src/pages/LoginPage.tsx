import { AppAlert, AppButton, AppCheckbox, AppDivider, AppForm, AppFormField, AppHeading, AppLink, AppPasswordInput, AppStack, AppText, AppTextBox, useAppForm } from "@techraq/ui-react";
import { Briefcase, FolderKanban, Grid2x2, Layers, LayoutGrid, ShieldCheck, Server } from "lucide-react";
import type { ReactNode } from "react";
import { z } from "zod";
import { useAuthSession } from "../layout/session";

const schema = z.object({
  email: z.email("Work email: enter an address like name@techraq.com."),
  password: z.string().min(1, "Password: enter your password."),
  keepSignedIn: z.boolean(),
});
type Values = z.infer<typeof schema>;

interface Workspace {
  id: string;
  title: string;
  description: string;
  icon: ReactNode;
  /** A solid status/series token, so the tile follows the theme. */
  tone: string;
}

const workspaces: Workspace[] = [
  { id: "infra", title: "Infra Portal", description: "Assets, servers & IT service requests", icon: <Server aria-hidden="true" />, tone: "bg-(--tr-info-solid)" },
  { id: "jobs", title: "Job Openings", description: "Jobs, candidates & interview pipeline", icon: <Briefcase aria-hidden="true" />, tone: "bg-(--tr-chart-2)" },
  { id: "pm", title: "Project Management", description: "Projects, tasks, milestones & timesheets", icon: <FolderKanban aria-hidden="true" />, tone: "bg-(--tr-warn-solid)" },
  { id: "rm", title: "Resource Management", description: "Allocation, utilisation & skills", icon: <Layers aria-hidden="true" />, tone: "bg-(--tr-ok-solid)" },
  { id: "reports", title: "Reports & Analytics", description: "Utilisation, SLA, hiring & project reports", icon: <ShieldCheck aria-hidden="true" />, tone: "bg-(--tr-bad-solid)" },
];

/** Left half: what the platform covers. Plain markup on the navigation tokens (nav-bg, nav-text). */
function Showcase() {
  return (
    <section aria-labelledby="login-pitch" className="hidden min-h-0 flex-col justify-between gap-4 overflow-hidden bg-(--tr-nav-bg) px-12 py-8 text-(--tr-nav-text) lg:flex">
      <div className="flex min-h-0 flex-col gap-5">
        <div className="flex flex-col leading-tight">
          <span className="flex items-center gap-2 text-heading font-semibold">
            <LayoutGrid aria-hidden="true" />
            TechRAQ
          </span>
          <span className="text-xs font-semibold tracking-widest text-(--tr-primary-text)">ONE PLATFORM</span>
          <span className="text-xs font-semibold tracking-widest text-(--tr-primary-text)">POWERING INTELLIGENT OPERATIONS</span>
        </div>

        <div className="flex flex-col gap-3">
          <h1 id="login-pitch" className="text-display font-semibold">
            One login for everything you run at TechRAQ.
          </h1>
          <p className="max-w-xl text-(--tr-nav-text-muted)">Infrastructure, hiring, projects, people and access — unified under one roof with role-based workspaces.</p>
        </div>

        <ul className="flex flex-col gap-2">
          {workspaces.map((w) => (
            <li key={w.id} className="flex items-center gap-4 rounded-lg bg-(--tr-nav-text)/8 px-4 py-2.5">
              <span className={`flex size-10 shrink-0 items-center justify-center rounded-md text-(--tr-on-primary) ${w.tone}`}>{w.icon}</span>
              <span className="flex flex-col">
                <span className="font-semibold">{w.title}</span>
                <span className="text-sm text-(--tr-nav-text-muted)">{w.description}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
      <p className="text-xs text-(--tr-nav-text-muted)">© 2026 TechRAQ Info Solutions Pvt Ltd · Internal use only</p>
    </section>
  );
}

const entraSchema = z.object({
  email: z.email("Work email: enter an address like name@company.com."),
});
type EntraValues = z.infer<typeof entraSchema>;

/**
 * Entra mode: one sign-in for every company. The email's domain picks the company (its Microsoft tenant and app);
 * Microsoft then asks for the password. Errors: an unknown domain shows on the field; a refused WorkFusion access
 * (inactive, not registered ...) comes back from the API and is shown above the form.
 */
function EntraSignIn() {
  const session = useAuthSession();

  const form = useAppForm<EntraValues>({
    id: "entra-login",
    schema: entraSchema,
    defaultValues: { email: "" },
    // Redirects to the company's Microsoft sign-in; throws (shown on the form) when the domain is unknown.
    onSubmit: async ({ email }) => {
      await session.signIn(email);
    },
  });

  return (
    <AppStack gap="lg">
      <AppStack gap="sm">
        <AppHeading level={2} size="display">
          Welcome back
        </AppHeading>
        <AppText variant="muted">Enter your work email. You then sign in with your company's Microsoft account.</AppText>
      </AppStack>

      {session.error && (
        <AppAlert tone="error" title="You can't sign in to WorkFusion" live>
          {session.error}
        </AppAlert>
      )}

      <AppForm form={form} layout="vertical" hideActions>
        <AppFormField size={12}>
          <AppTextBox {...form.field.text("email")} inputType="email" label="Work email" autoComplete="username" placeholder="name@company.com" required />
        </AppFormField>
      </AppForm>

      <AppButton type="submit" form="entra-login" fullWidth startIcon={<Grid2x2 aria-hidden="true" />} loading={form.isSubmitting}>
        Continue with Microsoft
      </AppButton>

      <AppAlert tone="info">Access is role-based. Your workspace opens according to the role assigned by IT.</AppAlert>
    </AppStack>
  );
}

/** The sign-in screen: shown by the shell for every address while the user is signed out. */
export function LoginPage() {
  const session = useAuthSession();

  if (session.mode === "entra") {
    return (
      <div className="grid h-dvh bg-background lg:grid-cols-[5fr_7fr] lg:overflow-hidden">
        <Showcase />
        <main className="flex items-center justify-center overflow-y-auto p-8">
          <div className="w-full max-w-lg">
            <EntraSignIn />
          </div>
        </main>
      </div>
    );
  }

  return <DevSignIn />;
}

/** Development mode: the mock sign-in (no Entra). */
function DevSignIn() {
  const session = useAuthSession();

  const form = useAppForm<Values>({
    id: "login",
    schema,
    defaultValues: { email: "", password: "", keepSignedIn: true },
    // Mock sign-in: the API has no credentials endpoint yet. A real call goes here and throws the problem on failure.
    onSubmit: async () => {
      await session.signIn();
    },
  });

  return (
    <div className="grid h-dvh bg-background lg:grid-cols-[5fr_7fr] lg:overflow-hidden">
      <Showcase />
      <main className="flex items-center justify-center overflow-y-auto p-8">
        <div className="w-full max-w-lg">
          <AppStack gap="lg">
            <AppStack gap="sm">
              <AppHeading level={2} size="display">
                Welcome back
              </AppHeading>
              <AppText variant="muted">Sign in with your TechRAQ account to continue.</AppText>
            </AppStack>

            <AppButton variant="outline" fullWidth startIcon={<Grid2x2 aria-hidden="true" />} onClick={() => void session.signIn()}>
              Continue with Microsoft 365
            </AppButton>

            <div className="flex items-center gap-3">
              <div className="flex-1">
                <AppDivider decorative />
              </div>
              <AppText variant="muted">or sign in with email</AppText>
              <div className="flex-1">
                <AppDivider decorative />
              </div>
            </div>

            <AppForm form={form} layout="vertical" hideActions>
              <AppFormField size={12}>
                <AppTextBox {...form.field.text("email")} inputType="email" label="Work email" autoComplete="username" placeholder="name@techraq.com" required />
              </AppFormField>
              <AppFormField size={12}>
                <AppPasswordInput {...form.field.text("password")} label="Password" autoComplete="current-password" required />
              </AppFormField>
              <AppFormField size={12}>
                <AppStack direction="row" justify="between" align="center">
                  <AppCheckbox {...form.field.checkbox("keepSignedIn")} label="Keep me signed in" />
                  <AppLink href="/forgot-password">Forgot password?</AppLink>
                </AppStack>
              </AppFormField>
            </AppForm>

            <AppButton type="submit" form="login" fullWidth loading={form.isSubmitting}>
              Sign in
            </AppButton>

            <AppAlert tone="info">Access is role-based. Your workspace opens according to the role assigned by IT.</AppAlert>
          </AppStack>
        </div>
      </main>
    </div>
  );
}
