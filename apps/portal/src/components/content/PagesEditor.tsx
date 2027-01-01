import {
  emptyObject,
  fillMissing,
  type JsonValue,
  type Text,
} from "@juviki/core/site-content/fields";
import { GROUP_DEFAULTS } from "@juviki/core/site-content/group-defaults";
import { extraPageLink } from "@juviki/core/site-content/links";
import {
  isReservedSlug,
  pageFormFields,
  slugify,
  type ExtraPage,
} from "@juviki/core/site-content/pages";
import { getSchoolDefaults } from "@juviki/core/site-content/school-defaults";
import type { SchoolInfo } from "@juviki/core/schools";
import { currentSectionContent, sectionDef, type SiteSections } from "@juviki/core/site-sections";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { ExternalLink, FilePlus2, Plus, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { EmptyState } from "@/components/data/EmptyState";
import { DraftBadge, DraftNotice } from "@/components/data/drafts";
import { PublishedSwitch } from "@/components/data/fields";
import { PageHeader } from "@/components/data/PageHeader";
import { SidePanel } from "@/components/data/SidePanel";
import { StatusBadge } from "@/components/data/StatusBadge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { publishLabel, useDrafts, withDrafts } from "@/lib/drafts";
import { checkForm } from "@/lib/form-check";
import { useLang } from "@/lib/i18n";
import { deleteSitePage, saveSitePage, type DraftInfo } from "@/lib/portal.functions";
import { extraPageUrl, pagePreview, type Preview } from "@/lib/preview";
import { cmsContentQuery, sitePagesQuery } from "@/lib/queries";
import { useSchoolScope } from "@/lib/school-scope";
import { discard, savedMessage, useCmsAction } from "@/lib/use-cms";
import { NEW_ITEM_ID, PREVIEW_FAILED } from "@/lib/use-preview";

import { FieldsEditor, type SiteScopeValue } from "./FieldEditor";
import { PreviewDialog } from "./PreviewDialog";
import { siteSectionsQuery } from "./SectionsEditor";
import { SectionVersions } from "./SectionVersions";

type Obj = { [key: string]: JsonValue };

interface PageForm {
  id: string | null;
  values: Obj;
  is_published: boolean;
  draft: DraftInfo | null;
  /** On the website (or hidden) already, not just a draft. */
  live: boolean;
}

const titleOf = (values: Obj) => (values["title"] ?? { en: "", sw: "" }) as Text;

/** Which of the site's menus link to a page. */
function menusWith(scope: SiteScopeValue, school: SchoolInfo, sections: SiteSections) {
  const defaults = scope === "group" ? GROUP_DEFAULTS : getSchoolDefaults(school);
  const prefix = scope === "group" ? "group" : "site";
  const contentOf = (key: string) =>
    JSON.stringify(currentSectionContent(sectionDef(`${prefix}.${key}`)!, defaults, sections));
  const menus = [
    { content: contentOf("menu"), name: { en: "Main menu", sw: "Menyu kuu" } },
    { content: contentOf("footer_links"), name: { en: "Footer", sw: "Chini ya ukurasa" } },
  ];
  return (id: string): Text[] =>
    menus.filter((m) => m.content.includes(extraPageLink(id))).map((m) => m.name);
}

/** The extra pages of one site: a list, and a form to write, preview and publish each one. */
export function PagesEditor({ scope, description }: { scope: SiteScopeValue; description: Text }) {
  const { tr } = useLang();
  const queryClient = useQueryClient();
  const { details } = useSchoolScope();
  const run = useCmsAction(scope);
  const { data: pages } = useSuspenseQuery(sitePagesQuery(scope));
  const { data: sections } = useSuspenseQuery(siteSectionsQuery(scope));
  const rows = withDrafts(pages, useDrafts(scope, "page"));
  const inMenus = menusWith(scope, details, sections);
  const [form, setForm] = useState<PageForm | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [saving, setSaving] = useState(false);
  const fields = pageFormFields(scope === "group" ? "group" : "school");

  const open = ({ edit, draft, live }: (typeof rows)[number]) =>
    setForm({
      id: edit.id,
      // A draft may be unfinished.
      values: fillMissing(fields, edit as unknown as Obj),
      is_published: edit.is_published,
      draft,
      live,
    });
  const create = () =>
    setForm({
      id: null,
      values: emptyObject(fields),
      is_published: true,
      draft: null,
      live: false,
    });

  /** Until a page is published, its address follows its English title unless someone typed one. */
  function change(values: Obj) {
    if (!form) return;
    const before = titleOf(form.values).en;
    const after = titleOf(values).en;
    const follows = !form.live && form.values["slug"] === slugify(before);
    setForm({
      ...form,
      values: after !== before && follows ? { ...values, slug: slugify(after) } : values,
    });
  }

  /** The form's content if it is complete and its address is free to use; otherwise says why. */
  function checkedForm() {
    if (!form) return null;
    const { content, problem } = checkForm(fields, form.values);
    if (problem) {
      toast.error(tr(problem));
      return null;
    }
    if (isReservedSlug(String(content["slug"]))) {
      toast.error(
        tr({
          en: "The website already has a page at this address. Choose another page address.",
          sw: "Tovuti tayari ina ukurasa kwenye anwani hii. Chagua anwani nyingine.",
        }),
      );
      return null;
    }
    return content;
  }

  async function save(asDraft: boolean) {
    if (!form) return;
    const content = asDraft ? form.values : checkedForm();
    if (!content) return;
    setSaving(true);
    const ok = await run(
      () =>
        saveSitePage({
          data: {
            scope,
            id: form.id,
            as_draft: asDraft,
            draft_revision: form.draft?.revision ?? null,
            is_published: form.is_published,
            content,
          },
        }),
      savedMessage(
        asDraft,
        form.live
          ? { en: "Page saved.", sw: "Ukurasa umehifadhiwa." }
          : {
              en: "Page saved. To link to it, edit the main menu or the footer links.",
              sw: "Ukurasa umehifadhiwa. Kuuwekea kiungo, hariri menyu kuu au viungo vya chini.",
            },
      ),
      { en: "The page could not be saved.", sw: "Ukurasa umeshindikana kuhifadhiwa." },
    );
    setSaving(false);
    if (ok) setForm(null);
  }

  async function discardForm() {
    if (!form?.draft) return;
    setSaving(true);
    const ok = await discard(run, scope, form.draft);
    setSaving(false);
    if (ok) setForm(null);
  }

  async function remove(id: string) {
    const linked = inMenus(id).length > 0;
    const question = linked
      ? {
          en: "Delete this page for good? Its links in the menus will disappear too.",
          sw: "Ufute ukurasa huu kabisa? Viungo vyake kwenye menyu vitaondoka pia.",
        }
      : { en: "Delete this page for good?", sw: "Ufute ukurasa huu kabisa?" };
    if (!window.confirm(tr(question))) return;
    setSaving(true);
    const ok = await run(
      () => deleteSitePage({ data: { scope, id } }),
      { en: "Page deleted.", sw: "Ukurasa umefutwa." },
      { en: "The page could not be deleted.", sw: "Ukurasa umeshindikana kufutwa." },
    );
    setSaving(false);
    if (ok) setForm(null);
  }

  async function showPreview() {
    const content = checkedForm();
    if (!form || !content) return;
    const page = {
      ...content,
      id: form.id ?? NEW_ITEM_ID,
      is_published: form.is_published,
    } as unknown as ExtraPage;
    const note = form.is_published
      ? null
      : {
          en: "This is set to hidden, so visitors won't see it until you switch on “Show on the website”.",
          sw: "Hiki kimewekwa kufichwa: wageni hawatakiona mpaka uwashe “Onyesha kwenye tovuti”.",
        };
    try {
      const all =
        scope === "group"
          ? { school: null, content: { sections, pages } }
          : { school: details, content: await queryClient.fetchQuery(cmsContentQuery(scope)) };
      setPreview(await pagePreview(all, page, note));
    } catch (error) {
      console.error(error);
      toast.error(tr(PREVIEW_FAILED));
    }
  }

  /** Puts an earlier version in the form, to check and publish again. */
  function openVersion(content: JsonValue | null) {
    if (!form) return;
    const question = {
      en: "Replace what is in the form with this version? The website changes only when you press Publish.",
      sw: "Uweke toleo hili badala ya yaliyomo kwenye fomu? Tovuti hubadilika tu ukibonyeza Chapisha.",
    };
    if (!window.confirm(tr(question))) return;
    setForm({ ...form, values: fillMissing(fields, content ?? {}) });
  }

  const addButton = (
    <Button onClick={create}>
      <Plus aria-hidden="true" /> {tr({ en: "New page", sw: "Ukurasa mpya" })}
    </Button>
  );

  return (
    <div>
      <PageHeader
        title={tr({ en: "Extra pages", sw: "Kurasa za ziada" })}
        description={tr(description)}
        actions={addButton}
      />
      {rows.length === 0 ? (
        <EmptyState
          icon={FilePlus2}
          title={tr({ en: "No extra pages yet", sw: "Hakuna kurasa za ziada bado" })}
          body={tr({
            en: "Add a page for anything the website doesn't cover yet, such as uniforms or transport.",
            sw: "Ongeza ukurasa kwa jambo ambalo tovuti haijaligusa, kama sare au usafiri.",
          })}
          action={addButton}
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{tr({ en: "Page", sw: "Ukurasa" })}</TableHead>
                <TableHead className="w-44">
                  {tr({ en: "Linked from", sw: "Kiungo kipo" })}
                </TableHead>
                <TableHead className="w-44">{tr({ en: "Status", sw: "Hali" })}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => {
                const { item, draft, live } = row;
                const { en, sw } = titleOf(item as unknown as Obj);
                const menus = inMenus(item.id);
                return (
                  <TableRow key={item.id} className="cursor-pointer" onClick={() => open(row)}>
                    <TableCell>
                      <button
                        type="button"
                        className="text-left font-semibold hover:underline"
                        onClick={() => open(row)}
                      >
                        {tr({ en: en || sw, sw: sw || en }) ||
                          tr({ en: "Untitled", sw: "Bila jina" })}
                      </button>
                      {live && item.is_published ? (
                        <a
                          href={extraPageUrl(scope === "group" ? null : details, item.slug)}
                          target="_blank"
                          rel="noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="flex w-fit items-center gap-1 text-xs text-muted-foreground hover:text-primary hover:underline"
                        >
                          {extraPageUrl(scope === "group" ? null : details, item.slug).replace(
                            /^https?:\/\//,
                            "",
                          )}
                          <ExternalLink className="size-3" aria-hidden="true" />
                        </a>
                      ) : null}
                    </TableCell>
                    <TableCell className="text-sm">
                      {menus.length > 0 ? (
                        menus.map(tr).join(", ")
                      ) : (
                        <span className="text-muted-foreground">
                          {tr({ en: "No menu", sw: "Hakuna menyu" })}
                        </span>
                      )}
                    </TableCell>
                    <TableCell>
                      <span className="flex flex-wrap gap-1">
                        {live ? <StatusBadge published={item.is_published} /> : null}
                        {draft ? <DraftBadge live={live} /> : null}
                      </span>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      <SidePanel
        wide
        open={form !== null}
        onOpenChange={(o) => !o && setForm(null)}
        title={
          form?.id
            ? tr({ en: "Edit page", sw: "Hariri ukurasa" })
            : tr({ en: "New page", sw: "Ukurasa mpya" })
        }
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          void save(false);
        }}
        onSaveDraft={() => void save(true)}
        onPreview={() => void showPreview()}
        submitLabel={form ? tr(publishLabel(form.is_published)) : undefined}
        saving={saving}
        extraActions={
          form?.id && form.live ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => void remove(form.id!)}
              disabled={saving}
            >
              <Trash2 aria-hidden="true" /> {tr({ en: "Delete", sw: "Futa" })}
            </Button>
          ) : null
        }
      >
        {form ? (
          <>
            {form.draft ? (
              <DraftNotice
                draft={form.draft}
                live={form.live}
                onDiscard={() => void discardForm()}
                busy={saving}
              />
            ) : null}
            {form.id && form.live ? (
              <SectionVersions
                key={form.id}
                scope={scope}
                sectionKey={extraPageLink(form.id)}
                onOpen={openVersion}
              />
            ) : null}
            <FieldsEditor
              fields={fields}
              value={form.values}
              onChange={change}
              scope={scope}
              idPrefix="page"
            />
            <PublishedSwitch
              id="page-published"
              checked={form.is_published}
              onChange={(is_published) => setForm({ ...form, is_published })}
            />
          </>
        ) : null}
      </SidePanel>
      <PreviewDialog preview={preview} onClose={() => setPreview(null)} />
    </div>
  );
}
