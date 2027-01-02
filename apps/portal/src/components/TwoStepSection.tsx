import { BACKUP_CODE_COUNT } from "@juviki/core/two-step";
import { Link, useBlocker, useRouter } from "@tanstack/react-router";
import { Copy, Download } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Field } from "@/components/data/fields";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { canEmail } from "@/lib/email.functions";
import { useLang, type Text } from "@/lib/i18n";
import type { StaffSession } from "@/lib/portal.functions";
import { CODE_PROBLEMS, requestCode, TRY_AGAIN, type CodeState } from "@/lib/two-step";

type Step =
  | { at: "idle" }
  | { at: "password"; to: "turn-on" | "turn-off" | "new-codes" }
  /** Codes are shown once: while turning it on (then an emailed code follows) or as a new set. */
  | { at: "codes"; codes: string[]; then: "email" | "done" }
  | { at: "email"; sent: CodeState["at"] };

const PASSWORD_STEPS: Record<"turn-on" | "turn-off" | "new-codes", { why: Text; button: Text }> = {
  "turn-on": {
    why: {
      en: "Step 1 of 3: type your password.",
      sw: "Hatua ya 1 kati ya 3: andika nenosiri lako.",
    },
    button: { en: "Continue", sw: "Endelea" },
  },
  "turn-off": {
    why: {
      en: "After this, your password alone is enough to sign in, and your backup codes stop working.",
      sw: "Baada ya hapa, nenosiri pekee litatosha kuingia, na namba zako za akiba zitaacha kufanya kazi.",
    },
    button: { en: "Turn off", sw: "Zima" },
  },
  "new-codes": {
    why: {
      en: "You get 10 new backup codes, and the old ones stop working.",
      sw: "Utapata namba mpya 10 za akiba, na za zamani zitaacha kufanya kazi.",
    },
    button: { en: "Make new codes", sw: "Tengeneza namba mpya" },
  },
};

const SEND_PROBLEMS: Partial<Record<CodeState["at"], Text>> = {
  failed: {
    en: "The code could not be emailed, so two-step sign-in is still off. Send a test under Providers › Email to see why.",
    sw: "Namba imeshindikana kutumwa, hivyo kuingia kwa hatua mbili bado kumezimwa. Tuma jaribio kwenye Watoa huduma › Barua pepe kuona sababu.",
  },
  "too-many": {
    en: "Too many codes were asked for. Use the last one you got, or wait 15 minutes.",
    sw: "Umeomba namba nyingi mno. Tumia ya mwisho uliyopata, au subiri dakika 15.",
  },
};

/** Turning two-step sign-in on and off, and its backup codes, on the account page. */
export function TwoStepSection({ session }: { session: StaffSession }) {
  const { tr } = useLang();
  const router = useRouter();
  const [step, setStep] = useState<Step>({ at: "idle" });
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [noEmail, setNoEmail] = useState(false);
  const { on, codesLeft, unfinished } = session.twoStep;

  // The codes look like the end of it, but it isn't on until the emailed code is typed.
  useBlocker({
    shouldBlockFn: () =>
      !window.confirm(
        tr({
          en: "Two-step sign-in is not on yet. Leave without finishing?",
          sw: "Kuingia kwa hatua mbili bado hakujawashwa. Uondoke bila kumaliza?",
        }),
      ),
    disabled: !(step.at === "email" || (step.at === "codes" && step.then === "email")),
    enableBeforeUnload: true,
  });

  function go(next: Step) {
    setStep(next);
    setPassword("");
    setCode("");
    setSaved(false);
    setError(null);
  }
  // The page gets the session from its route, which fetches it again.
  const refresh = () => router.invalidate();
  const explain = (e: { code?: string | undefined }) =>
    setError(tr(CODE_PROBLEMS[e.code ?? ""] ?? TRY_AGAIN));

  async function start() {
    setBusy(true);
    // A mail server that is set up can still fail; that shows when the code is sent.
    const ready = await canEmail().catch(() => false);
    setBusy(false);
    setNoEmail(!ready);
    if (ready) go({ at: "password", to: "turn-on" });
  }

  async function submitPassword(e: FormEvent) {
    e.preventDefault();
    if (step.at !== "password") return;
    setBusy(true);
    setError(null);
    if (step.to === "turn-off") {
      const { error: err } = await authClient.twoFactor.disable({ password });
      if (err) explain(err);
      else {
        await refresh();
        go({ at: "idle" });
        toast.success(
          tr({ en: "Two-step sign-in is off.", sw: "Kuingia kwa hatua mbili kumezimwa." }),
        );
      }
    } else if (step.to === "new-codes") {
      const { data, error: err } = await authClient.twoFactor.generateBackupCodes({ password });
      if (err) explain(err);
      else {
        await refresh();
        go({ at: "codes", codes: data.backupCodes, then: "done" });
      }
    } else {
      const { data, error: err } = await authClient.twoFactor.enable({ password });
      if (err) explain(err);
      else if ("backupCodes" in data)
        go({ at: "codes", codes: data.backupCodes ?? [], then: "email" });
    }
    setBusy(false);
  }

  async function sendCode() {
    go({ at: "email", sent: "sending" });
    const { at: sent } = await requestCode();
    // Unless it was cancelled meanwhile.
    setStep((s) => (s.at === "email" ? { at: "email", sent } : s));
  }

  async function turnOn(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error: err } = await authClient.twoFactor.verifyOtp({ code: code.replace(/\D/g, "") });
    setBusy(false);
    if (err) {
      // Here a new code is enough; there is no need to sign in again.
      explain(
        err.code === "TOO_MANY_ATTEMPTS_REQUEST_NEW_CODE" ? { code: "OTP_HAS_EXPIRED" } : err,
      );
      return;
    }
    await refresh();
    go({ at: "idle" });
    toast.success(
      tr({
        en: "Two-step sign-in is on. Other devices have been signed out.",
        sw: "Kuingia kwa hatua mbili kumewashwa. Vifaa vingine vimeondolewa.",
      }),
    );
  }

  const cancel = (
    <Button type="button" variant="outline" disabled={busy} onClick={() => go({ at: "idle" })}>
      {tr({ en: "Cancel", sw: "Ghairi" })}
    </Button>
  );
  const problem = error ? (
    <p role="alert" className="text-sm font-semibold text-destructive">
      {error}
    </p>
  ) : null;

  if (step.at === "password") {
    const words = PASSWORD_STEPS[step.to];
    return (
      <form onSubmit={submitPassword} className="space-y-4">
        <p className="text-sm">{tr(words.why)}</p>
        <Field
          id="two-step-password"
          type="password"
          autoComplete="current-password"
          label={tr({ en: "Current password", sw: "Nywila ya sasa" })}
          value={password}
          onChange={setPassword}
        />
        {problem}
        <div className="flex justify-end gap-2">
          {cancel}
          <Button type="submit" disabled={busy}>
            {tr(words.button)}
          </Button>
        </div>
      </form>
    );
  }

  if (step.at === "codes") {
    const text = `JUVIKI Portal backup codes (${session.email})\nEach code works once.\n\n${step.codes.join("\n")}\n`;
    return (
      <div className="space-y-4">
        {step.then === "email" ? (
          <p className="text-sm font-semibold">
            {tr({
              en: "Step 2 of 3: save your backup codes. Two-step sign-in is not on yet.",
              sw: "Hatua ya 2 kati ya 3: hifadhi namba za akiba. Kuingia kwa hatua mbili bado hakujawashwa.",
            })}
          </p>
        ) : null}
        <p className="text-sm">
          {tr({
            en: "Save these backup codes now. They get you in when the emailed code doesn't arrive, each one once. They are not shown again.",
            sw: "Hifadhi namba hizi za akiba sasa. Zitakuingiza namba ya barua pepe isipofika, kila moja mara moja. Hazitaonyeshwa tena.",
          })}
        </p>
        <ul
          data-testid="backup-codes"
          className="grid grid-cols-2 gap-x-6 gap-y-1.5 rounded-lg border border-border bg-secondary p-4 font-mono text-sm"
        >
          {step.codes.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(text);
                toast.success(tr({ en: "Codes copied.", sw: "Namba zimenakiliwa." }));
              } catch {
                toast.error(tr({ en: "Copying didn't work.", sw: "Imeshindikana kunakili." }));
              }
            }}
          >
            <Copy aria-hidden="true" /> {tr({ en: "Copy", sw: "Nakili" })}
          </Button>
          <Button asChild variant="outline">
            <a
              href={`data:text/plain;charset=utf-8,${encodeURIComponent(text)}`}
              download="juviki-portal-backup-codes.txt"
            >
              <Download aria-hidden="true" /> {tr({ en: "Download", sw: "Pakua" })}
            </a>
          </Button>
        </div>
        <p className="text-sm text-muted-foreground">
          {tr({
            en: "Keep them away from your email, for example printed in a safe place.",
            sw: "Zihifadhi mbali na barua pepe yako, mfano zichapishe na uziweke mahali salama.",
          })}
        </p>
        <label className="flex cursor-pointer items-center gap-2.5 text-sm font-semibold">
          <input
            type="checkbox"
            className="size-4 accent-primary"
            checked={saved}
            onChange={(e) => setSaved(e.currentTarget.checked)}
          />
          {tr({ en: "I have saved these codes", sw: "Nimehifadhi namba hizi" })}
        </label>
        <div className="flex justify-end gap-2">
          {step.then === "email" ? cancel : null}
          <Button
            type="button"
            disabled={!saved}
            onClick={step.then === "email" ? sendCode : () => go({ at: "idle" })}
          >
            {step.then === "email"
              ? tr({ en: "Next: email me a code", sw: "Endelea: nitumie namba kwa barua pepe" })
              : tr({ en: "Done", sw: "Tayari" })}
          </Button>
        </div>
      </div>
    );
  }

  if (step.at === "email") {
    const failed = SEND_PROBLEMS[step.sent];
    return (
      <form onSubmit={turnOn} className="space-y-4">
        <p className="text-sm font-semibold">
          {tr({
            en: "Step 3 of 3: type the emailed code. Two-step sign-in is not on yet.",
            sw: "Hatua ya 3 kati ya 3: andika namba ya barua pepe. Kuingia kwa hatua mbili bado hakujawashwa.",
          })}
        </p>
        <p role="status" className={failed ? "text-sm font-semibold text-destructive" : "text-sm"}>
          {failed
            ? tr(failed)
            : step.sent === "sending"
              ? tr({
                  en: `Sending a code to ${session.email}…`,
                  sw: `Inatuma namba kwa ${session.email}…`,
                })
              : tr({
                  en: `Type the 6-digit code we sent to ${session.email}. It turns on once the code is right. Look in spam too.`,
                  sw: `Andika namba ya tarakimu 6 tuliyotuma kwa ${session.email}. Kutawaka namba ikiwa sahihi. Angalia pia kwenye spam.`,
                })}
        </p>
        <Field
          id="two-step-on-code"
          autoComplete="one-time-code"
          label={tr({ en: "Code", sw: "Namba" })}
          value={code}
          onChange={setCode}
        />
        {problem}
        <div className="flex flex-wrap justify-end gap-2">
          {cancel}
          <Button
            type="button"
            variant="outline"
            disabled={busy || step.sent === "sending"}
            onClick={sendCode}
          >
            {tr({ en: "Send a new code", sw: "Tuma namba mpya" })}
          </Button>
          <Button type="submit" disabled={busy || step.sent === "sending"}>
            {tr({ en: "Turn on", sw: "Washa" })}
          </Button>
        </div>
      </form>
    );
  }

  if (!on)
    return (
      <div className="space-y-4">
        <p className="text-sm">
          <span className="font-semibold">{tr({ en: "Off.", sw: "Kumezimwa." })}</span>{" "}
          {tr({
            en: "Your password alone is enough to sign in. To turn this on you save 10 backup codes, then type a code we email you.",
            sw: "Nenosiri pekee linatosha kuingia. Kuwasha, utahifadhi namba 10 za akiba, kisha utaandika namba tutakayokutumia kwa barua pepe.",
          })}
        </p>
        {unfinished ? (
          <p role="alert" className="text-sm font-semibold text-destructive">
            {tr({
              en: "You got backup codes but didn't type the emailed code, so it is still off and those codes don't work. Start again: you get new ones.",
              sw: "Ulipata namba za akiba lakini hukuandika namba ya barua pepe, hivyo bado kumezimwa na namba hizo hazifanyi kazi. Anza tena: utapata mpya.",
            })}
          </p>
        ) : null}
        {noEmail ? (
          <p role="alert" className="text-sm font-semibold text-destructive">
            {tr({
              en: "The portal can't send email yet, so this can't be turned on.",
              sw: "Portal bado haiwezi kutuma barua pepe, hivyo haiwezi kuwashwa.",
            })}{" "}
            <Link to="/providers/email" className="underline">
              {tr({ en: "Add an email provider first", sw: "Kwanza ongeza mtoa huduma" })}
            </Link>
          </p>
        ) : null}
        <div className="flex justify-end">
          <Button type="button" onClick={start} disabled={busy}>
            {tr({ en: "Turn on", sw: "Washa" })}
          </Button>
        </div>
      </div>
    );

  return (
    <div className="space-y-4">
      <p className="text-sm">
        <span className="font-semibold text-primary">{tr({ en: "On.", sw: "Kumewashwa." })}</span>{" "}
        {tr({
          en: `We email a code to ${session.email} when you sign in.`,
          sw: `Tunatuma namba kwa ${session.email} unapoingia.`,
        })}{" "}
        {session.phone && session.canSms
          ? tr({
              en: "You can also ask for it by SMS.",
              sw: "Unaweza pia kuiomba kwa SMS.",
            })
          : null}
      </p>
      <p className={codesLeft <= 3 ? "text-sm font-semibold text-destructive" : "text-sm"}>
        {tr({
          en: `${codesLeft} of ${BACKUP_CODE_COUNT} backup codes left.`,
          sw: `Zimebaki namba ${codesLeft} kati ya ${BACKUP_CODE_COUNT} za akiba.`,
        })}
        {codesLeft <= 3 ? ` ${tr({ en: "Make new ones.", sw: "Tengeneza mpya." })}` : null}
      </p>
      <div className="flex flex-wrap justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={() => go({ at: "password", to: "turn-off" })}
        >
          {tr({ en: "Turn off", sw: "Zima" })}
        </Button>
        <Button type="button" onClick={() => go({ at: "password", to: "new-codes" })}>
          {tr({ en: "New backup codes", sw: "Namba mpya za akiba" })}
        </Button>
      </div>
    </div>
  );
}
