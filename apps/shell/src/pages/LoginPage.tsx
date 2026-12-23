import { AppAlert, AppButton, AppCheckbox, AppDivider, AppForm, AppFormField, AppHeading, AppLink, AppPasswordInput, AppStack, AppText, AppTextBox, useAppForm } from "@techraq/ui-react";
import { Briefcase, FolderKanban, Grid2x2, Layers, LayoutGrid, ShieldCheck, Server } from "lucide-react";
import { apiGet } from "@techraq-platform/platform";
import { useEffect, useState, type ReactNode } from "react";
import type { SignInConfig } from "../auth/auth";
import { PasswordSignIn } from "./PasswordSignIn"; // PasswordLogin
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

/**
 * Entra mode: one "Sign in with Microsoft" button for every company (TechRAQ, ALTN). Microsoft asks for the work
 * account; the API then checks the person is a registered, active WorkFusion user. A refusal (inactive, not
 * registered ...) comes back from the API and is shown above the button.
 */
function EntraSignIn() {
  const session = useAuthSession();
  const [opening, setOpening] = useState(false);
  const [startError, setStartError] = useState<string>();

  // Redirects to Microsoft; only returns (with an error) when the sign-in could not start, e.g. the API is down.
  const signIn = async () => {
    setStartError(undefined);
    setOpening(true);
    try {
      await session.signIn();
    } catch (error) {
      setStartError(error instanceof Error ? error.message : "Microsoft sign-in could not start. Please try again.");
      setOpening(false);
    }
  };

  const error = startError ?? session.error;

  // Which ways in are switched on (API: EntraTenants / PasswordLogin:Enabled).
  const [options, setOptions] = useState<SignInConfig>();
  useEffect(() => {
    apiGet<SignInConfig>("/identity/signin-options").then(setOptions, () => setOptions(undefined));
  }, []);
  const microsoft = options === undefined || Boolean(options.clientId);
  const passwordLogin = options?.passwordLogin === true; // PasswordLogin

  return (
    <AppStack gap="lg">
      <AppStack gap="sm">
        <AppHeading level={2} size="display">
          Sign In
        </AppHeading>
        <AppText variant="muted">Sign in to your account to continue.</AppText>
      </AppStack>

      {error && (
        <AppAlert tone="error" title="You can't sign in to WorkFusion" live>
          {error}
        </AppAlert>
      )}

      {microsoft && (
        <AppButton fullWidth startIcon={<img src="/microsoft-logo.svg" alt="" aria-hidden="true" width={20} height={20} />} loading={opening} onClick={() => void signIn()}>
          Sign in with Microsoft
        </AppButton>
      )}

      {/* PasswordLogin: the optional email + password form (pages/PasswordSignIn.tsx). */}
      {passwordLogin && (
        <>
          {microsoft && (
            <div className="flex items-center gap-3">
              <div className="flex-1">
                <AppDivider decorative />
              </div>
              <AppText variant="muted">or sign in with email</AppText>
              <div className="flex-1">
                <AppDivider decorative />
              </div>
            </div>
          )}
          <PasswordSignIn />
        </>
      )}

      <AppAlert tone="info">Use your TechRAQ or ALTN work account. Your workspace opens according to the role assigned by IT.</AppAlert>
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

            <AppAlert tone="warning" title="Development sign-in">
              No Microsoft account or WorkFusion user is checked here: anyone gets in. For real Microsoft sign-in set
              VITE_AUTH_MODE=entra in apps/shell/.env.local and restart npm run dev.
            </AppAlert>

            <AppButton variant="outline" fullWidth startIcon={<Grid2x2 aria-hidden="true" />} onClick={() => void session.signIn()}>
              Continue (development, no Microsoft check)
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
