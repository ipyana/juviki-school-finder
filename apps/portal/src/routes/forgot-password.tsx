import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";

import { AuthFrame } from "@/components/AuthFrame";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";
import { canEmail } from "@/lib/email.functions";
import { useLang } from "@/lib/i18n";

export const Route = createFileRoute("/forgot-password")({
  ssr: false,
  head: () => ({ meta: [{ title: "Forgot password | JUVIKI Portal" }] }),
  loader: () => canEmail(),
  component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
  const { tr } = useLang();
  const emailWorks = Route.useLoaderData();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error: err } = await authClient.requestPasswordReset({ email: email.trim() });
    setBusy(false);
    if (!err) setSent(true);
    else if (err.status === 429)
      setError(
        tr({
          en: "Too many tries. Wait 15 minutes, then try again.",
          sw: "Umejaribu mara nyingi. Subiri dakika 15, kisha jaribu tena.",
        }),
      );
    else
      setError(
        tr({
          en: "That didn't work. Check the email address and try again.",
          sw: "Imeshindikana. Hakiki barua pepe na ujaribu tena.",
        }),
      );
  }

  const back = (
    <Link to="/sign-in" className="mt-5 inline-block text-sm font-semibold text-primary underline">
      {tr({ en: "Back to sign in", sw: "Rudi kuingia" })}
    </Link>
  );

  if (!emailWorks) {
    return (
      <AuthFrame>
        <h1 className="text-2xl font-semibold">
          {tr({ en: "Forgot your password?", sw: "Umesahau nenosiri?" })}
        </h1>
        <p className="mt-3 text-muted-foreground">
          {tr({
            en: "The portal can't send email yet. Ask a super admin to help you sign in.",
            sw: "Portal bado haiwezi kutuma barua pepe. Muombe msimamizi mkuu akusaidie kuingia.",
          })}
        </p>
        {back}
      </AuthFrame>
    );
  }

  if (sent) {
    return (
      <AuthFrame>
        <h1 className="text-2xl font-semibold">
          {tr({ en: "Check your email", sw: "Angalia barua pepe yako" })}
        </h1>
        <p role="status" className="mt-3 text-muted-foreground">
          {tr({
            en: `If ${email.trim()} has a portal account, a link to choose a new password is on its way. It works for 60 minutes. Look in spam too.`,
            sw: `Kama ${email.trim()} ina akaunti ya portal, kiungo cha kuchagua nenosiri jipya kinakuja. Kinafanya kazi kwa dakika 60. Angalia pia kwenye spam.`,
          })}
        </p>
        <p className="mt-3 text-sm text-muted-foreground">
          {tr({
            en: "Nothing after a few minutes? Ask a super admin.",
            sw: "Hakuna kitu baada ya dakika chache? Muulize msimamizi mkuu.",
          })}
        </p>
        {back}
      </AuthFrame>
    );
  }

  return (
    <AuthFrame>
      <h1 className="text-2xl font-semibold">
        {tr({ en: "Forgot your password?", sw: "Umesahau nenosiri?" })}
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {tr({
          en: "Enter your email and we'll send you a link to choose a new one.",
          sw: "Weka barua pepe yako, tutakutumia kiungo cha kuchagua jipya.",
        })}
      </p>
      <form onSubmit={submit} className="mt-5 space-y-4">
        <div className="space-y-2">
          <Label htmlFor="forgot-email">{tr({ en: "Email", sw: "Barua pepe" })}</Label>
          <Input
            id="forgot-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.currentTarget.value)}
          />
        </div>
        {error ? (
          <p role="alert" className="text-sm font-semibold text-destructive">
            {error}
          </p>
        ) : null}
        <Button type="submit" disabled={busy} className="w-full rounded-full">
          {tr({ en: "Send me a link", sw: "Nitumie kiungo" })}
        </Button>
      </form>
      {back}
    </AuthFrame>
  );
}
