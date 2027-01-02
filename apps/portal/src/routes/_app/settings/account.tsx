import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Detail, Field } from "@/components/data/fields";
import { PageHeader } from "@/components/data/PageHeader";
import { PhoneSection } from "@/components/PhoneSection";
import { TwoStepSection } from "@/components/TwoStepSection";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { useSchoolName } from "@/lib/school-scope";
import { ROLE_NAMES } from "@juviki/core/roles";

import { useLang } from "@/lib/i18n";

export const Route = createFileRoute("/_app/settings/account")({
  head: () => ({ meta: [{ title: "Account | JUVIKI Portal" }] }),
  component: AccountPage,
});

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="grid gap-4 border-t border-border py-6 md:grid-cols-[16rem_1fr]">
      <div>
        <h2 className="font-semibold">{title}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      </div>
      <div className="max-w-lg rounded-xl border border-border bg-card p-5">{children}</div>
    </section>
  );
}

function AccountPage() {
  const schoolName = useSchoolName();
  const { tr } = useLang();
  const { session } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const [name, setName] = useState(session.name ?? "");
  const [savingName, setSavingName] = useState(false);
  const [passwords, setPasswords] = useState({ current: "", next: "", repeat: "" });
  const [savingPassword, setSavingPassword] = useState(false);

  async function saveName(e: FormEvent) {
    e.preventDefault();
    setSavingName(true);
    const { error } = await authClient.updateUser({ name: name.trim() });
    setSavingName(false);
    if (error) {
      toast.error(
        tr({ en: "Your name could not be saved.", sw: "Jina lako limeshindikana kuhifadhiwa." }),
      );
      return;
    }
    await queryClient.invalidateQueries({ queryKey: ["staff", "session"] });
    toast.success(tr({ en: "Name saved.", sw: "Jina limehifadhiwa." }));
  }

  async function savePassword(e: FormEvent) {
    e.preventDefault();
    if (passwords.next.length < 8) {
      toast.error(tr({ en: "Use at least 8 characters.", sw: "Tumia herufi 8 au zaidi." }));
      return;
    }
    if (passwords.next !== passwords.repeat) {
      toast.error(tr({ en: "The new passwords don't match.", sw: "Nywila mpya hazifanani." }));
      return;
    }
    setSavingPassword(true);
    const { error } = await authClient.changePassword({
      currentPassword: passwords.current,
      newPassword: passwords.next,
      revokeOtherSessions: true,
    });
    setSavingPassword(false);
    if (error) {
      toast.error(
        tr({
          en: "The password was not changed. Check your current password.",
          sw: "Nywila haijabadilishwa. Hakiki nywila yako ya sasa.",
        }),
      );
      return;
    }
    setPasswords({ current: "", next: "", repeat: "" });
    toast.success(
      tr({
        en: "Password changed. Other devices have been signed out.",
        sw: "Nywila imebadilishwa. Vifaa vingine vimeondolewa.",
      }),
    );
  }

  return (
    <div>
      <PageHeader
        title={tr({ en: "Account", sw: "Akaunti" })}
        description={tr({
          en: "Your name, password, phone, sign-in and roles.",
          sw: "Jina, nywila, simu, kuingia na majukumu yako.",
        })}
      />

      <Section
        title={tr({ en: "Profile", sw: "Wasifu" })}
        description={tr({
          en: "The name other staff see in the portal.",
          sw: "Jina wanaloliona wafanyakazi wengine.",
        })}
      >
        <form onSubmit={saveName} className="space-y-4">
          <Detail label={tr({ en: "Email", sw: "Barua pepe" })}>{session.email}</Detail>
          <Field
            id="account-name"
            label={tr({ en: "Full name", sw: "Jina kamili" })}
            value={name}
            onChange={setName}
          />
          <div className="flex justify-end">
            <Button type="submit" disabled={savingName}>
              {savingName
                ? tr({ en: "Saving…", sw: "Inahifadhi…" })
                : tr({ en: "Save", sw: "Hifadhi" })}
            </Button>
          </div>
        </form>
      </Section>

      <Section
        title={tr({ en: "Password", sw: "Nywila" })}
        description={tr({
          en: "Changing it signs you out on your other devices.",
          sw: "Ukibadilisha, utaondolewa kwenye vifaa vingine.",
        })}
      >
        <form onSubmit={savePassword} className="space-y-4">
          <Field
            id="pw-current"
            type="password"
            label={tr({ en: "Current password", sw: "Nywila ya sasa" })}
            value={passwords.current}
            onChange={(current) => setPasswords({ ...passwords, current })}
          />
          <Field
            id="pw-new"
            type="password"
            label={tr({ en: "New password", sw: "Nywila mpya" })}
            value={passwords.next}
            onChange={(next) => setPasswords({ ...passwords, next })}
          />
          <Field
            id="pw-repeat"
            type="password"
            label={tr({ en: "Repeat new password", sw: "Rudia nywila mpya" })}
            value={passwords.repeat}
            onChange={(repeat) => setPasswords({ ...passwords, repeat })}
          />
          <div className="flex justify-end">
            <Button type="submit" disabled={savingPassword}>
              {savingPassword
                ? tr({ en: "Saving…", sw: "Inahifadhi…" })
                : tr({ en: "Change password", sw: "Badilisha nywila" })}
            </Button>
          </div>
        </form>
      </Section>

      <Section
        title={tr({ en: "Phone number", sw: "Namba ya simu" })}
        description={
          session.isSuperAdmin || session.twoStep.on
            ? tr({
                en: "For an SMS when your password changes, and sign-in codes when email is slow.",
                sw: "Kwa SMS nenosiri lako likibadilishwa, na namba za kuingia barua pepe ikichelewa.",
              })
            : tr({
                en: "For an SMS when your password changes.",
                sw: "Kwa SMS nenosiri lako likibadilishwa.",
              })
        }
      >
        <PhoneSection session={session} />
      </Section>

      {session.isSuperAdmin || session.twoStep.on ? (
        <Section
          title={tr({ en: "Two-step sign-in", sw: "Kuingia kwa hatua mbili" })}
          description={tr({
            en: "Signing in also asks for a code, so a stolen password isn't enough.",
            sw: "Kuingia huomba pia namba, hivyo nenosiri lililoibiwa halitoshi.",
          })}
        >
          <TwoStepSection session={session} />
        </Section>
      ) : null}

      <Section
        title={tr({ en: "Roles", sw: "Majukumu" })}
        description={tr({
          en: "Given by a super admin or school admin.",
          sw: "Hutolewa na msimamizi.",
        })}
      >
        {session.memberships.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {tr({ en: "No roles yet.", sw: "Hakuna majukumu bado." })}
          </p>
        ) : (
          <ul className="space-y-2 text-sm">
            {session.memberships.map((m) => (
              <li key={`${m.role}-${m.school ?? "all"}`} className="flex justify-between gap-3">
                <span className="font-semibold">{tr(ROLE_NAMES[m.role])}</span>
                <span className="text-muted-foreground">
                  {m.school ? schoolName(m.school) : tr({ en: "All schools", sw: "Shule zote" })}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
}
