import {
  EMAIL_TEMPLATES,
  emailContentSchema,
  renderSample,
  unknownWords,
  type EmailContent,
  type EmailKey,
} from "@juviki/core/email-templates";
import { queryOptions, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { RotateCcw, Send } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Field } from "@/components/data/fields";
import { PageHeader } from "@/components/data/PageHeader";
import { SidePanel } from "@/components/data/SidePanel";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { EMAIL_PARTS } from "@/lib/activity-labels";
import { listTemplates, resetTemplate, saveTemplate, testTemplate } from "@/lib/email.functions";
import { formatDateTime } from "@/lib/format";
import { useLang } from "@/lib/i18n";
import { MAIL_PROBLEMS } from "@/lib/mail-problems";

const templatesQuery = queryOptions({
  queryKey: ["staff", "email-templates"],
  queryFn: () => listTemplates(),
});

export const Route = createFileRoute("/_app/providers/email-templates")({
  head: () => ({ meta: [{ title: "Email templates | JUVIKI Portal" }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(templatesQuery),
  component: EmailTemplatesPage,
});

const PARTS = ["subject", "intro", "button", "outro"] as const;

function EmailTemplatesPage() {
  const { tr } = useLang();
  const { session } = Route.useRouteContext();
  const { data } = useSuspenseQuery(templatesQuery);
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<{ key: EmailKey; content: EmailContent } | null>(null);
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState(false);

  const template = editing ? EMAIL_TEMPLATES[editing.key] : null;
  const changed = data.templates.find((t) => t.key === editing?.key)?.changed_at ?? null;
  const sample =
    editing && preview ? renderSample(editing.key, editing.content, data.portal_url) : null;

  /** The form's wording when it can be used; otherwise says what is wrong. */
  function checked() {
    if (!editing) return null;
    const unknown = unknownWords(editing.key, editing.content);
    if (unknown.length > 0) {
      const words = unknown.map((w) => `{${w}}`).join(", ");
      toast.error(
        tr({
          en: `This email doesn't know ${words}. Use only the words listed.`,
          sw: `Barua pepe hii haitambui ${words}. Tumia maneno yaliyoorodheshwa tu.`,
        }),
      );
      return null;
    }
    const result = emailContentSchema(editing.key).safeParse(editing.content);
    if (result.success) return { key: editing.key, content: result.data };
    toast.error(
      tr({
        en: "Fill in the subject, opening text and button in both languages.",
        sw: "Jaza mada, maandishi ya mwanzo na kitufe kwa lugha zote mbili.",
      }),
    );
    return null;
  }

  async function run(action: () => Promise<void>) {
    setBusy(true);
    try {
      await action();
    } catch (error) {
      console.error(error);
      toast.error(tr({ en: "That didn't work. Try again.", sw: "Imeshindikana. Jaribu tena." }));
    }
    setBusy(false);
  }

  function save(e: FormEvent) {
    e.preventDefault();
    const input = checked();
    if (!input) return;
    void run(async () => {
      await saveTemplate({ data: input });
      await queryClient.invalidateQueries({ queryKey: ["staff"] });
      setEditing(null);
      toast.success(tr({ en: "Email saved.", sw: "Barua pepe imehifadhiwa." }));
    });
  }

  function reset() {
    if (!editing) return;
    const question = { en: "Go back to the built-in wording?", sw: "Rudisha maneno ya awali?" };
    if (!window.confirm(tr(question))) return;
    void run(async () => {
      await resetTemplate({ data: { key: editing.key } });
      await queryClient.invalidateQueries({ queryKey: ["staff"] });
      setEditing(null);
      toast.success(tr({ en: "Built-in wording is back.", sw: "Maneno ya awali yamerudi." }));
    });
  }

  function sendTest() {
    const input = checked();
    if (!input) return;
    void run(async () => {
      const r = await testTemplate({ data: input });
      if (r.ok)
        toast.success(
          tr({ en: `Sent to ${session.email}.`, sw: `Imetumwa kwa ${session.email}.` }),
        );
      else toast.error(tr(MAIL_PROBLEMS[r.problem]));
    });
  }

  return (
    <div>
      <PageHeader
        title={tr({ en: "Email templates", sw: "Violezo vya barua pepe" })}
        description={tr({
          en: "The wording of each email the portal sends. Every email has English first, then Swahili.",
          sw: "Maneno ya kila barua pepe inayotumwa na portal. Kila moja ina Kiingereza kwanza, kisha Kiswahili.",
        })}
      />
      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{tr({ en: "Email", sw: "Barua pepe" })}</TableHead>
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
                      {tr(EMAIL_TEMPLATES[t.key].name)}
                    </button>
                    <span className="block text-xs text-muted-foreground">
                      {tr(EMAIL_TEMPLATES[t.key].when)}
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
        wide
        open={editing !== null}
        onOpenChange={(o) => !o && setEditing(null)}
        title={template ? tr(template.name) : ""}
        description={template ? tr(template.when) : undefined}
        onSubmit={save}
        onPreview={() => setPreview(true)}
        saving={busy}
        extraActions={
          <>
            {changed ? (
              <Button type="button" variant="outline" onClick={reset} disabled={busy}>
                <RotateCcw aria-hidden="true" />{" "}
                {tr({ en: "Built-in wording", sw: "Maneno ya awali" })}
              </Button>
            ) : null}
            <Button type="button" variant="outline" onClick={sendTest} disabled={busy}>
              <Send aria-hidden="true" /> {tr({ en: "Email me a test", sw: "Nitumie jaribio" })}
            </Button>
          </>
        }
      >
        {editing && template ? (
          <>
            <div className="rounded-lg border border-border bg-secondary/50 p-4 text-sm">
              <p>
                {tr({
                  en: "These words are filled in when the email is sent:",
                  sw: "Maneno haya hujazwa barua pepe inapotumwa:",
                })}
              </p>
              <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
                {Object.entries(template.words).map(([word, w]) => (
                  <li key={word}>
                    <code className="font-semibold">{`{${word}}`}</code> {tr(w.label)}
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-muted-foreground">
                {tr({
                  en: "The link, code or sign-in details are always added between the opening and closing text.",
                  sw: "Kiungo, namba au taarifa za kuingia huwekwa kila mara kati ya maandishi ya mwanzo na ya mwisho.",
                })}
              </p>
            </div>
            {PARTS.filter((part) => part !== "button" || template.shows.button).map((part) => (
              <div key={part} className="grid gap-3 sm:grid-cols-2">
                {(["en", "sw"] as const).map((lang) => (
                  <Field
                    key={lang}
                    id={`email-${part}-${lang}`}
                    label={`${tr(EMAIL_PARTS[part]!)} (${lang === "en" ? "English" : "Kiswahili"})`}
                    value={editing.content[part][lang]}
                    multiline={part === "intro" || part === "outro"}
                    rows={part === "intro" ? 10 : 4}
                    required={part !== "outro"}
                    onChange={(value) =>
                      setEditing({
                        ...editing,
                        content: {
                          ...editing.content,
                          [part]: { ...editing.content[part], [lang]: value },
                        },
                      })
                    }
                  />
                ))}
              </div>
            ))}
          </>
        ) : null}
      </SidePanel>

      <Dialog open={sample !== null} onOpenChange={(o) => !o && setPreview(false)}>
        <DialogContent
          className="flex h-[90dvh] max-w-2xl flex-col gap-0 overflow-hidden p-0"
          // Focus the dialog, not the frame: the Escape key doesn't get out of a frame.
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            (e.currentTarget as HTMLElement).focus();
          }}
        >
          <div className="border-b border-border px-5 py-4 pr-12">
            <DialogTitle className="text-base">{sample?.subject}</DialogTitle>
            <DialogDescription>
              {tr({ en: "Preview with example details.", sw: "Hakiki kwa taarifa za mfano." })}
            </DialogDescription>
          </div>
          <iframe
            sandbox=""
            srcDoc={sample?.html ?? ""}
            title={tr({ en: "Email preview", sw: "Hakiki ya barua pepe" })}
            className="w-full flex-1"
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
