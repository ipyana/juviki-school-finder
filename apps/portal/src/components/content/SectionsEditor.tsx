import { objectSchema, type JsonValue } from "@juviki/core/site-content/fields";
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

import { SidePanel } from "@/components/data/SidePanel";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useLang, type Text } from "@/lib/i18n";
import { getSiteSections, saveSiteSection } from "@/lib/portal.functions";

import { FieldsEditor, type SiteScopeValue } from "./FieldEditor";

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
  const [editing, setEditing] = useState<{ def: SectionDef; form: Obj } | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const kind = scope === "group" ? "group" : "school";
  const defaults = scope === "group" ? GROUP_DEFAULTS : getSchoolDefaults(SCHOOL_INFO[scope]);
  const defs = sectionsFor(kind);
  const pages = SITE_PAGES.filter((p) => defs.some((d) => d.page === p));

  async function save(
    def: SectionDef,
    enabled: boolean,
    content: JsonValue | null | undefined,
    done: Text,
  ) {
    setBusyKey(def.key);
    try {
      await saveSiteSection({
        data: { scope, key: def.key, enabled, ...(content === undefined ? {} : { content }) },
      });
      await queryClient.invalidateQueries({ queryKey: ["staff", "site", scope] });
      await queryClient.invalidateQueries({ queryKey: ["staff", "cms"] });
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

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!editing) return;
    const parsed = objectSchema(editing.def.fields).safeParse(editing.form);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      const where = issue?.path
        .map((p) => (typeof p === "number" ? `#${p + 1}` : String(p)))
        .join(" › ");
      toast.error(
        `${tr({ en: "Something is missing or not valid", sw: "Kuna kinachokosekana au si sahihi" })}${where ? `: ${where}` : ""}`,
      );
      return;
    }
    const ok = await save(editing.def, isSectionOn(sections, editing.def.key), parsed.data, {
      en: "Saved. The website shows it now.",
      sw: "Imehifadhiwa. Tovuti inaonyesha sasa.",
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
    const ok = await save(editing.def, isSectionOn(sections, editing.def.key), null, {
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
                              form: currentSectionContent(def, defaults, sections),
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
                            save(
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
        saving={busyKey !== null}
        extraActions={
          editing && sections[editing.def.key]?.content ? (
            <Button type="button" variant="outline" onClick={reset} disabled={busyKey !== null}>
              {tr({ en: "Use built-in content", sw: "Tumia maudhui ya awali" })}
            </Button>
          ) : null
        }
      >
        {editing ? (
          <FieldsEditor
            fields={editing.def.fields}
            value={editing.form}
            onChange={(form) => setEditing({ ...editing, form })}
            scope={scope}
            idPrefix={editing.def.key.replace(".", "-")}
          />
        ) : null}
      </SidePanel>
    </>
  );
}
