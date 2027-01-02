import {
  measureSms,
  SMS_MAX,
  SMS_TEMPLATES,
  sampleSms,
  smsWordingProblem,
  tidySms,
  type SmsKey,
  type SmsWordingProblem,
} from "@juviki/core/sms-templates";
import { queryOptions, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { RotateCcw } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Field } from "@/components/data/fields";
import { PageHeader } from "@/components/data/PageHeader";
import { SidePanel } from "@/components/data/SidePanel";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDateTime } from "@/lib/format";
import { useLang, type Text } from "@/lib/i18n";
import { listSmsTemplates, resetSmsTemplate, saveSmsTemplate } from "@/lib/sms.functions";

const templatesQuery = queryOptions({
  queryKey: ["staff", "sms-templates"],
  queryFn: () => listSmsTemplates(),
});

export const Route = createFileRoute("/_app/providers/sms-templates")({
  head: () => ({ meta: [{ title: "SMS templates | JUVIKI Portal" }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(templatesQuery),
  component: SmsTemplatesPage,
});

const braces = (words: string[]) => words.map((w) => `{${w}}`).join(", ");

function explain(p: SmsWordingProblem): Text {
  switch (p.code) {
    case "empty":
      return { en: "Write the SMS.", sw: "Andika SMS." };
    case "unknown":
      return {
        en: `This SMS doesn't know ${braces(p.what)}. Use only the words listed.`,
        sw: `SMS hii haitambui ${braces(p.what)}. Tumia maneno yaliyoorodheshwa tu.`,
      };
    case "missing":
      return {
        en: `Keep ${braces(p.what)} in the SMS. Without it the SMS is no use.`,
        sw: `Acha ${braces(p.what)} kwenye SMS. Bila hiyo SMS haina maana.`,
      };
    case "odd":
      return {
        en: `Take out ${p.what.join(" ")}. With it, an SMS holds only 70 characters.`,
        sw: `Ondoa ${p.what.join(" ")}. Ikiwepo, SMS hubeba herufi 70 tu.`,
      };
    case "long":
      return {
        en: `Shorten it by ${p.length - SMS_MAX}, so that it is charged as one SMS.`,
        sw: `Punguza herufi ${p.length - SMS_MAX}, ili ilipiwe kama SMS moja.`,
      };
  }
}

function SmsTemplatesPage() {
  const { tr } = useLang();
  const { data } = useSuspenseQuery(templatesQuery);
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<{ key: SmsKey; content: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const template = editing ? SMS_TEMPLATES[editing.key] : null;
  const changed = data.templates.find((t) => t.key === editing?.key)?.changed_at ?? null;
  const content = tidySms(editing?.content ?? "");
  const problem = editing ? smsWordingProblem(editing.key, content) : null;
  const sample = editing ? sampleSms(editing.key, content) : "";

  async function run(action: () => Promise<unknown>, done: Text) {
    setBusy(true);
    try {
      await action();
      await queryClient.invalidateQueries({ queryKey: ["staff"] });
      setEditing(null);
      toast.success(tr(done));
    } catch (error) {
      console.error(error);
      toast.error(tr({ en: "That didn't work. Try again.", sw: "Imeshindikana. Jaribu tena." }));
    }
    setBusy(false);
  }

  function save(e: FormEvent) {
    e.preventDefault();
    if (!editing) return;
    if (problem) {
      toast.error(tr(explain(problem)));
      return;
    }
    void run(() => saveSmsTemplate({ data: { key: editing.key, content } }), {
      en: "SMS saved.",
      sw: "SMS imehifadhiwa.",
    });
  }

  function reset() {
    if (!editing) return;
    const question = { en: "Go back to the built-in wording?", sw: "Rudisha maneno ya awali?" };
    if (!window.confirm(tr(question))) return;
    void run(() => resetSmsTemplate({ data: { key: editing.key } }), {
      en: "Built-in wording is back.",
      sw: "Maneno ya awali yamerudi.",
    });
  }

  return (
    <div>
      <PageHeader
        title={tr({ en: "SMS templates", sw: "Violezo vya SMS" })}
        description={tr({
          en: "The wording of each SMS the portal sends. In English, and each fits in one SMS.",
          sw: "Maneno ya kila SMS inayotumwa na portal. Kwa Kiingereza, na kila moja inatosha kwenye SMS moja.",
        })}
      />
      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>SMS</TableHead>
              <TableHead className="w-48">{tr({ en: "Wording", sw: "Maneno" })}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.templates.map((t) => {
              const edit = () => setEditing({ key: t.key, content: t.content });
              return (
                <TableRow key={t.key} className="cursor-pointer" onClick={edit}>
                  <TableCell className="min-w-56 whitespace-normal">
                    <button
                      type="button"
                      className="text-left font-semibold hover:underline"
                      onClick={edit}
                    >
                      {tr(SMS_TEMPLATES[t.key].name)}
                    </button>
                    <span className="block text-xs text-muted-foreground">
                      {tr(SMS_TEMPLATES[t.key].when)}
                    </span>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {t.changed_at
                      ? `${tr({ en: "Changed", sw: "Imebadilishwa" })} ${formatDateTime(t.changed_at)}`
                      : tr({ en: "Built-in", sw: "Ya awali" })}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      <SidePanel
        open={editing !== null}
        onOpenChange={(o) => !o && setEditing(null)}
        title={template ? tr(template.name) : ""}
        description={template ? tr(template.when) : undefined}
        onSubmit={save}
        saving={busy}
        extraActions={
          changed ? (
            <Button type="button" variant="outline" onClick={reset} disabled={busy}>
              <RotateCcw aria-hidden="true" />{" "}
              {tr({ en: "Built-in wording", sw: "Maneno ya awali" })}
            </Button>
          ) : null
        }
      >
        {editing && template ? (
          <>
            {Object.keys(template.words).length > 0 ? (
              <div className="rounded-lg border border-border bg-secondary/50 p-4 text-sm">
                <p>
                  {tr({
                    en: "These words are filled in when the SMS is sent:",
                    sw: "Maneno haya hujazwa SMS inapotumwa:",
                  })}
                </p>
                <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
                  {Object.entries(template.words).map(([word, w]) => (
                    <li key={word}>
                      <code className="font-semibold">{`{${word}}`}</code> {tr(w.label)}
                      {w.needed ? ` (${tr({ en: "needed", sw: "lazima" })})` : ""}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            <Field
              id="sms-text"
              label={tr({ en: "Text (English)", sw: "Maandishi (Kiingereza)" })}
              multiline
              rows={5}
              value={editing.content}
              onChange={(value) => setEditing({ ...editing, content: value })}
            />
            <div>
              <p className="text-sm font-medium">
                {tr({ en: "With example details", sw: "Kwa taarifa za mfano" })}
              </p>
              <p
                data-testid="sms-sample"
                className="mt-1.5 rounded-2xl rounded-bl-sm bg-secondary p-4 text-sm break-words"
              >
                {sample}
              </p>
              <p
                role="status"
                className={
                  problem
                    ? "mt-1.5 text-xs font-semibold text-destructive"
                    : "mt-1.5 text-xs text-muted-foreground"
                }
              >
                {tr({
                  en: `${measureSms(sample).length} of ${SMS_MAX} characters.`,
                  sw: `Herufi ${measureSms(sample).length} kati ya ${SMS_MAX}.`,
                })}{" "}
                {problem ? tr(explain(problem)) : null}
              </p>
            </div>
          </>
        ) : null}
      </SidePanel>
    </div>
  );
}
