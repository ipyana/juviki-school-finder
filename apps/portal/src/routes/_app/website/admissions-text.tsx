import { createFileRoute } from "@tanstack/react-router";
import { Eye } from "lucide-react";
import { useState, type FormEvent } from "react";

import { PreviewDialog } from "@/components/content/PreviewDialog";
import { DraftNotice } from "@/components/data/drafts";
import { Field } from "@/components/data/fields";
import { PageHeader } from "@/components/data/PageHeader";
import { Button } from "@/components/ui/button";
import { useDrafts } from "@/lib/drafts";
import { useLang } from "@/lib/i18n";
import { saveAdmissionsText } from "@/lib/portal.functions";
import { useSchoolScope } from "@/lib/school-scope";
import { discard, savedMessage, useCms, useCmsAction } from "@/lib/use-cms";
import { useItemPreview } from "@/lib/use-preview";

export const Route = createFileRoute("/_app/website/admissions-text")({
  head: () => ({ meta: [{ title: "Admissions text | JUVIKI Portal" }] }),
  component: AdmissionsTextPage,
});

const EMPTY = { title_en: "", title_sw: "", body_en: "", body_sw: "" };

function AdmissionsTextPage() {
  const { school } = useSchoolScope();
  const [version, setVersion] = useState(0);
  // A new key starts the form again from what is stored, after a save or for another school.
  return <AdmissionsForm key={`${school}-${version}`} onSaved={() => setVersion(version + 1)} />;
}

function AdmissionsForm({ onSaved }: { onSaved: () => void }) {
  const { tr } = useLang();
  const { school, data } = useCms();
  const run = useCmsAction(school);
  const stored = useDrafts(school, "admissions").get("admissions") ?? null;
  // The draft this form was opened with; a colleague's newer one must not replace typed text.
  const [draft] = useState(stored);
  const [form, setForm] = useState({ ...EMPTY, ...data.admissions, ...draft?.data });
  const { preview, showPreview, closePreview } = useItemPreview(school, data);
  const [saving, setSaving] = useState(false);

  async function save(asDraft: boolean) {
    setSaving(true);
    const ok = await run(
      () =>
        saveAdmissionsText({
          data: { school, ...form, as_draft: asDraft, draft_revision: draft?.revision ?? null },
        }),
      savedMessage(asDraft, {
        en: "Admissions text published.",
        sw: "Maandishi ya udahili yamechapishwa.",
      }),
      { en: "The text could not be saved.", sw: "Maandishi yameshindikana kuhifadhiwa." },
    );
    setSaving(false);
    if (ok) onSaved();
  }

  return (
    <div>
      <PageHeader
        title={tr({ en: "Admissions text", sw: "Maandishi ya udahili" })}
        description={tr({
          en: "The heading and introduction at the top of the school's Admissions page.",
          sw: "Kichwa na utangulizi juu ya ukurasa wa Udahili wa shule.",
        })}
      />
      <form
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          void save(false);
        }}
        className="max-w-2xl space-y-5 rounded-xl border border-border bg-card p-5"
      >
        {draft ? (
          <DraftNotice
            draft={draft}
            live
            onDiscard={async () => {
              if (await discard(run, school, draft)) onSaved();
            }}
            busy={saving}
          />
        ) : null}
        {data.admissions === null ? (
          <p className="rounded-lg bg-secondary p-3 text-sm text-muted-foreground">
            {tr({
              en: "Not set yet: the website shows its built-in text until you publish here.",
              sw: "Bado haijawekwa: tovuti inaonyesha maandishi ya awali mpaka uchapishe hapa.",
            })}
          </p>
        ) : null}
        <Field
          id="adm-title-en"
          label={tr({ en: "Heading in English", sw: "Kichwa kwa Kiingereza" })}
          value={form.title_en}
          onChange={(title_en) => setForm({ ...form, title_en })}
        />
        <Field
          id="adm-title-sw"
          label={tr({ en: "Heading in Swahili", sw: "Kichwa kwa Kiswahili" })}
          value={form.title_sw}
          onChange={(title_sw) => setForm({ ...form, title_sw })}
        />
        <Field
          id="adm-body-en"
          label={tr({ en: "Introduction in English", sw: "Utangulizi kwa Kiingereza" })}
          value={form.body_en}
          onChange={(body_en) => setForm({ ...form, body_en })}
          multiline
        />
        <Field
          id="adm-body-sw"
          label={tr({ en: "Introduction in Swahili", sw: "Utangulizi kwa Kiswahili" })}
          value={form.body_sw}
          onChange={(body_sw) => setForm({ ...form, body_sw })}
          multiline
        />
        <div className="flex flex-wrap justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => void showPreview({ kind: "admissions", item: form })}
            disabled={saving}
          >
            <Eye aria-hidden="true" /> {tr({ en: "Preview", sw: "Hakiki" })}
          </Button>
          <Button type="button" variant="outline" onClick={() => void save(true)} disabled={saving}>
            {tr({ en: "Save draft", sw: "Hifadhi rasimu" })}
          </Button>
          <Button type="submit" disabled={saving}>
            {saving
              ? tr({ en: "Saving…", sw: "Inahifadhi…" })
              : tr({ en: "Publish", sw: "Chapisha" })}
          </Button>
        </div>
      </form>
      <PreviewDialog preview={preview} onClose={closePreview} />
    </div>
  );
}
