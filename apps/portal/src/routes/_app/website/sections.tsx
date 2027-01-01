import {
  PAGE_NAMES,
  SITE_PAGES,
  SITE_SECTIONS,
  isSectionOn,
  sectionContent,
  type ContactContent,
  type SectionDef,
  type StatsContent,
  type WelcomeContent,
} from "@juviki/core/site-sections";
import { createFileRoute } from "@tanstack/react-router";
import { Pencil } from "lucide-react";
import { useState, type FormEvent } from "react";

import { Field } from "@/components/data/fields";
import { PageHeader } from "@/components/data/PageHeader";
import { SidePanel } from "@/components/data/SidePanel";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useLang } from "@/lib/i18n";
import { saveSiteSection } from "@/lib/portal.functions";
import { useCms, useCmsAction } from "@/lib/use-cms";

export const Route = createFileRoute("/_app/website/sections")({
  head: () => ({ meta: [{ title: "Pages and sections | JUVIKI Portal" }] }),
  component: SectionsPage,
});

type Editing =
  | { def: SectionDef; editor: "welcome"; form: WelcomeContent }
  | { def: SectionDef; editor: "stats"; form: Record<keyof StatsContent, string> }
  | { def: SectionDef; editor: "contact"; form: ContactContent };

const BLANK_WELCOME: WelcomeContent = {
  name: "",
  role_en: "Head Teacher",
  role_sw: "Mwalimu Mkuu",
  message_en: "",
  message_sw: "",
  sign_off_en: "With warm regards",
  sign_off_sw: "Kwa salamu za upendo",
};

const BLANK_CONTACT: ContactContent = {
  email: "",
  address_en: "",
  address_sw: "",
  hours_en: "Mon to Fri, 7:30 am to 4:30 pm",
  hours_sw: "Jumatatu hadi Ijumaa, saa 1:30 asubuhi hadi saa 10:30 jioni",
  facebook: "",
  instagram: "",
  youtube: "",
  whatsapp: "",
};

function SectionsPage() {
  const { tr } = useLang();
  const { school, data } = useCms();
  const run = useCmsAction(school);
  const [editing, setEditing] = useState<Editing | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const saved = (key: string) => data.sections[key];

  async function toggle(def: SectionDef, enabled: boolean) {
    setBusyKey(def.key);
    await run(
      () => saveSiteSection({ data: { school, key: def.key, enabled } }),
      enabled
        ? {
            en: `${def.name.en} is shown on the website.`,
            sw: `${def.name.sw} inaonekana kwenye tovuti.`,
          }
        : {
            en: `${def.name.en} is hidden from the website.`,
            sw: `${def.name.sw} imefichwa kwenye tovuti.`,
          },
      { en: "The change could not be saved.", sw: "Mabadiliko yameshindikana kuhifadhiwa." },
    );
    setBusyKey(null);
  }

  function openEditor(def: SectionDef) {
    if (def.editor === "welcome") {
      setEditing({
        def,
        editor: "welcome",
        form: sectionContent(data.sections, def.key, "welcome") ?? BLANK_WELCOME,
      });
    } else if (def.editor === "stats") {
      const c = sectionContent(data.sections, def.key, "stats");
      setEditing({
        def,
        editor: "stats",
        form: {
          pupils: c ? String(c.pupils) : "",
          teachers: c ? String(c.teachers) : "",
          years: c ? String(c.years) : "",
          pass_rate: c ? String(c.pass_rate) : "",
        },
      });
    } else if (def.editor === "contact") {
      setEditing({
        def,
        editor: "contact",
        form: sectionContent(data.sections, def.key, "contact") ?? BLANK_CONTACT,
      });
    }
  }

  async function saveWording(e: FormEvent) {
    e.preventDefault();
    if (!editing) return;
    const content =
      editing.editor === "stats"
        ? Object.fromEntries(Object.entries(editing.form).map(([k, v]) => [k, Number(v) || 0]))
        : editing.form;
    setBusyKey(editing.def.key);
    const ok = await run(
      () =>
        saveSiteSection({
          data: {
            school,
            key: editing.def.key,
            enabled: isSectionOn(data.sections, editing.def.key),
            content,
          },
        }),
      {
        en: "Saved. The website shows the new wording.",
        sw: "Imehifadhiwa. Tovuti inaonyesha maandishi mapya.",
      },
      {
        en: "The wording could not be saved. Check the fields.",
        sw: "Maandishi yameshindikana kuhifadhiwa. Hakiki sehemu.",
      },
    );
    setBusyKey(null);
    if (ok) setEditing(null);
  }

  async function resetWording() {
    if (!editing) return;
    if (
      !window.confirm(
        tr({ en: "Go back to the built-in text?", sw: "Rudi kwenye maandishi ya awali?" }),
      )
    )
      return;
    setBusyKey(editing.def.key);
    const ok = await run(
      () =>
        saveSiteSection({
          data: {
            school,
            key: editing.def.key,
            enabled: isSectionOn(data.sections, editing.def.key),
            content: null,
          },
        }),
      { en: "Back to the built-in text.", sw: "Maandishi ya awali yamerudishwa." },
      { en: "The change could not be saved.", sw: "Mabadiliko yameshindikana kuhifadhiwa." },
    );
    setBusyKey(null);
    if (ok) setEditing(null);
  }

  return (
    <div>
      <PageHeader
        title={tr({ en: "Pages and sections", sw: "Kurasa na sehemu" })}
        description={tr({
          en: "Switch parts of the school website on or off, and change the wording of the welcome message, numbers and contact details.",
          sw: "Washa au zima sehemu za tovuti, na ubadilishe maandishi ya ujumbe wa karibu, takwimu na mawasiliano.",
        })}
      />
      <div className="space-y-6">
        {SITE_PAGES.map((page) => (
          <section key={page} className="overflow-hidden rounded-xl border border-border bg-card">
            <h2 className="border-b border-border bg-secondary/50 px-4 py-2.5 text-sm font-semibold">
              {tr(PAGE_NAMES[page])}
            </h2>
            <ul className="divide-y divide-border">
              {SITE_SECTIONS.filter((d) => d.page === page).map((def) => {
                const on = isSectionOn(data.sections, def.key);
                const custom = Boolean(saved(def.key)?.content);
                return (
                  <li key={def.key} className="flex items-center gap-4 px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-2 font-semibold">
                        {tr(def.name)}
                        {def.editor ? (
                          <span className="rounded-full border border-border px-2 py-0.5 text-xs font-normal text-muted-foreground">
                            {custom
                              ? tr({ en: "Your wording", sw: "Maandishi yako" })
                              : tr({ en: "Built-in text", sw: "Maandishi ya awali" })}
                          </span>
                        ) : null}
                      </p>
                      <p className="text-sm text-muted-foreground">{tr(def.description)}</p>
                    </div>
                    {def.editor ? (
                      <Button variant="outline" size="sm" onClick={() => openEditor(def)}>
                        <Pencil aria-hidden="true" /> {tr({ en: "Edit", sw: "Hariri" })}
                      </Button>
                    ) : null}
                    {def.canHide ? (
                      <Switch
                        checked={on}
                        disabled={busyKey === def.key}
                        onCheckedChange={(checked) => toggle(def, checked)}
                        aria-label={`${tr(def.name)}: ${tr({ en: "show on the website", sw: "onyesha kwenye tovuti" })}`}
                      />
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>

      <SidePanel
        open={editing !== null}
        onOpenChange={(o) => !o && setEditing(null)}
        title={editing ? tr(editing.def.name) : ""}
        description={tr({
          en: "Saved wording replaces the built-in sample text on the website.",
          sw: "Maandishi yaliyohifadhiwa yanachukua nafasi ya mfano kwenye tovuti.",
        })}
        onSubmit={saveWording}
        saving={busyKey !== null}
        extraActions={
          editing && saved(editing.def.key)?.content ? (
            <Button
              type="button"
              variant="outline"
              onClick={resetWording}
              disabled={busyKey !== null}
            >
              {tr({ en: "Use built-in text", sw: "Tumia maandishi ya awali" })}
            </Button>
          ) : null
        }
      >
        {editing?.editor === "welcome" ? (
          <WelcomeFields
            value={editing.form}
            onChange={(form) => setEditing({ ...editing, form })}
          />
        ) : null}
        {editing?.editor === "stats" ? (
          <StatsFields value={editing.form} onChange={(form) => setEditing({ ...editing, form })} />
        ) : null}
        {editing?.editor === "contact" ? (
          <ContactFields
            value={editing.form}
            onChange={(form) => setEditing({ ...editing, form })}
          />
        ) : null}
      </SidePanel>
    </div>
  );
}

function WelcomeFields({
  value: v,
  onChange,
}: {
  value: WelcomeContent;
  onChange: (v: WelcomeContent) => void;
}) {
  const { tr } = useLang();
  const set = (k: keyof WelcomeContent) => (x: string) => onChange({ ...v, [k]: x });
  return (
    <>
      <Field
        id="w-name"
        label={tr({ en: "Head teacher's name", sw: "Jina la mwalimu mkuu" })}
        value={v.name}
        onChange={set("name")}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          id="w-role-en"
          label={tr({ en: "Role in English", sw: "Cheo kwa Kiingereza" })}
          value={v.role_en}
          onChange={set("role_en")}
        />
        <Field
          id="w-role-sw"
          label={tr({ en: "Role in Swahili", sw: "Cheo kwa Kiswahili" })}
          value={v.role_sw}
          onChange={set("role_sw")}
        />
      </div>
      <p className="text-xs text-muted-foreground">
        {tr({ en: "Leave a blank line between paragraphs.", sw: "Acha mstari mtupu kati ya aya." })}
      </p>
      <Field
        id="w-msg-en"
        label={tr({ en: "Message in English", sw: "Ujumbe kwa Kiingereza" })}
        value={v.message_en}
        onChange={set("message_en")}
        multiline
        rows={8}
      />
      <Field
        id="w-msg-sw"
        label={tr({ en: "Message in Swahili", sw: "Ujumbe kwa Kiswahili" })}
        value={v.message_sw}
        onChange={set("message_sw")}
        multiline
        rows={8}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          id="w-sign-en"
          label={tr({ en: "Sign-off in English", sw: "Hitimisho kwa Kiingereza" })}
          value={v.sign_off_en}
          onChange={set("sign_off_en")}
          required={false}
        />
        <Field
          id="w-sign-sw"
          label={tr({ en: "Sign-off in Swahili", sw: "Hitimisho kwa Kiswahili" })}
          value={v.sign_off_sw}
          onChange={set("sign_off_sw")}
          required={false}
        />
      </div>
    </>
  );
}

function StatsFields({
  value: v,
  onChange,
}: {
  value: Record<keyof StatsContent, string>;
  onChange: (v: Record<keyof StatsContent, string>) => void;
}) {
  const { tr } = useLang();
  const set = (k: keyof StatsContent) => (x: string) => onChange({ ...v, [k]: x });
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field
        id="s-pupils"
        type="number"
        label={tr({ en: "Pupils", sw: "Wanafunzi" })}
        value={v.pupils}
        onChange={set("pupils")}
      />
      <Field
        id="s-teachers"
        type="number"
        label={tr({ en: "Teachers", sw: "Walimu" })}
        value={v.teachers}
        onChange={set("teachers")}
      />
      <Field
        id="s-years"
        type="number"
        label={tr({ en: "Years of teaching", sw: "Miaka ya kufundisha" })}
        value={v.years}
        onChange={set("years")}
      />
      <Field
        id="s-pass"
        type="number"
        label={tr({ en: "Standard VII pass rate (%)", sw: "Ufaulu wa Darasa la Saba (%)" })}
        value={v.pass_rate}
        onChange={set("pass_rate")}
      />
    </div>
  );
}

function ContactFields({
  value: v,
  onChange,
}: {
  value: ContactContent;
  onChange: (v: ContactContent) => void;
}) {
  const { tr } = useLang();
  const set = (k: keyof ContactContent) => (x: string) => onChange({ ...v, [k]: x });
  const optional = tr({ en: "optional", sw: "si lazima" });
  return (
    <>
      <Field
        id="c-email"
        type="email"
        label={tr({ en: "School email", sw: "Barua pepe ya shule" })}
        value={v.email}
        onChange={set("email")}
      />
      <Field
        id="c-addr-en"
        label={tr({ en: "Address in English", sw: "Anwani kwa Kiingereza" })}
        value={v.address_en}
        onChange={set("address_en")}
      />
      <Field
        id="c-addr-sw"
        label={tr({ en: "Address in Swahili", sw: "Anwani kwa Kiswahili" })}
        value={v.address_sw}
        onChange={set("address_sw")}
      />
      <Field
        id="c-hours-en"
        label={tr({ en: "Opening hours in English", sw: "Saa za kazi kwa Kiingereza" })}
        value={v.hours_en}
        onChange={set("hours_en")}
      />
      <Field
        id="c-hours-sw"
        label={tr({ en: "Opening hours in Swahili", sw: "Saa za kazi kwa Kiswahili" })}
        value={v.hours_sw}
        onChange={set("hours_sw")}
      />
      <p className="border-t border-border pt-4 text-xs text-muted-foreground">
        {tr({
          en: "Full links, e.g. https://facebook.com/yourschool or https://wa.me/255700000000. Leave empty to hide the icon.",
          sw: "Viungo kamili, mfano https://facebook.com/shuleyako au https://wa.me/255700000000. Acha wazi kuficha alama.",
        })}
      </p>
      <Field
        id="c-fb"
        type="url"
        label={`Facebook (${optional})`}
        value={v.facebook}
        onChange={set("facebook")}
        required={false}
      />
      <Field
        id="c-ig"
        type="url"
        label={`Instagram (${optional})`}
        value={v.instagram}
        onChange={set("instagram")}
        required={false}
      />
      <Field
        id="c-yt"
        type="url"
        label={`YouTube (${optional})`}
        value={v.youtube}
        onChange={set("youtube")}
        required={false}
      />
      <Field
        id="c-wa"
        type="url"
        label={`WhatsApp (${optional})`}
        value={v.whatsapp}
        onChange={set("whatsapp")}
        required={false}
      />
    </>
  );
}
