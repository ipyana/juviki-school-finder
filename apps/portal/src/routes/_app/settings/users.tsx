import { ROLE_DESCRIPTIONS, ROLE_NAMES, ROLES, type Role } from "@juviki/core/roles";
import type { SchoolSlug } from "@juviki/core/schools";
import { showSmsNumber, smsNumber } from "@juviki/core/sms";
import { queryOptions, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { Copy, MailPlus, Plus, Trash2, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Detail, Field } from "@/components/data/fields";
import { PageHeader } from "@/components/data/PageHeader";
import { matches, SearchInput } from "@/components/data/SearchInput";
import { SidePanel } from "@/components/data/SidePanel";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDate } from "@/lib/format";
import { useSchoolName } from "@/lib/school-scope";
import { useLang, type Text } from "@/lib/i18n";
import type { StaffSession } from "@/lib/portal.functions";
import { smsProblem } from "@/lib/sms-problems";
import {
  addRole,
  inviteStaff,
  listTeam,
  removeRole,
  revokeInvitation,
} from "@/lib/users.functions";

const teamQuery = queryOptions({ queryKey: ["staff", "team"], queryFn: () => listTeam() });

export const Route = createFileRoute("/_app/settings/users")({
  head: () => ({ meta: [{ title: "Users and roles | JUVIKI Portal" }] }),
  beforeLoad: ({ context }) => {
    if (context.session.userAdminSchools.length === 0) throw redirect({ to: "/dashboard" });
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(teamQuery),
  component: UsersPage,
});

type Team = Awaited<ReturnType<typeof listTeam>>;
type TeamUser = Team["users"][number];

/** Roles this person may hand out, with the schools each can be given at. */
function grantable(session: StaffSession): { role: Role; schools: (SchoolSlug | null)[] }[] {
  return ROLES.filter((r) => r !== "super_admin" || session.isSuperAdmin).map((role) => ({
    role,
    schools: role === "super_admin" ? [null] : session.userAdminSchools,
  }));
}

/** "Editor · Riverside Pre and Primary School" */
function useRoleLabel() {
  const { tr } = useLang();
  const schoolName = useSchoolName();
  return (role: Role, school: string | null) =>
    `${tr(ROLE_NAMES[role])}${school ? ` · ${schoolName(school)}` : ""}`;
}

function RoleChooser({
  session,
  role,
  school,
  onChange,
}: {
  session: StaffSession;
  role: Role;
  school: SchoolSlug | null;
  onChange: (role: Role, school: SchoolSlug | null) => void;
}) {
  const { tr } = useLang();
  const schoolName = useSchoolName();
  const options = grantable(session);
  const current = options.find((o) => o.role === role) ?? options[0]!;
  return (
    <div className="space-y-4">
      <fieldset className="space-y-2">
        <legend className="mb-1.5 text-sm font-medium">{tr({ en: "Role", sw: "Jukumu" })}</legend>
        {options.map((o) => (
          <label
            key={o.role}
            className="flex cursor-pointer gap-3 rounded-lg border border-border p-3 has-[:checked]:border-primary has-[:checked]:bg-primary/5"
          >
            <input
              type="radio"
              name="role"
              className="mt-1"
              checked={role === o.role}
              onChange={() => onChange(o.role, o.schools[0] ?? null)}
            />
            <span>
              <span className="block text-sm font-semibold">{tr(ROLE_NAMES[o.role])}</span>
              <span className="block text-xs text-muted-foreground">
                {tr(ROLE_DESCRIPTIONS[o.role])}
              </span>
            </span>
          </label>
        ))}
      </fieldset>
      {current.role !== "super_admin" ? (
        <div className="space-y-1.5">
          <Label htmlFor="role-school">{tr({ en: "School", sw: "Shule" })}</Label>
          <select
            id="role-school"
            className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
            value={school ?? ""}
            onChange={(e) => onChange(role, e.currentTarget.value as SchoolSlug)}
          >
            {current.schools.map((s) => (
              <option key={s ?? "all"} value={s ?? ""}>
                {s ? schoolName(s) : ""}
              </option>
            ))}
          </select>
        </div>
      ) : null}
    </div>
  );
}

function UsersPage() {
  const { tr } = useLang();
  const roleLabel = useRoleLabel();
  const { session } = Route.useRouteContext();
  const { data } = useSuspenseQuery(teamQuery);
  const queryClient = useQueryClient();
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [inviting, setInviting] = useState<{
    email: string;
    name: string;
    phone: string;
    role: Role;
    school: SchoolSlug | null;
  } | null>(null);
  const [link, setLink] = useState<{ email: string; url: string } | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [adding, setAdding] = useState<{ role: Role; school: SchoolSlug | null } | null>(null);

  const first = grantable(session).find((o) => o.role === "editor") ?? grantable(session)[0]!;
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["staff"] });
  const open: TeamUser | null = data.users.find((u) => u.id === openId) ?? null;
  const rows = data.users.filter((u) => matches(query, u.name, u.email));

  async function sendInvite(e: FormEvent) {
    e.preventDefault();
    if (!inviting) return;
    const phone = smsNumber(inviting.phone);
    if (inviting.phone.trim() && !phone) {
      toast.error(
        tr({
          en: "That isn't a Tanzanian mobile number. Write it like 0744 123 456, or leave it empty.",
          sw: "Hiyo si namba ya simu ya Tanzania. Iandike kama 0744 123 456, au iache wazi.",
        }),
      );
      return;
    }
    setBusy(true);
    try {
      const r = await inviteStaff({ data: { ...inviting, phone } });
      await refresh();
      setInviting(null);
      if (r.result === "added") {
        toast.success(
          tr({
            en: "That email already had an account, so the role was added.",
            sw: "Barua pepe hiyo ilikuwa na akaunti, jukumu limeongezwa.",
          }),
        );
      } else {
        if (r.emailed)
          toast.success(
            tr({
              en: `Invitation emailed to ${inviting.email}.`,
              sw: `Mwaliko umetumwa kwa ${inviting.email}.`,
            }),
          );
        else if (r.link) setLink({ email: inviting.email, url: r.link });
        if (r.sms?.ok)
          toast.success(
            tr({
              en: `Invitation sent by SMS to ${showSmsNumber(phone!)}.`,
              sw: `Mwaliko umetumwa kwa SMS kwenda ${showSmsNumber(phone!)}.`,
            }),
          );
        else if (r.sms) toast.error(tr(smsProblem(r.sms.problem)));
      }
    } catch (error) {
      console.error(error);
      toast.error(tr({ en: "The invitation could not be created.", sw: "Mwaliko umeshindikana." }));
    }
    setBusy(false);
  }

  async function revoke(id: string) {
    if (
      !window.confirm(
        tr({
          en: "Cancel this invitation? The link will stop working.",
          sw: "Ghairi mwaliko huu? Kiungo kitaacha kufanya kazi.",
        }),
      )
    )
      return;
    try {
      await revokeInvitation({ data: { id } });
      await refresh();
      toast.success(tr({ en: "Invitation cancelled.", sw: "Mwaliko umeghairiwa." }));
    } catch {
      toast.error(
        tr({ en: "The invitation could not be cancelled.", sw: "Mwaliko haukughairiwa." }),
      );
    }
  }

  async function saveRole(e: FormEvent) {
    e.preventDefault();
    if (!open || !adding) return;
    setBusy(true);
    try {
      await addRole({ data: { userId: open.id, ...adding } });
      await refresh();
      setAdding(null);
      toast.success(tr({ en: "Role added.", sw: "Jukumu limeongezwa." }));
    } catch {
      toast.error(tr({ en: "The role could not be added.", sw: "Jukumu halikuongezwa." }));
    }
    setBusy(false);
  }

  async function dropRole(id: string) {
    if (!window.confirm(tr({ en: "Remove this role?", sw: "Ondoa jukumu hili?" }))) return;
    setBusy(true);
    try {
      const r = await removeRole({ data: { id } });
      if (r.ok) {
        await refresh();
        toast.success(tr({ en: "Role removed.", sw: "Jukumu limeondolewa." }));
      } else {
        toast.error(
          r.problem === "own-super-admin"
            ? tr({
                en: "You can't remove your own super admin role. Ask another super admin.",
                sw: "Huwezi kuondoa jukumu lako la msimamizi mkuu.",
              })
            : tr({
                en: "The last super admin can't be removed. Add another one first.",
                sw: "Msimamizi mkuu wa mwisho hawezi kuondolewa.",
              }),
        );
      }
    } catch {
      toast.error(tr({ en: "The role could not be removed.", sw: "Jukumu halikuondolewa." }));
    }
    setBusy(false);
  }

  const inviteButton = (
    <Button
      onClick={() =>
        setInviting({
          email: "",
          name: "",
          phone: "",
          role: first.role,
          school: first.schools[0] ?? null,
        })
      }
    >
      <MailPlus aria-hidden="true" /> {tr({ en: "Invite staff", sw: "Alika mfanyakazi" })}
    </Button>
  );

  return (
    <div>
      <PageHeader
        title={tr({ en: "Users and roles", sw: "Watumiaji na majukumu" })}
        description={tr({
          en: "Who can sign in to the portal and what they may do. Someone without a role can sign in but sees nothing.",
          sw: "Nani anaweza kuingia na anaweza kufanya nini. Asiye na jukumu anaingia lakini haoni kitu.",
        })}
        actions={inviteButton}
      />
      {!data.mailConfigured ? (
        <p className="mb-4 rounded-lg border border-border bg-card p-3 text-sm text-muted-foreground">
          {tr({
            en: "Email isn't set up yet, so after inviting someone you'll get a link to send them yourself (for example by WhatsApp). A super admin can set it up under Providers.",
            sw: "Barua pepe bado haijawekwa (msimamizi mkuu anaweza kuiweka kwenye Watoa huduma), hivyo baada ya kualika utapata kiungo cha kumtumia mwenyewe (mfano kwa WhatsApp).",
          })}
        </p>
      ) : null}

      <div className="mb-3">
        <SearchInput
          value={query}
          onChange={setQuery}
          placeholder={tr({ en: "Search by name or email", sw: "Tafuta kwa jina au barua pepe" })}
        />
      </div>
      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{tr({ en: "Name", sw: "Jina" })}</TableHead>
              <TableHead>{tr({ en: "Roles", sw: "Majukumu" })}</TableHead>
              <TableHead className="w-32">{tr({ en: "Joined", sw: "Alijiunga" })}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((u) => (
              <TableRow key={u.id} className="cursor-pointer" onClick={() => setOpenId(u.id)}>
                <TableCell>
                  <button
                    type="button"
                    className="text-left font-semibold hover:underline"
                    onClick={() => setOpenId(u.id)}
                  >
                    {u.name || u.email}
                  </button>
                  <span className="block text-xs text-muted-foreground">{u.email}</span>
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-1">
                    {u.roles.length === 0 ? (
                      <span className="text-xs text-muted-foreground">
                        {tr({ en: "No role", sw: "Hana jukumu" })}
                      </span>
                    ) : (
                      u.roles.map((r) => (
                        <span
                          key={r.id}
                          className="rounded-full border border-border bg-secondary px-2 py-0.5 text-xs font-semibold"
                        >
                          {roleLabel(r.role, r.school)}
                        </span>
                      ))
                    )}
                  </div>
                </TableCell>
                <TableCell className="text-sm whitespace-nowrap">
                  {formatDate(u.created_at)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {data.invitations.length > 0 ? (
        <>
          <h2 className="mt-8 mb-3 font-semibold">
            {tr({ en: "Pending invitations", sw: "Mialiko inayosubiri" })}
          </h2>
          <div className="overflow-x-auto rounded-xl border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{tr({ en: "Email", sw: "Barua pepe" })}</TableHead>
                  <TableHead>{tr({ en: "Role", sw: "Jukumu" })}</TableHead>
                  <TableHead className="w-36">{tr({ en: "Expires", sw: "Inaisha" })}</TableHead>
                  <TableHead className="w-24" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.invitations.map((i) => (
                  <TableRow key={i.id}>
                    <TableCell>
                      <span className="font-semibold">{i.email}</span>
                      {i.name ? (
                        <span className="block text-xs text-muted-foreground">{i.name}</span>
                      ) : null}
                    </TableCell>
                    <TableCell className="text-sm">{roleLabel(i.role, i.school)}</TableCell>
                    <TableCell className="text-sm whitespace-nowrap">
                      {formatDate(i.expires_at)}
                    </TableCell>
                    <TableCell>
                      <Button variant="ghost" size="sm" onClick={() => revoke(i.id)}>
                        <X aria-hidden="true" /> {tr({ en: "Cancel", sw: "Ghairi" })}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      ) : null}

      {/* Invite */}
      <SidePanel
        open={inviting !== null}
        onOpenChange={(o) => !o && setInviting(null)}
        title={tr({ en: "Invite staff", sw: "Alika mfanyakazi" })}
        description={tr({
          en: "They get a link to choose their own password. The link works for 7 days.",
          sw: "Watapata kiungo cha kuchagua nenosiri lao. Kiungo kinafanya kazi siku 7.",
        })}
        onSubmit={sendInvite}
        saving={busy}
        submitLabel={tr({ en: "Send invitation", sw: "Tuma mwaliko" })}
      >
        {inviting ? (
          <>
            <Field
              id="inv-email"
              type="email"
              label={tr({ en: "Email", sw: "Barua pepe" })}
              value={inviting.email}
              onChange={(email) => setInviting({ ...inviting, email })}
            />
            <Field
              id="inv-name"
              label={tr({ en: "Name (optional)", sw: "Jina (si lazima)" })}
              value={inviting.name}
              onChange={(name) => setInviting({ ...inviting, name })}
              required={false}
            />
            {data.smsConfigured ? (
              <div>
                <Field
                  id="inv-phone"
                  type="tel"
                  label={tr({
                    en: "Phone, to send the link by SMS too (optional)",
                    sw: "Simu, kutuma kiungo kwa SMS pia (si lazima)",
                  })}
                  value={inviting.phone}
                  onChange={(phone) => setInviting({ ...inviting, phone })}
                  required={false}
                />
                <p className="mt-1 text-xs text-muted-foreground">
                  {tr({
                    en: "Check the number: whoever gets the SMS can open this account. It costs one SMS.",
                    sw: "Hakiki namba: atakayepata SMS anaweza kufungua akaunti hii. Inagharimu SMS moja.",
                  })}
                </p>
              </div>
            ) : null}
            <RoleChooser
              session={session}
              role={inviting.role}
              school={inviting.school}
              onChange={(role, school) => setInviting({ ...inviting, role, school })}
            />
          </>
        ) : null}
      </SidePanel>

      {/* Link to share when email isn't set up or didn't go out */}
      <SidePanel
        open={link !== null}
        onOpenChange={(o) => !o && setLink(null)}
        title={tr({ en: "Send this link", sw: "Tuma kiungo hiki" })}
        description={tr({
          en: `Share it with ${link?.email ?? ""} only. Anyone with the link can create this account.`,
          sw: `Mtumie ${link?.email ?? ""} peke yake. Yeyote mwenye kiungo anaweza kufungua akaunti hii.`,
        })}
      >
        {link ? (
          <div className="space-y-3">
            {data.mailConfigured ? (
              <p role="alert" className="text-sm font-semibold text-destructive">
                {tr({
                  en: "The invitation email could not be sent, so pass the link on yourself.",
                  sw: "Barua pepe ya mwaliko imeshindikana kutumwa, hivyo mtumie kiungo mwenyewe.",
                })}
              </p>
            ) : null}
            <p className="rounded-lg border border-border bg-secondary p-3 font-mono text-xs break-all">
              {link.url}
            </p>
            <Button
              type="button"
              onClick={() => {
                void navigator.clipboard.writeText(link.url);
                toast.success(tr({ en: "Link copied.", sw: "Kiungo kimenakiliwa." }));
              }}
            >
              <Copy aria-hidden="true" /> {tr({ en: "Copy link", sw: "Nakili kiungo" })}
            </Button>
          </div>
        ) : null}
      </SidePanel>

      {/* One person */}
      <SidePanel
        open={open !== null}
        onOpenChange={(o) => {
          if (!o) {
            setOpenId(null);
            setAdding(null);
          }
        }}
        title={open ? open.name || open.email : ""}
        description={open?.email}
        {...(adding
          ? {
              onSubmit: saveRole,
              saving: busy,
              submitLabel: tr({ en: "Add role", sw: "Ongeza jukumu" }),
            }
          : {})}
      >
        {open ? (
          <>
            <Detail label={tr({ en: "Joined", sw: "Alijiunga" })}>
              {formatDate(open.created_at)}
            </Detail>
            <div>
              <p className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                {tr({ en: "Roles", sw: "Majukumu" })}
              </p>
              {open.roles.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  {tr({ en: "No role yet.", sw: "Hana jukumu bado." })}
                </p>
              ) : (
                <ul className="divide-y divide-border rounded-lg border border-border">
                  {open.roles.map((r) => (
                    <li
                      key={r.id}
                      className="flex items-center justify-between gap-3 px-3 py-2 text-sm"
                    >
                      <span className="font-semibold">{roleLabel(r.role, r.school)}</span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => dropRole(r.id)}
                        disabled={busy}
                        aria-label={`${tr({ en: "Remove", sw: "Ondoa" })} ${roleLabel(r.role, r.school)}`}
                      >
                        <Trash2 aria-hidden="true" />
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            {adding ? (
              <div className="border-t border-border pt-5">
                <RoleChooser
                  session={session}
                  role={adding.role}
                  school={adding.school}
                  onChange={(role, school) => setAdding({ role, school })}
                />
              </div>
            ) : (
              <Button
                type="button"
                variant="outline"
                onClick={() => setAdding({ role: first.role, school: first.schools[0] ?? null })}
              >
                <Plus aria-hidden="true" /> {tr({ en: "Add a role", sw: "Ongeza jukumu" })}
              </Button>
            )}
          </>
        ) : null}
      </SidePanel>
    </div>
  );
}
