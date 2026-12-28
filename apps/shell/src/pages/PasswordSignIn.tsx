import { AppButton, AppForm, AppFormField, AppPasswordInput, AppStack, AppTextBox, useAppForm } from "@techraq/ui-react";
import { z } from "zod";
import { passwordSignIn } from "../auth/passwordAuth";

// Email + password sign-in form (optional; see auth/passwordAuth.ts for how to remove it).
// The API's refusals come back as field errors and are shown under the field: "Email or password is incorrect.",
// "You are not part of the organisation ...", "Too many wrong passwords ..."; inactive / no role show above the form.

const schema = z.object({
  email: z.email("Work email: enter an address like name@techraq.com."),
  password: z.string().min(1, "Password: enter your password."),
});
type Values = z.infer<typeof schema>;

export function PasswordSignIn() {
  const form = useAppForm<Values>({
    id: "password-login",
    schema,
    defaultValues: { email: "", password: "" },
    onSubmit: async ({ email, password }) => {
      await passwordSignIn(email, password);
    },
  });

  return (
    <AppStack gap="md">
      <AppForm form={form} layout="vertical" hideActions>
        <AppFormField size={12}>
          <AppTextBox {...form.field.text("email")} inputType="email" label="Work email" autoComplete="username" placeholder="name@techraq.com" required />
        </AppFormField>
        <AppFormField size={12}>
          <AppPasswordInput {...form.field.text("password")} label="Password" autoComplete="current-password" required />
        </AppFormField>
      </AppForm>

      <AppButton type="submit" form="password-login" variant="outline" fullWidth loading={form.isSubmitting}>
        Sign in with email
      </AppButton>
    </AppStack>
  );
}
