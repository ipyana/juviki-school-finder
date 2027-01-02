import { tidyBackupCode } from "@juviki/core/two-step";
import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";
import { useLang, type Text } from "@/lib/i18n";
import { CODE_PROBLEMS, requestCode, TRY_AGAIN, type CodeBy, type CodeState } from "@/lib/two-step";

/** The second step of signing in: a code by email or SMS, or a backup code when neither works. */
export function TwoStepCode({
  email,
  sent,
  onSent,
  onDone,
  onRestart,
}: {
  email: string;
  sent: CodeState;
  onSent: (state: CodeState) => void;
  onDone: () => Promise<void>;
  onRestart: () => void;
}) {
  const { tr } = useLang();
  const [withBackup, setWithBackup] = useState(false);
  const [code, setCode] = useState("");
  const [trust, setTrust] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function switchTo(backup: boolean) {
    setWithBackup(backup);
    setCode("");
    setError(null);
  }

  async function send(by: CodeBy) {
    setError(null);
    setCode("");
    onSent({ ...sent, by, at: "sending" });
    onSent(await requestCode(by, sent.phoneEnd));
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error: err } = withBackup
      ? await authClient.twoFactor.verifyBackupCode({
          code: tidyBackupCode(code),
          trustDevice: trust,
        })
      : await authClient.twoFactor.verifyOtp({
          code: code.replace(/\D/g, ""),
          trustDevice: trust,
        });
    if (err) {
      setBusy(false);
      setError(tr(CODE_PROBLEMS[err.code ?? ""] ?? TRY_AGAIN));
      return;
    }
    await onDone();
  }

  const phone = `••• ${sent.phoneEnd ?? ""}`;
  const emailStatus: Record<CodeState["at"], Text> = {
    sending: {
      en: `Sending a code to ${email}…`,
      sw: `Inatuma namba kwa ${email}…`,
    },
    sent: {
      en: `We sent a 6-digit code to ${email}. It works for 10 minutes. Look in spam too.`,
      sw: `Tumetuma namba ya tarakimu 6 kwa ${email}. Inafanya kazi kwa dakika 10. Angalia pia kwenye spam.`,
    },
    failed: {
      en: "The code could not be emailed. Use a backup code instead, or try again.",
      sw: "Namba imeshindikana kutumwa kwa barua pepe. Tumia namba ya akiba, au jaribu tena.",
    },
    // Only an SMS can be unclear.
    unclear: TRY_AGAIN,
    "too-many": {
      en: "Too many codes were asked for. Use the last one you got or a backup code, or wait 15 minutes.",
      sw: "Umeomba namba nyingi mno. Tumia ya mwisho uliyopata au namba ya akiba, au subiri dakika 15.",
    },
    expired: CODE_PROBLEMS["INVALID_TWO_FACTOR_COOKIE"]!,
  };
  // A new code always replaces the one before it, also when it doesn't arrive.
  const smsStatus: Record<CodeState["at"], Text> = {
    ...emailStatus,
    sending: {
      en: `Sending an SMS to the number ${phone}…`,
      sw: `Inatuma SMS kwa namba ${phone}…`,
    },
    sent: {
      en: `We sent an SMS with a 6-digit code to the number ${phone}. It works for 10 minutes. The emailed code no longer works.`,
      sw: `Tumetuma SMS yenye namba ya tarakimu 6 kwa namba ${phone}. Inafanya kazi kwa dakika 10. Namba ya barua pepe haifanyi kazi tena.`,
    },
    unclear: {
      en: "The SMS company gave no clear answer. Wait a minute for the SMS. If it doesn't come, ask for a new code by email or use a backup code.",
      sw: "Kampuni ya SMS haijatoa jibu la wazi. Subiri SMS kwa dakika moja. Isipofika, omba namba mpya kwa barua pepe au tumia namba ya akiba.",
    },
    failed: {
      en: "The SMS could not be sent. Ask for a new code by email or use a backup code.",
      sw: "SMS imeshindikana kutumwa. Omba namba mpya kwa barua pepe au tumia namba ya akiba.",
    },
    "too-many": {
      en: "Too many SMS were asked for. Ask for a new code by email or use a backup code.",
      sw: "Umeomba SMS nyingi mno. Omba namba mpya kwa barua pepe au tumia namba ya akiba.",
    },
  };
  const status = (sent.by === "sms" ? smsStatus : emailStatus)[sent.at];

  return (
    <>
      <h1 className="text-2xl font-semibold">
        {withBackup
          ? tr({ en: "Use a backup code", sw: "Tumia namba ya akiba" })
          : tr({ en: "Enter your code", sw: "Weka namba yako" })}
      </h1>
      <p
        role="status"
        className={
          !withBackup && sent.at !== "sent" && sent.at !== "sending"
            ? "mt-2 text-sm font-semibold text-destructive"
            : "mt-2 text-sm text-muted-foreground"
        }
      >
        {withBackup
          ? tr({
              en: "Type one of the codes you saved when you turned on two-step sign-in. Each works once.",
              sw: "Andika moja ya namba ulizohifadhi ulipowasha kuingia kwa hatua mbili. Kila moja hutumika mara moja.",
            })
          : tr(status)}
      </p>
      <form onSubmit={submit} className="mt-5 space-y-4">
        <div className="space-y-2">
          <Label htmlFor="two-step-code">
            {withBackup
              ? tr({ en: "Backup code", sw: "Namba ya akiba" })
              : tr({ en: "Code", sw: "Namba" })}
          </Label>
          <Input
            key={withBackup ? "backup" : "email"}
            id="two-step-code"
            autoFocus
            required
            maxLength={20}
            autoCapitalize="none"
            spellCheck={false}
            inputMode={withBackup ? "text" : "numeric"}
            autoComplete={withBackup ? "off" : "one-time-code"}
            className="h-11 font-mono text-lg tracking-widest"
            value={code}
            onChange={(e) => setCode(e.currentTarget.value)}
          />
        </div>
        <label className="flex cursor-pointer items-start gap-2.5 text-sm">
          <input
            type="checkbox"
            className="mt-0.5 size-4 accent-primary"
            checked={trust}
            onChange={(e) => setTrust(e.currentTarget.checked)}
          />
          {tr({
            en: "Don't ask for a code on this device for 30 days. Only tick this on your own device.",
            sw: "Usiombe namba kwenye kifaa hiki kwa siku 30. Weka alama kwenye kifaa chako mwenyewe tu.",
          })}
        </label>
        {error ? (
          <p role="alert" className="text-sm font-semibold text-destructive">
            {error}
          </p>
        ) : null}
        <Button type="submit" disabled={busy} className="w-full rounded-full">
          {tr({ en: "Sign in", sw: "Ingia" })}
        </Button>
      </form>
      <div className="mt-4 flex flex-col items-start gap-2 text-sm font-semibold text-primary">
        {withBackup ? (
          <button type="button" className="underline" onClick={() => switchTo(false)}>
            {tr({ en: "Use the code we sent", sw: "Tumia namba tuliyotuma" })}
          </button>
        ) : (
          <>
            <button
              type="button"
              className="underline disabled:opacity-50"
              disabled={sent.at === "sending"}
              onClick={() => send("email")}
            >
              {sent.by === "email"
                ? tr({ en: "Send a new code", sw: "Tuma namba mpya" })
                : tr({ en: "Email me a new code", sw: "Nitumie namba mpya kwa barua pepe" })}
            </button>
            {sent.phoneEnd ? (
              <button
                type="button"
                className="underline disabled:opacity-50"
                disabled={sent.at === "sending"}
                onClick={() => send("sms")}
              >
                {tr({
                  en: `Send the code by SMS to ${phone}`,
                  sw: `Tuma namba kwa SMS kwenda ${phone}`,
                })}
              </button>
            ) : null}
            <button type="button" className="underline" onClick={() => switchTo(true)}>
              {tr({ en: "Use a backup code", sw: "Tumia namba ya akiba" })}
            </button>
          </>
        )}
        <button type="button" className="underline" onClick={onRestart}>
          {tr({ en: "Back to sign in", sw: "Rudi kuingia" })}
        </button>
      </div>
    </>
  );
}
