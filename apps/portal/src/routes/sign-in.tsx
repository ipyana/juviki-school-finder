import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";

import { Crest } from "@/components/Crest";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";
import { useLang } from "@/lib/i18n";
import { staffSessionQuery } from "@/lib/queries";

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
    const { error: err } = await authClient.signIn.email({ email, password });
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
    await queryClient.invalidateQueries({ queryKey: ["staff"] });
    navigate({ to: "/dashboard" });
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-secondary px-5 py-10 text-foreground">
      <div className="w-full max-w-md">
        <div className="mb-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Crest className="size-10" />
            <span className="font-display text-xl font-semibold">JUVIKI Portal</span>
          </div>
          <LanguageSwitch />
        </div>
        <div className="rounded-2xl border border-border bg-card p-7 shadow-sm">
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
          <p className="mt-5 text-sm text-muted-foreground">
            {tr({
              en: "Accounts are created by the school group's super admin.",
              sw: "Akaunti hufunguliwa na msimamizi mkuu wa shule.",
            })}
          </p>
        </div>
      </div>
    </div>
  );
}
