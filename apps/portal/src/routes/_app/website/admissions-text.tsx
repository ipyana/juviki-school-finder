import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";

import { Field } from "@/components/data/fields";
import { PageHeader } from "@/components/data/PageHeader";
import { Button } from "@/components/ui/button";
import { useLang } from "@/lib/i18n";
import { saveAdmissionsText } from "@/lib/portal.functions";
import { useCms, useCmsAction } from "@/lib/use-cms";

export const Route = createFileRoute("/_app/website/admissions-text")({
  head: () => ({ meta: [{ title: "Admissions text | JUVIKI Portal" }] }),
  component: AdmissionsTextPage,
});

const EMPTY = { title_en: "", title_sw: "", body_en: "", body_sw: "" };

function AdmissionsTextPage() {
  const { tr } = useLang();
  const { school, data } = useCms();
  const run = useCmsAction(school);
  const [form, setForm] = useState(data.admissions ?? EMPTY);
  const [saving, setSaving] = useState(false);

  // Reload the form when the school changes or the saved text comes back.
  useEffect(() => setForm(data.admissions ?? EMPTY), [data.admissions, school]);

  async function save(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    await run(
      () => saveAdmissionsText({ data: { school, ...form } }),
      { en: "Admissions text saved.", sw: "Maandishi ya udahili yamehifadhiwa." },
      { en: "The text could not be saved.", sw: "Maandishi yameshindikana kuhifadhiwa." },
    );
    setSaving(false);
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
        onSubmit={save}
        className="max-w-2xl space-y-5 rounded-xl border border-border bg-card p-5"
      >
        {data.admissions === null ? (
          <p className="rounded-lg bg-secondary p-3 text-sm text-muted-foreground">
            {tr({
              en: "Not set yet: the website shows its built-in text until you save here.",
              sw: "Bado haijawekwa: tovuti inaonyesha maandishi ya awali mpaka uhifadhi hapa.",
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
        <div className="flex justify-end">
          <Button type="submit" disabled={saving}>
            {saving ? tr({ en: "Saving…", sw: "Inahifadhi…" }) : tr({ en: "Save", sw: "Hifadhi" })}
          </Button>
        </div>
      </form>
    </div>
  );
}
