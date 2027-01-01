import { queryOptions, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Mail, Plus, Send, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { EmptyState } from "@/components/data/EmptyState";
import { Field } from "@/components/data/fields";
import { PageHeader } from "@/components/data/PageHeader";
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
import { PROVIDER_FIELDS } from "@/lib/activity-labels";
import {
  activateProvider,
  listProviders,
  removeProvider,
  saveProvider,
  testProvider,
} from "@/lib/email.functions";
import { formatDateTime } from "@/lib/format";
import { useLang, type Text } from "@/lib/i18n";
import { MAIL_PROBLEMS } from "@/lib/mail-problems";

const providersQuery = queryOptions({
  queryKey: ["staff", "email-providers"],
  queryFn: () => listProviders(),
});

export const Route = createFileRoute("/_app/providers/email")({
  head: () => ({ meta: [{ title: "Email providers | JUVIKI Portal" }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(providersQuery),
  component: EmailProvidersPage,
});

type Provider = Awaited<ReturnType<typeof listProviders>>[number];

const EMPTY = {
  name: "",
  host: "",
  port: "587",
  security: "starttls" as "starttls" | "tls",
  username: "",
  password: "",
  fromName: "JUVIKI Schools",
  fromAddress: "info@juvikischools.ac.tz",
};
type Form = typeof EMPTY;

const PROBLEMS: Record<string, Text> = {
  "password-needed": {
    en: "Type the password. It is needed again when the server or username changes.",
    sw: "Andika nenosiri. Linahitajika tena seva au jina la mtumiaji likibadilika.",
  },
  "not-found": {
    en: "This provider has been removed by someone else.",
    sw: "Mtoa huduma huyu ameondolewa na mtu mwingine.",
  },
  active: {
    en: "This provider is in use. Switch to another one first.",
    sw: "Mtoa huduma huyu anatumika. Hamia kwa mwingine kwanza.",
  },
};
const FAILED: Text = {
  en: "That could not be saved. Check the details and try again.",
  sw: "Imeshindikana kuhifadhi. Hakiki taarifa na ujaribu tena.",
};

/** How the last email went, if any. */
function Health({ provider: p }: { provider: Provider }) {
  const { tr } = useLang();
  if (p.last_failed_at && (!p.last_sent_at || p.last_failed_at > p.last_sent_at))
    return (
      <span className="text-sm font-semibold text-destructive">
        {tr({ en: "Last email failed", sw: "Barua pepe ya mwisho imeshindikana" })}
        <span className="block text-xs font-normal">{formatDateTime(p.last_failed_at)}</span>
      </span>
    );
  if (p.last_sent_at)
    return (
      <span className="text-sm">
        {tr({ en: "Working", sw: "Inafanya kazi" })}
        <span className="block text-xs text-muted-foreground">
          {formatDateTime(p.last_sent_at)}
        </span>
      </span>
    );
  return (
    <span className="text-sm text-muted-foreground">
      {tr({ en: "Not tested yet", sw: "Bado haijajaribiwa" })}
    </span>
  );
}

function EmailProvidersPage() {
  const { tr } = useLang();
  const { session } = Route.useRouteContext();
  const { data: providers } = useSuspenseQuery(providersQuery);
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<{ id: string | null; form: Form } | null>(null);
  const [busy, setBusy] = useState(false);
  const [testTo, setTestTo] = useState(session.email);
  const [testResult, setTestResult] = useState<{ ok: boolean; text: string; detail: string }>();

  const open = providers.find((p) => p.id === editing?.id) ?? null;
  const form = editing?.form ?? EMPTY;
  const set = (change: Partial<Form>) =>
    setEditing((e) => e && { ...e, form: { ...e.form, ...change } });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["staff"] });

  function edit(p: Provider | null) {
    setTestResult(undefined);
    setEditing(
      p
        ? {
            id: p.id,
            form: {
              name: p.name,
              host: p.host,
              port: String(p.port),
              security: p.security,
              username: p.username,
              password: "",
              fromName: p.from_name,
              fromAddress: p.from_address,
            },
          }
        : { id: null, form: EMPTY },
    );
  }

  /** Runs a change and says how it went; true when it worked. */
  async function change(run: () => Promise<{ problem: string | null }>, done: Text) {
    setBusy(true);
    let ok = false;
    try {
      const { problem } = await run();
      await refresh();
      if (problem) toast.error(tr(PROBLEMS[problem] ?? FAILED));
      else {
        ok = true;
        toast.success(tr(done));
      }
    } catch (error) {
      console.error(error);
      toast.error(tr(FAILED));
    }
    setBusy(false);
    return ok;
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!editing) return;
    const ok = await change(
      () => saveProvider({ data: { id: editing.id, ...form, port: Number(form.port) } }),
      { en: "Provider saved.", sw: "Mtoa huduma amehifadhiwa." },
    );
    if (ok) setEditing(null);
  }

  async function use(p: Provider) {
    const question = {
      en: `Send all portal emails through ${p.name} from now on?`,
      sw: `Tuma barua pepe zote za portal kupitia ${p.name} kuanzia sasa?`,
    };
    if (!window.confirm(tr(question))) return;
    await change(() => activateProvider({ data: { id: p.id } }), {
      en: `Emails now go through ${p.name}.`,
      sw: `Barua pepe sasa zinapitia ${p.name}.`,
    });
  }

  async function remove(p: Provider) {
    const question = p.is_active
      ? {
          en: `Remove ${p.name}? It is the only provider, so the portal will stop sending email.`,
          sw: `Ondoa ${p.name}? Ni pekee, hivyo portal itaacha kutuma barua pepe.`,
        }
      : { en: `Remove ${p.name}?`, sw: `Ondoa ${p.name}?` };
    if (!window.confirm(tr(question))) return;
    const ok = await change(() => removeProvider({ data: { id: p.id } }), {
      en: "Provider removed.",
      sw: "Mtoa huduma ameondolewa.",
    });
    if (ok) setEditing(null);
  }

  async function test(p: Provider) {
    setBusy(true);
    setTestResult(undefined);
    try {
      const r = await testProvider({ data: { id: p.id, to: testTo.trim() } });
      setTestResult(
        r.ok
          ? {
              ok: true,
              text: tr({
                en: `Sent to ${testTo.trim()}. Check that it arrives, and that it isn't in spam.`,
                sw: `Imetumwa kwa ${testTo.trim()}. Hakiki kuwa imefika, na haiko kwenye spam.`,
              }),
              detail: "",
            }
          : { ok: false, text: tr(MAIL_PROBLEMS[r.problem]), detail: r.detail },
      );
      await refresh();
    } catch (error) {
      console.error(error);
      setTestResult({
        ok: false,
        text: tr({
          en: "The test could not be sent. Check the address.",
          sw: "Jaribio limeshindikana. Hakiki anwani.",
        }),
        detail: "",
      });
    }
    setBusy(false);
  }

  const addButton = (
    <Button onClick={() => edit(null)}>
      <Plus aria-hidden="true" /> {tr({ en: "Add provider", sw: "Ongeza mtoa huduma" })}
    </Button>
  );

  return (
    <div>
      <PageHeader
        title={tr({ en: "Email", sw: "Barua pepe" })}
        description={tr({
          en: "The mail servers the portal can send through. One is used at a time; switch if it goes down.",
          sw: "Seva za barua pepe ambazo portal inaweza kutumia. Moja hutumika kwa wakati mmoja; hamia nyingine ikizimika.",
        })}
        actions={addButton}
      />

      {providers.length === 0 ? (
        <EmptyState
          icon={Mail}
          title={tr({ en: "No email provider yet", sw: "Hakuna mtoa huduma bado" })}
          body={tr({
            en: "Until you add one, the portal can't send invitations, password resets or sign-in alerts.",
            sw: "Hadi uongeze mmoja, portal haiwezi kutuma mialiko, viungo vya nenosiri wala taarifa za kuingia.",
          })}
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{tr({ en: "Provider", sw: "Mtoa huduma" })}</TableHead>
                <TableHead>{tr({ en: "Sends from", sw: "Hutuma kutoka" })}</TableHead>
                <TableHead>{tr({ en: "Last email", sw: "Barua pepe ya mwisho" })}</TableHead>
                <TableHead className="w-40" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {providers.map((p) => (
                <TableRow key={p.id}>
                  <TableCell>
                    <button
                      type="button"
                      className="text-left font-semibold hover:underline"
                      onClick={() => edit(p)}
                    >
                      {p.name}
                    </button>
                    <span className="block text-xs text-muted-foreground">
                      {p.host}:{p.port}
                    </span>
                  </TableCell>
                  <TableCell className="text-sm">{p.from_address}</TableCell>
                  <TableCell>
                    <Health provider={p} />
                  </TableCell>
                  <TableCell className="text-right">
                    {p.is_active ? (
                      <span className="inline-flex rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                        {tr({ en: "In use", sw: "Inatumika" })}
                      </span>
                    ) : (
                      <Button variant="outline" size="sm" onClick={() => use(p)} disabled={busy}>
                        {tr({ en: "Use this one", sw: "Tumia huyu" })}
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <SidePanel
        open={editing !== null}
        onOpenChange={(o) => !o && setEditing(null)}
        title={open ? open.name : tr({ en: "Add an email provider", sw: "Ongeza mtoa huduma" })}
        description={tr({
          en: "Your mail company lists these as outgoing mail (SMTP) settings.",
          sw: "Kampuni yako ya barua pepe huziita mipangilio ya SMTP (outgoing).",
        })}
        onSubmit={save}
        saving={busy}
        extraActions={
          open ? (
            <Button type="button" variant="outline" onClick={() => remove(open)} disabled={busy}>
              <Trash2 aria-hidden="true" /> {tr({ en: "Remove", sw: "Ondoa" })}
            </Button>
          ) : null
        }
      >
        {open ? (
          <div className="space-y-3 rounded-lg border border-border bg-secondary/50 p-4">
            <Field
              id="test-to"
              type="email"
              required={false}
              label={tr({ en: "Send a test email to", sw: "Tuma barua pepe ya jaribio kwa" })}
              value={testTo}
              onChange={setTestTo}
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => test(open)}
              disabled={busy || !testTo.trim()}
            >
              <Send aria-hidden="true" /> {tr({ en: "Send test", sw: "Tuma jaribio" })}
            </Button>
            <p className="text-xs text-muted-foreground">
              {tr({
                en: "Uses the saved settings, so save your changes first.",
                sw: "Hutumia mipangilio iliyohifadhiwa, hivyo hifadhi mabadiliko kwanza.",
              })}
            </p>
            {testResult ? (
              <div role="status" className="text-sm">
                <p className={testResult.ok ? "font-semibold" : "font-semibold text-destructive"}>
                  {testResult.text}
                </p>
                {testResult.detail ? (
                  <p className="mt-1 text-xs break-words text-muted-foreground">
                    {testResult.detail}
                  </p>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}
        <Field
          id="provider-name"
          label={tr(PROVIDER_FIELDS["name"]!)}
          value={form.name}
          onChange={(name) => set({ name })}
        />
        <Field
          id="provider-host"
          label={tr(PROVIDER_FIELDS["host"]!)}
          value={form.host}
          onChange={(host) => set({ host })}
        />
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="provider-security">{tr(PROVIDER_FIELDS["security"]!)}</Label>
            <select
              id="provider-security"
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
              value={form.security}
              onChange={(e) => {
                const security = e.currentTarget.value as Form["security"];
                const usual = form.port === "587" || form.port === "465";
                set({
                  security,
                  ...(usual ? { port: security === "tls" ? "465" : "587" } : {}),
                });
              }}
            >
              <option value="starttls">STARTTLS</option>
              <option value="tls">SSL/TLS</option>
            </select>
          </div>
          <Field
            id="provider-port"
            type="number"
            label={tr(PROVIDER_FIELDS["port"]!)}
            value={form.port}
            onChange={(port) => set({ port })}
          />
        </div>
        <Field
          id="provider-username"
          label={tr(PROVIDER_FIELDS["username"]!)}
          value={form.username}
          onChange={(username) => set({ username })}
        />
        <div>
          <Field
            id="provider-password"
            type="password"
            autoComplete="new-password"
            label={tr(PROVIDER_FIELDS["password"]!)}
            value={form.password}
            onChange={(password) => set({ password })}
            required={!open}
          />
          <p className="mt-1 text-xs text-muted-foreground">
            {open
              ? tr({
                  en: "Leave empty to keep the saved password. It is never shown here.",
                  sw: "Acha wazi kubakiza nenosiri lililohifadhiwa. Halionyeshwi hapa kamwe.",
                })
              : tr({
                  en: "Stored encrypted, and never shown again.",
                  sw: "Huhifadhiwa kwa usimbaji, na halionyeshwi tena.",
                })}
          </p>
        </div>
        <Field
          id="provider-from-name"
          label={tr(PROVIDER_FIELDS["fromName"]!)}
          value={form.fromName}
          onChange={(fromName) => set({ fromName })}
        />
        <Field
          id="provider-from-address"
          type="email"
          label={tr(PROVIDER_FIELDS["fromAddress"]!)}
          value={form.fromAddress}
          onChange={(fromAddress) => set({ fromAddress })}
        />
      </SidePanel>
    </div>
  );
}
