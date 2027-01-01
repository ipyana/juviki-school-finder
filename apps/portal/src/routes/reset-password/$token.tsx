import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";

import { AuthFrame } from "@/components/AuthFrame";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";
import { useLang } from "@/lib/i18n";

export const Route = createFileRoute("/reset-password/$token")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Choose a new password | JUVIKI Portal" },
      { name: "referrer", content: "no-referrer" },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const { tr } = useLang();
  const { token } = Route.useParams();
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [busy, setBusy] = useState(false);
  const [state, setState] = useState<"form" | "done" | "bad-link">("form");
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (password.length < 8) {
      setError(tr({ en: "Use at least 8 characters.", sw: "Tumia herufi 8 au zaidi." }));
      return;
    }
    if (password !== repeat) {
      setError(tr({ en: "The passwords don't match.", sw: "Nywila hazifanani." }));
      return;
    }
    setBusy(true);
    setError(null);
    const { error: err } = await authClient.resetPassword({ newPassword: password, token });
    setBusy(false);
    if (!err) setState("done");
    else if (err.code === "INVALID_TOKEN") setState("bad-link");
    else
      setError(
        tr({
          en: "The password could not be saved. Try again shortly.",
          sw: "Nenosiri halikuhifadhiwa. Jaribu tena baadaye.",
        }),
      );
  }

  if (state === "bad-link") {
    return (
      <AuthFrame>
        <h1 className="text-2xl font-semibold">
          {tr({ en: "This link doesn't work", sw: "Kiungo hiki hakifanyi kazi" })}
        </h1>
        <p className="mt-3 text-muted-foreground">
          {tr({
            en: "It has been used already or has expired.",
            sw: "Kimeshatumika au muda wake umeisha.",
          })}
        </p>
        <Button asChild className="mt-5 w-full rounded-full">
          <Link to="/forgot-password">{tr({ en: "Get a new link", sw: "Pata kiungo kipya" })}</Link>
        </Button>
      </AuthFrame>
    );
  }

  if (state === "done") {
    return (
      <AuthFrame>
        <h1 className="text-2xl font-semibold">
          {tr({ en: "Password changed", sw: "Nenosiri limebadilishwa" })}
        </h1>
        <p role="status" className="mt-3 text-muted-foreground">
          {tr({
            en: "You have been signed out everywhere. Sign in with your new password.",
            sw: "Umeondolewa kwenye vifaa vyote. Ingia kwa nenosiri lako jipya.",
          })}
        </p>
        <Button asChild className="mt-5 w-full rounded-full">
          <Link to="/sign-in">{tr({ en: "Sign in", sw: "Ingia" })}</Link>
        </Button>
      </AuthFrame>
    );
  }

  return (
    <AuthFrame>
      <h1 className="text-2xl font-semibold">
        {tr({ en: "Choose a new password", sw: "Chagua nenosiri jipya" })}
      </h1>
      <form onSubmit={submit} className="mt-5 space-y-4" noValidate>
        <div className="space-y-2">
          <Label htmlFor="reset-password">{tr({ en: "New password", sw: "Nenosiri jipya" })}</Label>
          <Input
            id="reset-password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.currentTarget.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="reset-repeat">
            {tr({ en: "Repeat the password", sw: "Rudia nenosiri" })}
          </Label>
          <Input
            id="reset-repeat"
            type="password"
            autoComplete="new-password"
            value={repeat}
            onChange={(e) => setRepeat(e.currentTarget.value)}
          />
        </div>
        {error ? (
          <p role="alert" className="text-sm font-semibold text-destructive">
            {error}
          </p>
        ) : null}
        <Button type="submit" disabled={busy} className="w-full rounded-full">
          {tr({ en: "Save new password", sw: "Hifadhi nenosiri jipya" })}
        </Button>
      </form>
    </AuthFrame>
  );
}
