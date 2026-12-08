import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";

import { Crest } from "@/components/site/Crest";
import { FormField } from "@/components/site/FormField";
import { LanguageSwitch } from "@/components/site/LanguageSwitch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";

export const Route = createFileRoute("/auth")({
  // Client-only: the session lives in the browser, so only the browser can tell who is signed in.
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (data.user) throw redirect({ to: "/staff" });
  },
  head: () => ({
    meta: [
      { title: "Staff sign in | JUVIKI Schools" },
      { name: "description", content: "Sign in for JUVIKI Schools staff." },
      { property: "og:title", content: "Staff sign in | JUVIKI Schools" },
      { property: "og:description", content: "Sign in for JUVIKI Schools staff." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Auth,
});

function Auth() {
  const { tr } = useLang();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checkEmail, setCheckEmail] = useState(false);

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
    if (mode === "signin") {
      const { error: err } = await supabase.auth.signInWithPassword({ email, password });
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
      navigate({ to: "/staff" });
    } else {
      const { data, error: err } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: `${window.location.origin}/auth` },
      });
      setBusy(false);
      if (err) {
        setError(
          tr({
            en: "We could not create the account. Please try again.",
            sw: "Hatukuweza kufungua akaunti. Tafadhali jaribu tena.",
          }),
        );
        return;
      }
      if (data.session) navigate({ to: "/staff" });
      else setCheckEmail(true);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-secondary px-5 py-10 text-foreground">
      <div className="w-full max-w-md">
        <div className="mb-6 flex items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-3">
            <Crest className="size-10" />
            <span className="font-display text-xl font-semibold">JUVIKI Schools</span>
          </Link>
          <LanguageSwitch />
        </div>
        <div className="rounded-2xl border border-border bg-card p-7 shadow-sm">
          <h1 className="text-2xl font-semibold">
            {mode === "signin"
              ? tr({ en: "Staff sign in", sw: "Kuingia kwa wafanyakazi" })
              : tr({ en: "Create staff account", sw: "Fungua akaunti ya mfanyakazi" })}
          </h1>
          {checkEmail ? (
            <p role="status" className="mt-4 text-muted-foreground">
              {tr({
                en: "Check your email and open the confirmation link, then sign in here.",
                sw: "Angalia barua pepe yako na ufungue kiungo cha uthibitisho, kisha ingia hapa.",
              })}
            </p>
          ) : (
            <form onSubmit={onSubmit} noValidate className="mt-5 space-y-4">
              <FormField id="auth-email" label={tr({ en: "Email", sw: "Barua pepe" })}>
                <Input id="auth-email" name="email" type="email" autoComplete="email" />
              </FormField>
              <FormField id="auth-password" label={tr({ en: "Password", sw: "Nenosiri" })}>
                <Input
                  id="auth-password"
                  name="password"
                  type="password"
                  autoComplete={mode === "signin" ? "current-password" : "new-password"}
                />
              </FormField>
              {error ? (
                <p role="alert" className="text-sm font-semibold text-destructive">
                  {error}
                </p>
              ) : null}
              <Button type="submit" disabled={busy} className="w-full rounded-full">
                {mode === "signin"
                  ? tr({ en: "Sign in", sw: "Ingia" })
                  : tr({ en: "Create account", sw: "Fungua akaunti" })}
              </Button>
            </form>
          )}
          <button
            type="button"
            onClick={() => {
              setMode(mode === "signin" ? "signup" : "signin");
              setCheckEmail(false);
              setError(null);
            }}
            className="mt-5 cursor-pointer text-sm font-bold text-primary underline underline-offset-4"
          >
            {mode === "signin"
              ? tr({
                  en: "First time? Create the staff account",
                  sw: "Mara ya kwanza? Fungua akaunti ya mfanyakazi",
                })
              : tr({ en: "Already have an account? Sign in", sw: "Una akaunti tayari? Ingia" })}
          </button>
        </div>
      </div>
    </div>
  );
}
