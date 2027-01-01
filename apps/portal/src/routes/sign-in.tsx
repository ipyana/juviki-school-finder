import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";

import { AuthFrame } from "@/components/AuthFrame";
import { TwoStepCode } from "@/components/TwoStepCode";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";
import { useLang } from "@/lib/i18n";
import { staffSessionQuery } from "@/lib/queries";
import { requestCode, type CodeEmail } from "@/lib/two-step";

export const Route = createFileRoute("/sign-in")({
  // Client-only: the session lives in the browser, so only the browser can tell who is signed in.
  ssr: false,
  beforeLoad: async ({ context }) => {
    const session = await context.queryClient.fetchQuery({ ...staffSessionQuery, staleTime: 0 });
    if (session) throw redirect({ to: "/dashboard" });
  },
  head: () => ({
    meta: [
      { title: "Sign in | JUVIKI Portal" },
      { name: "description", content: "Sign in for JUVIKI Schools staff." },
    ],
  }),
  component: Auth,
});

function Auth() {
  const { tr } = useLang();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** Set once the password was right and a code is needed too. */
  const [second, setSecond] = useState<{ email: string; codeEmail: CodeEmail } | null>(null);

  // Leaves the first page alone when the person went back to it meanwhile.
  const showCodeEmail = (codeEmail: CodeEmail) => setSecond((s) => s && { ...s, codeEmail });

  async function enter() {
    await queryClient.invalidateQueries({ queryKey: ["staff"] });
    await navigate({ to: "/dashboard" });
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const email = String(fd.get("email") ?? "").trim();
    const password = String(fd.get("password") ?? "");
    if (!email || password.length < 8) {
      setError(
        tr({
          en: "Enter your email and a password of at least 8 characters.",
          sw: "Weka barua pepe na nenosiri la angalau herufi 8.",
        }),
      );
      return;
    }
    setBusy(true);
    setError(null);
    const { data, error: err } = await authClient.signIn.email({ email, password });
    setBusy(false);
    if (err) {
      setError(
        tr({
          en: "The email or password is not correct.",
          sw: "Barua pepe au nenosiri si sahihi.",
        }),
      );
      return;
    }
    if (data && "twoFactorRedirect" in data) {
      setSecond({ email, codeEmail: "sending" });
      showCodeEmail(await requestCode());
      return;
    }
    await enter();
  }

  if (second)
    return (
      <AuthFrame>
        <TwoStepCode
          {...second}
          onCodeEmail={showCodeEmail}
          onDone={enter}
          onRestart={() => setSecond(null)}
        />
      </AuthFrame>
    );

  return (
    <AuthFrame>
      <h1 className="text-2xl font-semibold">
        {tr({ en: "Sign in to the portal", sw: "Ingia kwenye mfumo" })}
      </h1>
      <form onSubmit={onSubmit} noValidate className="mt-5 space-y-4">
        <div className="space-y-2">
          <Label htmlFor="auth-email">{tr({ en: "Email", sw: "Barua pepe" })}</Label>
          <Input id="auth-email" name="email" type="email" autoComplete="email" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="auth-password">{tr({ en: "Password", sw: "Nenosiri" })}</Label>
          <Input
            id="auth-password"
            name="password"
            type="password"
            autoComplete="current-password"
          />
        </div>
        {error ? (
          <p role="alert" className="text-sm font-semibold text-destructive">
            {error}
          </p>
        ) : null}
        <Button type="submit" disabled={busy} className="w-full rounded-full">
          {tr({ en: "Sign in", sw: "Ingia" })}
        </Button>
      </form>
      <Link
        to="/forgot-password"
        className="mt-4 inline-block text-sm font-semibold text-primary underline"
      >
        {tr({ en: "Forgot your password?", sw: "Umesahau nenosiri?" })}
      </Link>
      <p className="mt-3 text-sm text-muted-foreground">
        {tr({
          en: "No account? Ask your school admin to invite you.",
          sw: "Huna akaunti? Muombe msimamizi wa shule akualike.",
        })}
      </p>
    </AuthFrame>
  );
}
