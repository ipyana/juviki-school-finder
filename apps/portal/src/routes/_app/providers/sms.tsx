import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { MessageSquareText, Plus, Send, Trash2, Wallet } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";

import { SMS_SERVICE_NAMES, SMS_SERVICES, smsNumber, type SmsService } from "@juviki/core/sms";
import type { SmsProblem } from "@juviki/core/sms.server";

import { EmptyState } from "@/components/data/EmptyState";
import { Field } from "@/components/data/fields";
import { PageHeader } from "@/components/data/PageHeader";
import { ProviderHealth, UseProvider, useProviderChanges } from "@/components/data/providers";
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
import { SMS_PROVIDER_FIELDS } from "@/lib/activity-labels";
import { formatDateTime } from "@/lib/format";
import { useLang, type Text } from "@/lib/i18n";
import {
  activateSmsProvider,
  checkSmsAccount,
  checkSmsDelivery,
  listSmsProviders,
  removeSmsProvider,
  saveSmsProvider,
  testSmsProvider,
} from "@/lib/sms.functions";
import { SMS_PROBLEMS } from "@/lib/sms-problems";

const providersQuery = queryOptions({
  queryKey: ["staff", "sms-providers"],
  queryFn: () => listSmsProviders(),
});

export const Route = createFileRoute("/_app/providers/sms")({
  head: () => ({ meta: [{ title: "SMS providers | JUVIKI Portal" }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(providersQuery),
  component: SmsProvidersPage,
});

type Provider = Awaited<ReturnType<typeof listSmsProviders>>["providers"][number];

const EMPTY = { name: "Meseji", service: "meseji" as SmsService, senderId: "", apiKey: "" };
type Form = typeof EMPTY;

const KEY_NEEDED: Text = {
  en: "Type the API key. It is needed again when the company changes.",
  sw: "Andika API key. Inahitajika tena kampuni ikibadilika.",
};
const NO_ANSWER: Text = {
  en: "The portal could not finish this. Reload the page and try again.",
  sw: "Portal imeshindwa kukamilisha. Pakia ukurasa upya na ujaribu tena.",
};

/** What the company calls a sender ID's state, in words. */
const SENDER_STATUS: Record<string, Text> = {
  approved: { en: "approved", sw: "imeidhinishwa" },
  pending: { en: "waiting for approval", sw: "inasubiri idhini" },
  forwarded: { en: "waiting for approval", sw: "inasubiri idhini" },
  sync_failed: {
    en: "the request failed at the company; ask them about it",
    sw: "ombi limeshindikana kwenye kampuni; waulize",
  },
};

/** The outcome of a test or a question to the company. */
interface Outcome {
  ok: boolean;
  text: Text;
  detail?: string;
}

const problem = (r: { problem: SmsProblem; detail: string }): Outcome => ({
  ok: false,
  text: SMS_PROBLEMS[r.problem],
  detail: r.detail,
});

function OutcomeNote({ outcome }: { outcome: Outcome | undefined }) {
  const { tr } = useLang();
  if (!outcome) return null;
  return (
    <div role="status" className="text-sm">
      <p className={outcome.ok ? "font-semibold" : "font-semibold text-destructive"}>
        {tr(outcome.text)}
      </p>
      {outcome.detail ? (
        <p className="mt-1 text-xs break-words text-muted-foreground">{outcome.detail}</p>
      ) : null}
    </div>
  );
}

const Box = ({ children }: { children: ReactNode }) => (
  <div className="space-y-3 rounded-lg border border-border bg-secondary/50 p-4">{children}</div>
);

function SmsProvidersPage() {
  const { tr } = useLang();
  const {
    data: { providers, sentLately },
  } = useSuspenseQuery(providersQuery);
  const { busy, setBusy, refresh, change } = useProviderChanges(KEY_NEEDED);
  const [editing, setEditing] = useState<{ id: string | null; form: Form } | null>(null);
  const [testTo, setTestTo] = useState("");
  const [account, setAccount] = useState<Outcome>();
  const [sent, setSent] = useState<Outcome>();
  const [batchId, setBatchId] = useState<string | null>(null);

  const open = providers.find((p) => p.id === editing?.id) ?? null;
  const form = editing?.form ?? EMPTY;
  const set = (values: Partial<Form>) =>
    setEditing((e) => e && { ...e, form: { ...e.form, ...values } });

  function edit(p: Provider | null) {
    setAccount(undefined);
    setSent(undefined);
    setBatchId(null);
    setEditing(
      p
        ? {
            id: p.id,
            form: { name: p.name, service: p.service, senderId: p.sender_id, apiKey: "" },
          }
        : { id: null, form: EMPTY },
    );
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!editing) return;
    const ok = await change(() => saveSmsProvider({ data: { id: editing.id, ...form } }), {
      en: "Provider saved.",
      sw: "Mtoa huduma amehifadhiwa.",
    });
    if (ok) setEditing(null);
  }

  async function use(p: Provider) {
    const question = {
      en: `Send all portal SMS through ${p.name} from now on?`,
      sw: `Tuma SMS zote za portal kupitia ${p.name} kuanzia sasa?`,
    };
    if (!window.confirm(tr(question))) return;
    await change(() => activateSmsProvider({ data: { id: p.id } }), {
      en: `SMS now go through ${p.name}.`,
      sw: `SMS sasa zinapitia ${p.name}.`,
    });
  }

  async function remove(p: Provider) {
    const question = p.is_active
      ? {
          en: `Remove ${p.name}? It is the only provider, so the portal won't be able to send SMS.`,
          sw: `Ondoa ${p.name}? Ni pekee, hivyo portal haitaweza kutuma SMS.`,
        }
      : { en: `Remove ${p.name}?`, sw: `Ondoa ${p.name}?` };
    if (!window.confirm(tr(question))) return;
    const ok = await change(() => removeSmsProvider({ data: { id: p.id } }), {
      en: "Provider removed.",
      sw: "Mtoa huduma ameondolewa.",
    });
    if (ok) setEditing(null);
  }

  /** Runs a test or a question to the company and shows its outcome. */
  async function ask(show: (o: Outcome | undefined) => void, run: () => Promise<Outcome>) {
    setBusy(true);
    show(undefined);
    try {
      show(await run());
    } catch (error) {
      console.error(error);
      show({ ok: false, text: NO_ANSWER });
    }
    setBusy(false);
  }

  const checkAccount = (p: Provider) =>
    ask(setAccount, async () => {
      const r = await checkSmsAccount({ data: { id: p.id } });
      if (!r.ok) return problem(r);
      const balance = r.balance === null ? "?" : r.balance.toLocaleString("en");
      const status: Text =
        r.senderStatus === null
          ? { en: "not listed in this account", sw: "haipo kwenye akaunti hii" }
          : (SENDER_STATUS[r.senderStatus] ?? { en: r.senderStatus, sw: r.senderStatus });
      return {
        ok: r.senderStatus === "approved",
        text: {
          en: `The API key works. Balance: ${balance}. Sender ID ${p.sender_id}: ${status.en}.`,
          sw: `API key inafanya kazi. Salio: ${balance}. Sender ID ${p.sender_id}: ${status.sw}.`,
        },
      };
    });

  const test = (p: Provider) =>
    ask(setSent, async () => {
      setBatchId(null);
      const to = smsNumber(testTo);
      if (!to)
        return {
          ok: false,
          text: {
            en: "That isn't a Tanzanian mobile number. Write it like 0744 123 456.",
            sw: "Hiyo si namba ya simu ya Tanzania. Iandike kama 0744 123 456.",
          },
        };
      const r = await testSmsProvider({ data: { id: p.id, to } });
      await refresh();
      if (!r.ok) return problem(r);
      setBatchId(r.batchId);
      return {
        ok: true,
        text: {
          en: `${p.name} accepted the SMS to +${to}. Check that it arrives on the phone.`,
          sw: `${p.name} imepokea SMS ya kwenda +${to}. Hakiki kuwa imefika kwenye simu.`,
        },
      };
    });

  const checkDelivery = (p: Provider, batch: string) =>
    ask(setSent, async () => {
      const r = await checkSmsDelivery({ data: { id: p.id, batchId: batch } });
      if (!r.ok) return problem(r);
      if (r.delivered > 0)
        return { ok: true, text: { en: "The SMS was delivered.", sw: "SMS imefika." } };
      if (r.failed > 0)
        return {
          ok: false,
          text: {
            en: `${p.name} could not deliver the SMS. Check the number and the sender ID.`,
            sw: `${p.name} imeshindwa kufikisha SMS. Hakiki namba na Sender ID.`,
          },
        };
      return {
        ok: true,
        text: {
          en: "Not delivered yet. Wait a minute and check again.",
          sw: "Bado haijafika. Subiri dakika moja na uangalie tena.",
        },
      };
    });

  return (
    <div>
      <PageHeader
        title="SMS"
        description={tr({
          en: "The SMS accounts the portal can send through. One is used at a time; switch if it goes down.",
          sw: "Akaunti za SMS ambazo portal inaweza kutumia. Moja hutumika kwa wakati mmoja; hamia nyingine ikizimika.",
        })}
        actions={
          <Button onClick={() => edit(null)}>
            <Plus aria-hidden="true" /> {tr({ en: "Add provider", sw: "Ongeza mtoa huduma" })}
          </Button>
        }
      />

      {providers.length === 0 ? (
        <EmptyState
          icon={MessageSquareText}
          title={tr({ en: "No SMS provider yet", sw: "Hakuna mtoa huduma wa SMS bado" })}
          body={tr({
            en: "Add your Meseji account with its API key and sender ID, then send yourself a test.",
            sw: "Ongeza akaunti yako ya Meseji kwa API key na Sender ID yake, kisha jitumie jaribio.",
          })}
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{tr({ en: "Provider", sw: "Mtoa huduma" })}</TableHead>
                <TableHead>{tr(SMS_PROVIDER_FIELDS["senderId"]!)}</TableHead>
                <TableHead>{tr({ en: "Last SMS", sw: "SMS ya mwisho" })}</TableHead>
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
                      {SMS_SERVICE_NAMES[p.service]}
                    </span>
                  </TableCell>
                  <TableCell className="text-sm">{p.sender_id}</TableCell>
                  <TableCell>
                    <ProviderHealth
                      provider={p}
                      failed={{ en: "Last SMS failed", sw: "SMS ya mwisho imeshindikana" }}
                    />
                  </TableCell>
                  <TableCell className="text-right">
                    <UseProvider active={p.is_active} onUse={() => use(p)} disabled={busy} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <p className="mt-4 text-sm text-muted-foreground">
        {tr({
          en: `SMS sent by the portal in the last 30 days: ${sentLately}, not counting tests. The portal sends at most 5 of a kind to one person in an hour, and 100 of a kind to everyone in a day. What they say is under SMS templates.`,
          sw: `SMS zilizotumwa na portal kwa siku 30 zilizopita: ${sentLately}, bila majaribio. Portal hutuma SMS za aina moja zisizozidi 5 kwa mtu mmoja kwa saa, na 100 kwa wote kwa siku. Maneno yake yapo kwenye Violezo vya SMS.`,
        })}
      </p>

      <SidePanel
        open={editing !== null}
        onOpenChange={(o) => !o && setEditing(null)}
        title={
          open ? open.name : tr({ en: "Add an SMS provider", sw: "Ongeza mtoa huduma wa SMS" })
        }
        description={tr({
          en: "On Meseji, make the API key under Developer Settings. It starts with zs_.",
          sw: "Kwenye Meseji, tengeneza API key kwenye Developer Settings. Huanza na zs_.",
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
          <>
            <Box>
              <Button
                type="button"
                variant="outline"
                onClick={() => checkAccount(open)}
                disabled={busy}
              >
                <Wallet aria-hidden="true" /> {tr({ en: "Check account", sw: "Hakiki akaunti" })}
              </Button>
              <p className="text-xs text-muted-foreground">
                {tr({
                  en: "Shows the balance and whether the sender ID is approved. Free.",
                  sw: "Huonyesha salio na kama Sender ID imeidhinishwa. Bure.",
                })}
              </p>
              <OutcomeNote outcome={account} />
            </Box>
            <Box>
              <Field
                id="test-to"
                type="tel"
                required={false}
                label={tr({ en: "Send a test SMS to", sw: "Tuma SMS ya jaribio kwa" })}
                value={testTo}
                onChange={setTestTo}
              />
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => test(open)}
                  disabled={busy || !testTo.trim()}
                >
                  <Send aria-hidden="true" /> {tr({ en: "Send test", sw: "Tuma jaribio" })}
                </Button>
                {batchId ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => checkDelivery(open, batchId)}
                    disabled={busy}
                  >
                    {tr({ en: "Did it arrive?", sw: "Je, imefika?" })}
                  </Button>
                ) : null}
              </div>
              <p className="text-xs text-muted-foreground">
                {tr({
                  en: "Sends one SMS, charged to this account. Uses the saved settings, so save your changes first.",
                  sw: "Hutuma SMS moja, inayolipiwa na akaunti hii. Hutumia mipangilio iliyohifadhiwa, hivyo hifadhi mabadiliko kwanza.",
                })}
              </p>
              <OutcomeNote outcome={sent} />
              {!sent && open.last_error && open.last_failed_at ? (
                <p className="text-xs break-words text-muted-foreground">
                  {tr({ en: "Last failure", sw: "Kushindwa kwa mwisho" })} (
                  {formatDateTime(open.last_failed_at)}): {open.last_error}
                </p>
              ) : null}
            </Box>
          </>
        ) : null}
        <Field
          id="provider-name"
          label={tr(SMS_PROVIDER_FIELDS["name"]!)}
          value={form.name}
          onChange={(name) => set({ name })}
        />
        <div className="space-y-1.5">
          <Label htmlFor="provider-service">{tr(SMS_PROVIDER_FIELDS["service"]!)}</Label>
          <select
            id="provider-service"
            className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
            value={form.service}
            onChange={(e) => set({ service: e.currentTarget.value as SmsService })}
          >
            {SMS_SERVICES.map((s) => (
              <option key={s} value={s}>
                {SMS_SERVICE_NAMES[s]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <Field
            id="provider-sender"
            label={tr(SMS_PROVIDER_FIELDS["senderId"]!)}
            value={form.senderId}
            onChange={(senderId) => set({ senderId: senderId.slice(0, 11) })}
          />
          <p className="mt-1 text-xs text-muted-foreground">
            {tr({
              en: "The name people see the SMS come from, up to 11 characters, approved by the company. Until yours is approved, use MESEJI.",
              sw: "Jina ambalo watu huliona kama mtumaji wa SMS, hadi herufi 11, lililoidhinishwa na kampuni. Hadi lako liidhinishwe, tumia MESEJI.",
            })}
          </p>
        </div>
        <div>
          <Field
            id="provider-key"
            type="password"
            autoComplete="new-password"
            label={tr(SMS_PROVIDER_FIELDS["apiKey"]!)}
            value={form.apiKey}
            onChange={(apiKey) => set({ apiKey })}
            required={!open}
          />
          <p className="mt-1 text-xs text-muted-foreground">
            {open
              ? tr({
                  en: "Leave empty to keep the saved key. It is never shown here.",
                  sw: "Acha wazi kubakiza API key iliyohifadhiwa. Haionyeshwi hapa kamwe.",
                })
              : tr({
                  en: "Stored encrypted, and never shown again.",
                  sw: "Huhifadhiwa kwa usimbaji, na haionyeshwi tena.",
                })}
          </p>
        </div>
      </SidePanel>
    </div>
  );
}
