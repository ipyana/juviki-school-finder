import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { ROLE_NAMES } from "@juviki/core/roles";

import { Crest } from "@/components/Crest";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";
import { schoolName } from "@/lib/format";
import { useLang } from "@/lib/i18n";
import { acceptInvitation, getInvitation } from "@/lib/users.functions";

export const Route = createFileRoute("/invite/$token")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Join the portal | JUVIKI Portal" },
      { name: "referrer", content: "no-referrer" },
    ],
  }),
  loader: ({ params }) => getInvitation({ data: { token: params.token } }).catch(() => null),
  component: InvitePage,
});

function Frame({ children }: { children: React.ReactNode }) {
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
        <div className="rounded-2xl border border-border bg-card p-7 shadow-sm">{children}</div>
      </div>
    </div>
  );
}

function InvitePage() {
  const { tr } = useLang();
  const invitation = Route.useLoaderData();
  const { token } = Route.useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [name, setName] = useState(invitation?.name ?? "");
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<"signed-in" | "existing" | null>(null);

  if (!invitation) {
    return (
      <Frame>
        <h1 className="text-2xl font-semibold">
          {tr({ en: "This link doesn't work", sw: "Kiungo hiki hakifanyi kazi" })}
        </h1>
        <p className="mt-3 text-muted-foreground">
          {tr({
            en: "It has been used already or has expired. Ask your school admin for a new invitation.",
            sw: "Kimeshatumika au muda wake umeisha. Muombe msimamizi wa shule mwaliko mpya.",
          })}
        </p>
        <Link to="/sign-in" className="mt-5 inline-block font-semibold text-primary underline">
          {tr({ en: "Go to sign in", sw: "Nenda kuingia" })}
        </Link>
      </Frame>
    );
  }

  const place = invitation.school
    ? schoolName(invitation.school)
    : tr({ en: "all schools", sw: "shule zote" });

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!invitation) return;
    if (!invitation.hasAccount) {
      if (password.length < 8) {
        setError(tr({ en: "Use at least 8 characters.", sw: "Tumia herufi 8 au zaidi." }));
        return;
      }
      if (password !== repeat) {
        setError(tr({ en: "The passwords don't match.", sw: "Nywila hazifanani." }));
        return;
      }
    }
    setBusy(true);
    setError(null);
    const result = await acceptInvitation({
      // An existing account keeps its password; the field is only filled for new accounts.
      data: { token, name, password: invitation.hasAccount ? "unused-existing-account" : password },
    }).catch(() => null);
    if (!result?.ok) {
      setBusy(false);
      setError(
        tr({
          en: "The invitation could not be accepted. Ask for a new one.",
          sw: "Mwaliko umeshindikana. Omba mpya.",
        }),
      );
      return;
    }
    if (result.hadAccount) {
      setBusy(false);
      setDone("existing");
      return;
    }
    const { error: signInError } = await authClient.signIn.email({
      email: invitation.email,
      password,
    });
    setBusy(false);
    if (signInError) {
      setDone("existing");
      return;
    }
    await queryClient.invalidateQueries({ queryKey: ["staff"] });
    setDone("signed-in");
    navigate({ to: "/dashboard" });
  }

  if (done === "existing") {
    return (
      <Frame>
        <h1 className="text-2xl font-semibold">{tr({ en: "You're in", sw: "Umekubaliwa" })}</h1>
        <p className="mt-3 text-muted-foreground">
          {tr({
            en: `The new role has been added to ${invitation.email}. Sign in with your password.`,
            sw: `Jukumu jipya limeongezwa kwa ${invitation.email}. Ingia kwa nenosiri lako.`,
          })}
        </p>
        <Button asChild className="mt-5 w-full rounded-full">
          <Link to="/sign-in">{tr({ en: "Sign in", sw: "Ingia" })}</Link>
        </Button>
      </Frame>
    );
  }

  return (
    <Frame>
      <h1 className="text-2xl font-semibold">
        {tr({ en: "Join the JUVIKI portal", sw: "Jiunge na mfumo wa JUVIKI" })}
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {tr({
          en: `You're invited as ${ROLE_NAMES[invitation.role].en.toLowerCase()} for ${place}.`,
          sw: `Umealikwa kama ${ROLE_NAMES[invitation.role].sw.toLowerCase()} kwa ${place}.`,
        })}
      </p>
      <form onSubmit={submit} className="mt-5 space-y-4" noValidate>
        <div className="space-y-2">
          <Label htmlFor="inv-email">{tr({ en: "Email", sw: "Barua pepe" })}</Label>
          <Input id="inv-email" value={invitation.email} readOnly disabled />
        </div>
        {invitation.hasAccount ? (
          <p className="rounded-lg bg-secondary p-3 text-sm">
            {tr({
              en: "This email already has a portal account. Accept to add the role, then sign in with your usual password.",
              sw: "Barua pepe hii tayari ina akaunti. Kubali kuongeza jukumu, kisha ingia kwa nenosiri lako.",
            })}
          </p>
        ) : (
          <>
            <div className="space-y-2">
              <Label htmlFor="inv-name">{tr({ en: "Full name", sw: "Jina kamili" })}</Label>
              <Input
                id="inv-name"
                value={name}
                onChange={(e) => setName(e.currentTarget.value)}
                autoComplete="name"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="inv-password">
                {tr({ en: "Choose a password", sw: "Chagua nenosiri" })}
              </Label>
              <Input
                id="inv-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.currentTarget.value)}
                autoComplete="new-password"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="inv-repeat">
                {tr({ en: "Repeat the password", sw: "Rudia nenosiri" })}
              </Label>
              <Input
                id="inv-repeat"
                type="password"
                value={repeat}
                onChange={(e) => setRepeat(e.currentTarget.value)}
                autoComplete="new-password"
              />
            </div>
          </>
        )}
        {error ? (
          <p role="alert" className="text-sm font-semibold text-destructive">
            {error}
          </p>
        ) : null}
        <Button type="submit" disabled={busy} className="w-full rounded-full">
          {invitation.hasAccount
            ? tr({ en: "Accept invitation", sw: "Kubali mwaliko" })
            : tr({ en: "Create my account", sw: "Fungua akaunti yangu" })}
        </Button>
      </form>
    </Frame>
  );
}
