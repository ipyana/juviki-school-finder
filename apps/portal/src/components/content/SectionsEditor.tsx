import { fillMissing, objectSchema, type JsonValue } from "@juviki/core/site-content/fields";
import { GROUP_DEFAULTS } from "@juviki/core/site-content/group-defaults";
import { getSchoolDefaults } from "@juviki/core/site-content/school-defaults";
import {
  PAGE_NAMES,
  SITE_PAGES,
  currentSectionContent,
  isSectionOn,
  sectionsFor,
  type SectionDef,
} from "@juviki/core/site-sections";
import { SCHOOL_INFO } from "@juviki/core/schools";
import { queryOptions, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Pencil } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { DraftBadge, DraftNotice } from "@/components/data/drafts";
import { SidePanel } from "@/components/data/SidePanel";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { DRAFT_SAVED, SAVE_PROBLEMS, useDrafts } from "@/lib/drafts";
import { useLang, type Text } from "@/lib/i18n";
import {
  discardDraft,
  getSiteSections,
  saveSectionDraft,
  saveSiteSection,
  type DraftInfo,
} from "@/lib/portal.functions";
import { groupPreview, sectionPreview, type Preview } from "@/lib/preview";
import { cmsContentQuery } from "@/lib/queries";
import { PREVIEW_FAILED } from "@/lib/use-preview";

import { FieldsEditor, type SiteScopeValue } from "./FieldEditor";
import { PreviewDialog } from "./PreviewDialog";
import { SectionVersions } from "./SectionVersions";

export const siteSectionsQuery = (scope: SiteScopeValue) =>
  queryOptions({
    queryKey: ["staff", "site", scope],
    queryFn: () => getSiteSections({ data: { scope } }),
  });

type Obj = { [key: string]: JsonValue };

/** Every section of one site, with on/off switches and an editor for each section's content. */
export function SectionsEditor({ scope }: { scope: SiteScopeValue }) {
  const { tr } = useLang();
  const queryClient = useQueryClient();
  const { data: sections } = useSuspenseQuery(siteSectionsQuery(scope));
  const drafts = useDrafts(scope, "section");
  const [editing, setEditing] = useState<{
    def: SectionDef;
    form: Obj;
    draft: DraftInfo | null;
  } | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const kind = scope === "group" ? "group" : "school";
  const defaults = scope === "group" ? GROUP_DEFAULTS : getSchoolDefaults(SCHOOL_INFO[scope]);
  const defs = sectionsFor(kind);
  const pages = SITE_PAGES.filter((p) => defs.some((d) => d.page === p));

  /** Runs a save, says how it went and refreshes the page; true when it worked. */
  async function run(
    def: SectionDef,
    action: () => Promise<{ problem: keyof typeof SAVE_PROBLEMS | null }>,
    done: Text,
  ) {
    setBusyKey(def.key);
    try {
      const { problem } = await action();
      await queryClient.invalidateQueries({ queryKey: ["staff", "site", scope] });
      await queryClient.invalidateQueries({ queryKey: ["staff", "cms"] });
      if (problem) {
        toast.error(tr(SAVE_PROBLEMS[problem]), { duration: 12_000 });
        return false;
      }
      toast.success(tr(done));
      return true;
    } catch (error) {
      console.error(error);
      toast.error(
        tr({ en: "The change could not be saved.", sw: "Mabadiliko yameshindikana kuhifadhiwa." }),
      );
      return false;
    } finally {
      setBusyKey(null);
    }
  }

  /** Publishes the section. `content` undefined changes only the switch. */
  const publish = (
    def: SectionDef,
    enabled: boolean,
    content: JsonValue | null | undefined,
    done: Text,
  ) =>
    run(
      def,
      () =>
        saveSiteSection({
          data: {
            scope,
            key: def.key,
            enabled,
            draft_revision: editing?.draft?.revision ?? null,
            ...(content === undefined ? {} : { content }),
          },
        }),
      done,
    );

  async function saveDraft() {
    if (!editing) return;
    const { def, form, draft } = editing;
    const ok = await run(
      def,
      () =>
        saveSectionDraft({
          data: {
            scope,
            key: def.key,
            content: form,
            draft_revision: draft?.revision ?? null,
          },
        }),
      DRAFT_SAVED,
    );
    if (ok) setEditing(null);
  }

  async function discardEdited() {
    const draft = editing?.draft;
    if (!editing || !draft) return;
    const ok = await run(
      editing.def,
      () =>
        discardDraft({
          data: { scope, kind: draft.kind, key: draft.key, draft_revision: draft.revision },
        }),
      { en: "Draft discarded.", sw: "Rasimu imetupwa." },
    );
    if (ok) setEditing(null);
  }

  /** The form's content if it is complete and valid; otherwise says what is wrong. */
  function checkedForm() {
    if (!editing) return null;
    const parsed = objectSchema(editing.def.fields).safeParse(editing.form);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      const where = issue?.path
        .map((p) => (typeof p === "number" ? `#${p + 1}` : String(p)))
        .join(" › ");
      toast.error(
        `${tr({ en: "Something is missing or not valid", sw: "Kuna kinachokosekana au si sahihi" })}${where ? `: ${where}` : ""}`,
      );
      return null;
    }
    return parsed.data;
  }

  async function showPreview() {
    const content = checkedForm();
    if (!editing || !content) return;
    const { key, page } = editing.def;
    const note = isSectionOn(sections, key)
      ? null
      : {
          en: "This section is switched off, so visitors won't see it until you switch it on.",
          sw: "Sehemu hii imezimwa: wageni hawataiona mpaka uiwashe.",
        };
    if (scope === "group") {
      setPreview(groupPreview(sections, key, content, note));
      return;
    }
    try {
      const all = await queryClient.fetchQuery(cmsContentQuery(scope));
      setPreview(sectionPreview(scope, all, page, { kind: "section", key, content }, note));
    } catch (error) {
      console.error(error);
      toast.error(tr(PREVIEW_FAILED));
    }
  }

  /** Puts an earlier version in the form, to check and publish again. */
  function openVersion(content: JsonValue | null) {
    if (!editing) return;
    const question = {
      en: "Replace what is in the form with this version? The website changes only when you press Publish.",
      sw: "Uweke toleo hili badala ya yaliyomo kwenye fomu? Tovuti hubadilika tu ukibonyeza Chapisha.",
    };
    if (!window.confirm(tr(question))) return;
    const { def } = editing;
    const saved = { [def.key]: { enabled: true, content } };
    setEditing({ ...editing, form: currentSectionContent(def, defaults, saved) });
    toast.success(
      tr({
        en: "The earlier version is in the form. Press Publish to put it back on the website.",
        sw: "Toleo la awali lipo kwenye fomu. Bonyeza Chapisha kulirudisha kwenye tovuti.",
      }),
    );
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    const content = checkedForm();
    if (!editing || !content) return;
    const ok = await publish(editing.def, isSectionOn(sections, editing.def.key), content, {
      en: "Published. The website shows it now.",
      sw: "Imechapishwa. Tovuti inaonyesha sasa.",
    });
    if (ok) setEditing(null);
  }

  async function reset() {
    if (!editing) return;
    if (
      !window.confirm(
        tr({
          en: "Go back to the built-in content for this section?",
          sw: "Rudi kwenye maudhui ya awali ya sehemu hii?",
        }),
      )
    )
      return;
    const ok = await publish(editing.def, isSectionOn(sections, editing.def.key), null, {
      en: "Back to the built-in content.",
      sw: "Maudhui ya awali yamerudishwa.",
    });
    if (ok) setEditing(null);
  }

  return (
    <>
      <div className="space-y-6">
        {pages.map((page) => (
          <section key={page} className="overflow-hidden rounded-xl border border-border bg-card">
            <h2 className="border-b border-border bg-secondary/50 px-4 py-2.5 text-sm font-semibold">
              {tr(PAGE_NAMES[page])}
            </h2>
            <ul className="divide-y divide-border">
              {defs
                .filter((d) => d.page === page)
                .map((def) => {
                  const on = isSectionOn(sections, def.key);
                  const draft = drafts.get(def.key) ?? null;
                  const custom = Boolean(sections[def.key]?.content);
                  return (
                    <li key={def.key} className="flex items-center gap-4 px-4 py-3">
                      <div className="min-w-0 flex-1">
                        <p className="flex flex-wrap items-center gap-2 font-semibold">
                          {tr(def.name)}
                          {def.fields.length > 0 ? (
                            <span className="rounded-full border border-border px-2 py-0.5 text-xs font-normal text-muted-foreground">
                              {custom
                                ? tr({ en: "Edited", sw: "Imehaririwa" })
                                : tr({ en: "Built-in", sw: "Ya awali" })}
                            </span>
                          ) : null}
                          {draft ? <DraftBadge live /> : null}
                        </p>
                        <p className="text-sm text-muted-foreground">{tr(def.description)}</p>
                      </div>
                      {def.fields.length > 0 ? (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            setEditing({
                              def,
                              // A draft may be unfinished, so it isn't checked here.
                              form: draft
                                ? fillMissing(def.fields, draft.data)
                                : currentSectionContent(def, defaults, sections),
                              draft,
                            })
                          }
                          aria-label={`${tr({ en: "Edit", sw: "Hariri" })} ${tr(def.name)}`}
                        >
                          <Pencil aria-hidden="true" /> {tr({ en: "Edit", sw: "Hariri" })}
                        </Button>
                      ) : null}
                      {def.canHide ? (
                        <Switch
                          checked={on}
                          disabled={busyKey === def.key}
                          onCheckedChange={(checked) =>
                            publish(
                              def,
                              checked,
                              undefined,
                              checked
                                ? {
                                    en: `${def.name.en} is shown on the website.`,
                                    sw: `${def.name.sw} inaonekana kwenye tovuti.`,
                                  }
                                : {
                                    en: `${def.name.en} is hidden from the website.`,
                                    sw: `${def.name.sw} imefichwa kwenye tovuti.`,
                                  },
                            )
                          }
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
        wide
        open={editing !== null}
        onOpenChange={(o) => !o && setEditing(null)}
        title={editing ? tr(editing.def.name) : ""}
        description={editing ? tr(editing.def.description) : undefined}
        onSubmit={submit}
        onSaveDraft={() => void saveDraft()}
        onPreview={() => void showPreview()}
        submitLabel={tr({ en: "Publish", sw: "Chapisha" })}
        saving={busyKey !== null}
        extraActions={
          editing && !editing.draft && sections[editing.def.key]?.content ? (
            <Button type="button" variant="outline" onClick={reset} disabled={busyKey !== null}>
              {tr({ en: "Use built-in content", sw: "Tumia maudhui ya awali" })}
            </Button>
          ) : null
        }
      >
        {editing ? (
          <>
            {editing.draft ? (
              <DraftNotice
                draft={editing.draft}
                live
                onDiscard={() => void discardEdited()}
                busy={busyKey !== null}
              />
            ) : null}
            <SectionVersions
              key={editing.def.key}
              scope={scope}
              sectionKey={editing.def.key}
              onOpen={openVersion}
            />
            <FieldsEditor
              fields={editing.def.fields}
              value={editing.form}
              onChange={(form) => setEditing({ ...editing, form })}
              scope={scope}
              idPrefix={editing.def.key.replace(".", "-")}
            />
          </>
        ) : null}
      </SidePanel>
      <PreviewDialog preview={preview} onClose={() => setPreview(null)} />
    </>
  );
}
