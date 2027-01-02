import { showSmsNumber, smsNumber } from "@juviki/core/sms";
import { useRouter } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Field } from "@/components/data/fields";
import { Button } from "@/components/ui/button";
import { useLang, type Text } from "@/lib/i18n";
import { confirmPhone, removePhone, startPhone } from "@/lib/phones.functions";
import type { StaffSession } from "@/lib/portal.functions";
import { smsProblem } from "@/lib/sms-problems";
import { CODE_PROBLEMS, TRY_AGAIN } from "@/lib/two-step";

type Step =
  | { at: "idle" | "number" | "remove" }
  /** `unclear`: the SMS company didn't say whether it sent the code. */
  | { at: "code"; phone: string; unclear: boolean };

type Problem = NonNullable<Awaited<ReturnType<typeof startPhone>>["problem"]>;

const OWN_PROBLEMS: Partial<Record<Problem, Text>> = {
  password: CODE_PROBLEMS["INVALID_PASSWORD"]!,
  "too-many-passwords": {
    en: "Too many wrong passwords. Wait 15 minutes and try again.",
    sw: "Umekosea nenosiri mara nyingi. Subiri dakika 15 na ujaribu tena.",
  },
  same: {
    en: "That is already your confirmed number.",
    sw: "Hiyo tayari ni namba yako iliyothibitishwa.",
  },
  code: {
    en: "That code is not correct or no longer works. Check it, or ask for a new one.",
    sw: "Namba hiyo si sahihi au haifanyi kazi tena. Ihakiki, au omba mpya.",
  },
  // What to do about the provider is for the Providers page; staff here can't change it.
  "key-unreadable": smsProblem("refused"),
  "key-refused": smsProblem("refused"),
  balance: smsProblem("refused"),
};
const explain = (p: Problem): Text =>
  OWN_PROBLEMS[p] ?? smsProblem(p as Parameters<typeof smsProblem>[0]);

/** Adding, changing and removing your own phone number, on the account page. */
export function PhoneSection({ session }: { session: StaffSession }) {
  const { tr } = useLang();
  const router = useRouter();
  const [step, setStep] = useState<Step>({ at: "idle" });
  const [typed, setTyped] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Text | null>(null);

  function go(next: Step) {
    setStep(next);
    setPassword("");
    setCode("");
    setError(null);
  }

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (e) {
      console.error(e);
      setError(TRY_AGAIN);
    }
    setBusy(false);
  }

  function sendCode(e: FormEvent) {
    e.preventDefault();
    const phone = smsNumber(typed);
    if (!phone) {
      setError({
        en: "That isn't a Tanzanian mobile number. Write it like 0744 123 456.",
        sw: "Hiyo si namba ya simu ya Tanzania. Iandike kama 0744 123 456.",
      });
      return;
    }
    void run(async () => {
      const { problem } = await startPhone({ data: { phone, password } });
      if (problem && problem !== "unclear") setError(explain(problem));
      else go({ at: "code", phone, unclear: problem === "unclear" });
    });
  }

  function confirm(e: FormEvent) {
    e.preventDefault();
    const digits = code.replace(/\D/g, "");
    if (digits.length !== 6) {
      setError({ en: "Type the 6 digits from the SMS.", sw: "Andika tarakimu 6 za kwenye SMS." });
      return;
    }
    void run(async () => {
      const { problem } = await confirmPhone({ data: { code: digits } });
      if (problem) {
        setError(explain(problem));
        return;
      }
      await router.invalidate();
      go({ at: "idle" });
      toast.success(tr({ en: "Phone number confirmed.", sw: "Namba ya simu imethibitishwa." }));
    });
  }

  function remove(e: FormEvent) {
    e.preventDefault();
    void run(async () => {
      const { problem } = await removePhone({ data: { password } });
      if (problem) {
        setError(explain(problem));
        return;
      }
      await router.invalidate();
      go({ at: "idle" });
      toast.success(tr({ en: "Phone number removed.", sw: "Namba ya simu imeondolewa." }));
    });
  }

  const cancel = (
    <Button type="button" variant="outline" disabled={busy} onClick={() => go({ at: "idle" })}>
      {tr({ en: "Cancel", sw: "Ghairi" })}
    </Button>
  );
  const problem = error ? (
    <p role="alert" className="text-sm font-semibold text-destructive">
      {tr(error)}
    </p>
  ) : null;
  const passwordField = (
    <Field
      id="phone-password"
      type="password"
      autoComplete="current-password"
      label={tr({ en: "Current password", sw: "Nywila ya sasa" })}
      value={password}
      onChange={setPassword}
    />
  );

  if (step.at === "number")
    return (
      <form onSubmit={sendCode} className="space-y-4">
        <Field
          id="phone-number"
          type="tel"
          autoComplete="tel"
          label={tr({ en: "Mobile number", sw: "Namba ya simu" })}
          value={typed}
          onChange={setTyped}
        />
        {passwordField}
        {problem}
        <div className="flex justify-end gap-2">
          {cancel}
          <Button type="submit" disabled={busy}>
            {tr({ en: "Text me a code", sw: "Nitumie namba kwa SMS" })}
          </Button>
        </div>
      </form>
    );

  if (step.at === "code")
    return (
      <form onSubmit={confirm} className="space-y-4">
        <p role="status" className="text-sm">
          {step.unclear
            ? tr(smsProblem("unclear"))
            : tr({
                en: `Type the 6-digit code we sent by SMS to ${showSmsNumber(step.phone)}. It works for 10 minutes.`,
                sw: `Andika namba ya tarakimu 6 tuliyotuma kwa SMS kwenda ${showSmsNumber(step.phone)}. Inafanya kazi kwa dakika 10.`,
              })}
        </p>
        <Field
          id="phone-code"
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
            disabled={busy}
            onClick={() => go({ at: "number" })}
          >
            {tr({ en: "Send a new code", sw: "Tuma namba mpya" })}
          </Button>
          <Button type="submit" disabled={busy}>
            {tr({ en: "Confirm", sw: "Thibitisha" })}
          </Button>
        </div>
      </form>
    );

  if (step.at === "remove")
    return (
      <form onSubmit={remove} className="space-y-4">
        <p className="text-sm">
          {tr({
            en: "After this the portal sends you no more SMS. Email keeps working.",
            sw: "Baada ya hapa portal haitakutumia SMS tena. Barua pepe itaendelea kufanya kazi.",
          })}
        </p>
        {passwordField}
        {problem}
        <div className="flex justify-end gap-2">
          {cancel}
          <Button type="submit" disabled={busy}>
            {tr({ en: "Remove", sw: "Ondoa" })}
          </Button>
        </div>
      </form>
    );

  const startAdding = () => {
    setTyped("");
    go({ at: "number" });
  };
  return (
    <div className="space-y-4">
      <p className="text-sm">
        {session.phone ? (
          <span className="font-semibold">{showSmsNumber(session.phone)}</span>
        ) : (
          tr({
            en: "No number yet. We text you a code to confirm it is yours.",
            sw: "Hakuna namba bado. Tutakutumia namba kwa SMS kuthibitisha kuwa ni yako.",
          })
        )}
      </p>
      {session.canSms ? null : (
        <p className="text-sm text-muted-foreground">{tr(smsProblem("no-provider"))}</p>
      )}
      <div className="flex flex-wrap justify-end gap-2">
        {session.phone ? (
          <Button type="button" variant="outline" onClick={() => go({ at: "remove" })}>
            {tr({ en: "Remove", sw: "Ondoa" })}
          </Button>
        ) : null}
        <Button type="button" disabled={!session.canSms} onClick={startAdding}>
          {session.phone
            ? tr({ en: "Change number", sw: "Badilisha namba" })
            : tr({ en: "Add number", sw: "Ongeza namba" })}
        </Button>
      </div>
    </div>
  );
}
