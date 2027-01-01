import {
  BUILT_IN_SCHOOLS,
  findSchool,
  ROOT_DOMAIN,
  SCHOOL_SLUG_MAX,
  schoolOrigin,
  type ManagedSchool,
} from "@juviki/core/schools";
import { emptyObject, type JsonValue } from "@juviki/core/site-content/fields";
import { slugify } from "@juviki/core/site-content/pages";
import {
  isReservedSchoolSlug,
  NEW_SCHOOL_FIELDS,
  SCHOOL_FIELDS,
} from "@juviki/core/site-content/school-form";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, redirect, useNavigate, useRouter } from "@tanstack/react-router";
import { Check, Circle, Copy, ExternalLink, Eye, EyeOff, Globe, Plus, Trash2 } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";

import { FieldsEditor } from "@/components/content/FieldEditor";
import { PreviewDialog } from "@/components/content/PreviewDialog";
import { PageHeader } from "@/components/data/PageHeader";
import { SidePanel } from "@/components/data/SidePanel";
import { StatusBadge } from "@/components/data/StatusBadge";
import type { PortalPath } from "@/components/shell/nav";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { addressPrompt } from "@/lib/address-setup";
import { SAVE_PROBLEMS } from "@/lib/drafts";
import { checkForm } from "@/lib/form-check";
import { useLang, type Text } from "@/lib/i18n";
import { schoolUrl, sitePreview, type Preview } from "@/lib/preview";
import { cmsContentQuery } from "@/lib/queries";
import { useSchoolScope } from "@/lib/school-scope";
import {
  addSchool,
  changeSchool,
  deleteSchool,
  setOwnAddress,
  setSchoolPublished,
} from "@/lib/schools.functions";
import { PREVIEW_FAILED } from "@/lib/use-preview";

export const Route = createFileRoute("/_app/website/schools")({
  head: () => ({ meta: [{ title: "Schools | JUVIKI Portal" }] }),
  beforeLoad: ({ context }) => {
    if (!context.session.isSuperAdmin) throw redirect({ to: "/dashboard" });
  },
  component: SchoolsPage,
});

type Form = { [key: string]: JsonValue };

const ADDRESS_TAKEN: Text = {
  en: "This web address is already used or kept for something else. Choose another one.",
  sw: "Anwani hii tayari inatumika au imehifadhiwa kwa kazi nyingine. Chagua nyingine.",
};
const FAILED: Text = {
  en: "That could not be saved. Check the details and try again.",
  sw: "Imeshindikana kuhifadhi. Hakiki taarifa na ujaribu tena.",
};

const shownAddress = (school: ManagedSchool) =>
  `${schoolOrigin(school).slice("https://".length)}${school.ownAddress ? "" : `/${school.slug}`}`;

const detailsForm = (school: ManagedSchool): Form =>
  Object.fromEntries(
    SCHOOL_FIELDS.map((f) => [f.key, school[f.key as keyof ManagedSchool] as JsonValue]),
  );

function SchoolsPage() {
  const { tr } = useLang();
  const router = useRouter();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { schools, setSchool } = useSchoolScope();
  /** `slug` null: adding one. */
  const [editing, setEditing] = useState<{ slug: string | null; form: Form } | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [busy, setBusy] = useState(false);

  const school = editing?.slug ? (findSchool(schools, editing.slug) ?? null) : null;
  const fields = editing?.slug ? SCHOOL_FIELDS : NEW_SCHOOL_FIELDS;

  /** Runs a change and says how it went; true when it worked. */
  async function change(
    run: () => Promise<{ problem: keyof typeof SAVE_PROBLEMS | null }>,
    done: Text,
  ) {
    setBusy(true);
    let ok = false;
    try {
      const { problem } = await run();
      // The schools are part of the session, which the layout loads again.
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["staff"] }),
        router.invalidate(),
      ]);
      if (problem) {
        const text = problem === "address-taken" ? ADDRESS_TAKEN : SAVE_PROBLEMS[problem];
        toast.error(tr(text), { duration: 12_000 });
      } else {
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

  const open = (s: ManagedSchool) => setEditing({ slug: s.slug, form: detailsForm(s) });

  /** Until someone types another address, a new school's follows its short name. */
  function edit(form: Form) {
    if (!editing) return;
    const suggest = (f: Form) =>
      slugify(String(f["shortName"] ?? ""))
        .slice(0, SCHOOL_SLUG_MAX)
        .replace(/-+$/, "");
    const follows = editing.slug === null && editing.form["slug"] === suggest(editing.form);
    const renamed = form["shortName"] !== editing.form["shortName"];
    setEditing({
      ...editing,
      form: follows && renamed ? { ...form, slug: suggest(form) } : form,
    });
  }

  function checkedForm() {
    if (!editing) return null;
    const { content, problem } = checkForm(fields, editing.form);
    if (problem) toast.error(tr(problem));
    return content;
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    const form = checkedForm();
    if (!editing || !form) return;
    if (editing.slug !== null) {
      const { slug } = editing;
      const ok = await change(() => changeSchool({ data: { slug, form } }), {
        en: "School saved.",
        sw: "Shule imehifadhiwa.",
      });
      if (ok) setEditing(null);
      return;
    }
    const slug = String(form["slug"]);
    if (isReservedSchoolSlug(slug) || findSchool(schools, slug)) {
      toast.error(tr(ADDRESS_TAKEN));
      return;
    }
    const ok = await change(() => addSchool({ data: { form } }), {
      en: "School added. Visitors won't see it until you publish it.",
      sw: "Shule imeongezwa. Wageni hawataiona mpaka uichapishe.",
    });
    if (!ok) return;
    setSchool(slug);
    setEditing(null);
  }

  async function showPreview(s: ManagedSchool, note: Text | null) {
    try {
      const content = await queryClient.fetchQuery(cmsContentQuery(s.slug));
      setPreview(await sitePreview(s, content, note));
    } catch (error) {
      console.error(error);
      toast.error(tr(PREVIEW_FAILED));
    }
  }

  function previewForm() {
    const form = checkedForm();
    if (!school || !form) return;
    void showPreview({ ...school, ...form } as ManagedSchool, null);
  }

  const previewSite = (s: ManagedSchool) =>
    showPreview(
      s,
      s.isPublished
        ? null
        : {
            en: "Only you can see this. Visitors see the school after you publish it.",
            sw: "Ni wewe tu unayeona hii. Wageni wataiona shule baada ya kuichapisha.",
          },
    );

  async function publish(s: ManagedSchool, on: boolean) {
    const question = on
      ? {
          en: `Publish ${s.name}? Visitors will see it on the main JUVIKI page and at ${shownAddress(s)}, and parents can send it applications and questions.`,
          sw: `Chapisha ${s.name}? Wageni wataiona kwenye ukurasa mkuu wa JUVIKI na kwenye ${shownAddress(s)}, na wazazi wataweza kuituma maombi na maswali.`,
        }
      : {
          en: `Hide ${s.name}? Its whole website disappears for visitors, and parents can't send it applications or questions. Nothing is deleted.`,
          sw: `Ficha ${s.name}? Tovuti yake yote haitaonekana kwa wageni, na wazazi hawataweza kuituma maombi wala maswali. Hakuna kinachofutwa.`,
        };
    if (!window.confirm(tr(question))) return;
    await change(
      () => setSchoolPublished({ data: { slug: s.slug, publish: on } }),
      on
        ? { en: `${s.name} is on the website.`, sw: `${s.name} ipo kwenye tovuti.` }
        : { en: `${s.name} is hidden.`, sw: `${s.name} imefichwa.` },
    );
  }

  async function remove(s: ManagedSchool) {
    const question = { en: `Delete ${s.name}?`, sw: `Futa ${s.name}?` };
    if (!window.confirm(tr(question))) return;
    const ok = await change(() => deleteSchool({ data: { slug: s.slug } }), {
      en: "School deleted.",
      sw: "Shule imefutwa.",
    });
    if (ok) setEditing(null);
  }

  function goTo(s: ManagedSchool, to: PortalPath) {
    setSchool(s.slug);
    void navigate({ to });
  }

  return (
    <div>
      <PageHeader
        title={tr({ en: "Schools", sw: "Shule" })}
        description={tr({
          en: "Every JUVIKI school with its own website. A new school stays hidden until you publish it.",
          sw: "Kila shule ya JUVIKI yenye tovuti yake. Shule mpya hubaki imefichwa mpaka uichapishe.",
        })}
        actions={
          <Button
            onClick={() =>
              setEditing({
                slug: null,
                form: { ...emptyObject(NEW_SCHOOL_FIELDS), phone: "+255" },
              })
            }
          >
            <Plus aria-hidden="true" /> {tr({ en: "Add school", sw: "Ongeza shule" })}
          </Button>
        }
      />

      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{tr({ en: "School", sw: "Shule" })}</TableHead>
              <TableHead>{tr({ en: "Web address", sw: "Anwani ya tovuti" })}</TableHead>
              <TableHead>{tr({ en: "Status", sw: "Hali" })}</TableHead>
              <TableHead className="w-56" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {schools.map((s) => (
              <TableRow key={s.slug}>
                <TableCell>
                  <button
                    type="button"
                    className="text-left font-semibold hover:underline"
                    onClick={() => open(s)}
                  >
                    {s.name}
                  </button>
                  <span className="block text-xs text-muted-foreground">
                    {s.town}, {s.region}
                  </span>
                </TableCell>
                <TableCell className="text-sm">
                  {s.isPublished ? (
                    <a
                      href={schoolUrl(s)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 hover:underline"
                    >
                      {shownAddress(s)}
                      <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
                    </a>
                  ) : (
                    <span className="text-muted-foreground">{shownAddress(s)}</span>
                  )}
                </TableCell>
                <TableCell>
                  <StatusBadge published={s.isPublished} />
                </TableCell>
                <TableCell>
                  <div className="flex justify-end gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={busy}
                      onClick={() => void previewSite(s)}
                      aria-label={`${tr({ en: "Preview", sw: "Hakiki" })} ${s.name}`}
                    >
                      <Eye aria-hidden="true" /> {tr({ en: "Preview", sw: "Hakiki" })}
                    </Button>
                    {s.isPublished ? null : (
                      <Button
                        size="sm"
                        disabled={busy}
                        onClick={() => void publish(s, true)}
                        aria-label={`${tr({ en: "Publish", sw: "Chapisha" })} ${s.name}`}
                      >
                        <Globe aria-hidden="true" /> {tr({ en: "Publish", sw: "Chapisha" })}
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <p className="mt-4 text-sm text-muted-foreground">
        {tr({
          en: "The main JUVIKI page shows every published school by itself. Its own wording, such as “Two schools” and the number of schools, is yours to change under",
          sw: "Ukurasa mkuu wa JUVIKI huonyesha kila shule iliyochapishwa wenyewe. Maneno yake, kama “Shule mbili” na idadi ya shule, unayabadilisha wewe kwenye",
        })}{" "}
        <button
          type="button"
          className="font-semibold text-primary hover:underline"
          onClick={() => void navigate({ to: "/website/main-site" })}
        >
          {tr({ en: "JUVIKI Schools page", sw: "Ukurasa wa JUVIKI Schools" })}
        </button>
        .
      </p>

      <SidePanel
        wide
        open={editing !== null}
        onOpenChange={(o) => !o && setEditing(null)}
        title={school ? school.name : tr({ en: "Add a school", sw: "Ongeza shule" })}
        description={
          school
            ? tr({
                en: "The details its website starts from. Sections you have already edited keep their own words.",
                sw: "Taarifa ambazo tovuti yake huanzia. Sehemu ulizokwisha kuhariri hubaki na maneno yake.",
              })
            : tr({
                en: "The website starts with general wording and no figures, names or news. You fill those in before you publish it.",
                sw: "Tovuti huanza na maneno ya jumla bila takwimu, majina wala habari. Hizo unazijaza kabla ya kuichapisha.",
              })
        }
        onSubmit={save}
        onPreview={school ? previewForm : undefined}
        saving={busy}
        submitLabel={
          school
            ? school.isPublished
              ? tr({ en: "Publish changes", sw: "Chapisha mabadiliko" })
              : undefined
            : tr({ en: "Add school", sw: "Ongeza shule" })
        }
        extraActions={
          school ? (
            <>
              {school.isPublished ? (
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  onClick={() => void publish(school, false)}
                >
                  <EyeOff aria-hidden="true" /> {tr({ en: "Hide school", sw: "Ficha shule" })}
                </Button>
              ) : null}
              {school.wasPublished ? null : (
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  onClick={() => void remove(school)}
                >
                  <Trash2 aria-hidden="true" /> {tr({ en: "Delete", sw: "Futa" })}
                </Button>
              )}
            </>
          ) : null
        }
      >
        {school && !school.isPublished ? (
          <ReadyList school={school} onGo={(to) => goTo(school, to)} />
        ) : null}
        {editing ? (
          <FieldsEditor
            fields={fields}
            value={editing.form}
            onChange={edit}
            scope={editing.slug ?? "group"}
            idPrefix="school"
          />
        ) : null}
        {school && !findSchool(BUILT_IN_SCHOOLS, school.slug) ? (
          <OwnAddress
            school={school}
            busy={busy}
            onSet={(own) =>
              void change(
                () => setOwnAddress({ data: { slug: school.slug, own } }),
                own
                  ? {
                      en: "The school now uses its own address.",
                      sw: "Shule sasa inatumia anwani yake yenyewe.",
                    }
                  : {
                      en: "The school is back at the main address.",
                      sw: "Shule imerudi kwenye anwani kuu.",
                    },
              )
            }
          />
        ) : null}
      </SidePanel>
      <PreviewDialog preview={preview} onClose={() => setPreview(null)} />
    </div>
  );
}

function Box({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3 rounded-lg border border-border bg-secondary/50 p-4 text-sm">
      <h3 className="font-semibold">{title}</h3>
      {children}
    </section>
  );
}

/** What is worth filling in before a school goes public, and what has been. Nothing is enforced. */
function ReadyList({ school, onGo }: { school: ManagedSchool; onGo: (to: PortalPath) => void }) {
  const { tr } = useLang();
  const { data } = useQuery(cmsContentQuery(school.slug));
  if (!data) return null;
  const edited = (key: string) => Boolean(data.sections[key]?.content);
  const steps: { done: boolean; label: Text; to: PortalPath | null }[] = [
    {
      done: !school.imageRef.startsWith("builtin:"),
      label: { en: "A main photo of the school (below)", sw: "Picha kuu ya shule (hapa chini)" },
      to: null,
    },
    {
      done: edited("site.branding"),
      label: { en: "The logo", sw: "Nembo" },
      to: "/website/sections",
    },
    {
      done: edited("home.welcome"),
      label: { en: "The head teacher's welcome", sw: "Ukaribisho wa mwalimu mkuu" },
      to: "/website/sections",
    },
    {
      done: data.photos.length > 0,
      label: { en: "Photos in the gallery", sw: "Picha kwenye matunzio" },
      to: "/website/photos",
    },
    { done: data.fees.length > 0, label: { en: "The fees", sw: "Ada" }, to: "/website/fees" },
    {
      done: data.staff.length > 0,
      label: { en: "Staff profiles", sw: "Wafanyakazi" },
      to: "/website/staff",
    },
  ];
  return (
    <Box title={tr({ en: "Before you publish", sw: "Kabla ya kuchapisha" })}>
      <p className="text-muted-foreground">
        {tr({
          en: "Parts that are still empty stay off the website, so you can also add them later.",
          sw: "Sehemu ambazo bado ni tupu hazionekani kwenye tovuti, hivyo unaweza kuziongeza baadaye pia.",
        })}
      </p>
      <ul className="space-y-1.5">
        {steps.map(({ done, label, to }) => (
          <li key={label.en} className="flex items-center gap-2">
            {done ? (
              <Check className="size-4 text-primary" aria-hidden="true" />
            ) : (
              <Circle className="size-4 text-muted-foreground" aria-hidden="true" />
            )}
            <span className="sr-only">
              {done ? tr({ en: "Done:", sw: "Tayari:" }) : tr({ en: "To do:", sw: "Bado:" })}
            </span>
            {to ? (
              <button type="button" className="hover:underline" onClick={() => onGo(to)}>
                {tr(label)}
              </button>
            ) : (
              tr(label)
            )}
          </li>
        ))}
      </ul>
    </Box>
  );
}

/** Moving a school from juvikischools.ac.tz/<slug> to <slug>.juvikischools.ac.tz. */
function OwnAddress({
  school,
  busy,
  onSet,
}: {
  school: ManagedSchool;
  busy: boolean;
  onSet: (own: boolean) => void;
}) {
  const { tr } = useLang();
  const own = `${school.slug}.${ROOT_DOMAIN}`;
  const main = `${ROOT_DOMAIN}/${school.slug}`;
  const title = tr({ en: "Its own web address", sw: "Anwani yake yenyewe" });
  if (school.ownAddress) {
    return (
      <Box title={title}>
        <p>{tr({ en: `The school uses ${own}.`, sw: `Shule inatumia ${own}.` })}</p>
        <Button type="button" variant="outline" disabled={busy} onClick={() => onSet(false)}>
          {tr({ en: `Go back to ${main}`, sw: `Rudi kwenye ${main}` })}
        </Button>
      </Box>
    );
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(addressPrompt(school.slug));
      toast.success(tr({ en: "Copied.", sw: "Imenakiliwa." }));
    } catch (error) {
      console.error(error);
      toast.error(
        tr({
          en: "It could not be copied. Select the text and copy it yourself.",
          sw: "Imeshindikana kunakili. Chagua maandishi uyanakili mwenyewe.",
        }),
      );
    }
  }
  return (
    <Box title={title}>
      <p>
        {tr({
          en: `The school works at ${main} without any setup. If you want ${own}, like Riverside has, do this once:`,
          sw: `Shule inafanya kazi kwenye ${main} bila maandalizi yoyote. Ukitaka ${own}, kama ya Riverside, fanya hivi mara moja:`,
        })}
      </p>
      <ol className="list-decimal space-y-3 pl-5">
        <li>
          {tr({
            en: `In Cloudflare, under DNS, add a record: type A, name ${school.slug}, and the same IPv4 address as the riverside record. Choose “DNS only” (grey cloud) for now.`,
            sw: `Kwenye Cloudflare, sehemu ya DNS, ongeza rekodi: aina A, jina ${school.slug}, na anwani ya IPv4 ileile ya rekodi ya riverside. Chagua “DNS only” (wingu la kijivu) kwa sasa.`,
          })}
        </li>
        <li>
          {tr({
            en: "Paste these instructions into OpenCode. It adds the address on the server and asks you first.",
            sw: "Bandika maelekezo haya kwenye OpenCode. Itaongeza anwani kwenye seva na itakuuliza kwanza.",
          })}
          <pre className="mt-2 max-h-40 overflow-auto rounded-md border border-border bg-background p-3 text-xs whitespace-pre-wrap">
            {addressPrompt(school.slug)}
          </pre>
          <Button type="button" variant="outline" size="sm" className="mt-2" onClick={copy}>
            <Copy aria-hidden="true" /> {tr({ en: "Copy", sw: "Nakili" })}
          </Button>
        </li>
        <li>
          {tr({
            en: "Press the button. The portal opens the new address first, and switches only if it works.",
            sw: "Bonyeza kitufe. Portal hufungua kwanza anwani mpya, na huhamia tu ikifanya kazi.",
          })}
          <Button
            type="button"
            size="sm"
            className="mt-2 flex"
            disabled={busy}
            onClick={() => onSet(true)}
          >
            {busy
              ? tr({ en: "Checking…", sw: "Inakagua…" })
              : tr({ en: "Check and use this address", sw: "Kagua na utumie anwani hii" })}
          </Button>
        </li>
        <li>
          {tr({
            en: "Then change the Cloudflare record to “Proxied” (orange cloud), like the others.",
            sw: "Kisha badilisha rekodi ya Cloudflare iwe “Proxied” (wingu la chungwa), kama nyingine.",
          })}
        </li>
      </ol>
    </Box>
  );
}
