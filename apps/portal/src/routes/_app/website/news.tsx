import { createFileRoute } from "@tanstack/react-router";
import { Newspaper, Plus, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";

import { PreviewDialog } from "@/components/content/PreviewDialog";
import { EmptyState } from "@/components/data/EmptyState";
import { DraftBadge, DraftNotice } from "@/components/data/drafts";
import { Field, PublishedSwitch } from "@/components/data/fields";
import { PageHeader } from "@/components/data/PageHeader";
import { matches, SearchInput } from "@/components/data/SearchInput";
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
import { formatDate } from "@/lib/format";
import { publishLabel, useDrafts, withDrafts } from "@/lib/drafts";
import { useLang } from "@/lib/i18n";
import { deleteNews, saveNews, type DraftInfo } from "@/lib/portal.functions";
import { discard, savedMessage, useCms, useCmsAction } from "@/lib/use-cms";
import { NEW_ITEM_ID, useItemPreview } from "@/lib/use-preview";

export const Route = createFileRoute("/_app/website/news")({
  head: () => ({ meta: [{ title: "News | JUVIKI Portal" }] }),
  component: NewsPage,
});

type NewsForm = {
  id: string | null;
  title_en: string;
  title_sw: string;
  body_en: string;
  body_sw: string;
  published_on: string;
  is_published: boolean;
  draft: DraftInfo | null;
  /** On the website (or hidden) already, not just a draft. */
  live: boolean;
};

const blank = (): NewsForm => ({
  id: null,
  title_en: "",
  title_sw: "",
  body_en: "",
  body_sw: "",
  published_on: new Date().toISOString().slice(0, 10),
  is_published: true,
  draft: null,
  live: false,
});

function NewsPage() {
  const { tr } = useLang();
  const { school, data } = useCms();
  const run = useCmsAction(school);
  const items = withDrafts(data.news, useDrafts(school, "news"));
  const [query, setQuery] = useState("");
  const [form, setForm] = useState<NewsForm | null>(null);
  const { preview, showPreview, closePreview } = useItemPreview(school, data);
  const [saving, setSaving] = useState(false);

  const rows = items.filter(({ edit: n }) => matches(query, n.title_en, n.title_sw, n.body_en));
  const open = (row: (typeof items)[number]) =>
    setForm({ ...row.edit, draft: row.draft, live: row.live });

  async function previewForm() {
    if (!form) return;
    const { draft: _draft, live: _live, ...values } = form;
    await showPreview({
      kind: "news",
      item: {
        ...values,
        id: form.id ?? NEW_ITEM_ID,
        published_on: form.published_on || blank().published_on,
      },
    });
  }

  async function save(asDraft: boolean) {
    if (!form) return;
    setSaving(true);
    const ok = await run(
      () => {
        const { draft, live: _live, ...values } = form;
        return saveNews({
          data: { ...values, school, as_draft: asDraft, draft_revision: draft?.revision ?? null },
        });
      },
      savedMessage(asDraft, { en: "News saved.", sw: "Taarifa imehifadhiwa." }),
      { en: "The news item could not be saved.", sw: "Taarifa imeshindikana kuhifadhiwa." },
    );
    setSaving(false);
    if (ok) setForm(null);
  }

  async function discardForm() {
    if (!form?.draft) return;
    setSaving(true);
    const ok = await discard(run, school, form.draft);
    setSaving(false);
    if (ok) setForm(null);
  }

  async function remove(id: string) {
    if (!window.confirm(tr({ en: "Delete this news item?", sw: "Ufute taarifa hii?" }))) return;
    setSaving(true);
    const ok = await run(
      () => deleteNews({ data: { id, school } }),
      { en: "News deleted.", sw: "Taarifa imefutwa." },
      { en: "The news item could not be deleted.", sw: "Taarifa imeshindikana kufutwa." },
    );
    setSaving(false);
    if (ok) setForm(null);
  }

  const addButton = (
    <Button onClick={() => setForm(blank())}>
      <Plus aria-hidden="true" /> {tr({ en: "New news item", sw: "Taarifa mpya" })}
    </Button>
  );

  return (
    <div>
      <PageHeader
        title={tr({ en: "News", sw: "Taarifa" })}
        description={tr({
          en: "The latest three published items show on the school's home page.",
          sw: "Taarifa tatu za karibuni zilizochapishwa huonekana kwenye ukurasa wa mwanzo.",
        })}
        actions={addButton}
      />
      {items.length === 0 ? (
        <EmptyState
          icon={Newspaper}
          title={tr({ en: "No news yet", sw: "Hakuna taarifa bado" })}
          body={tr({
            en: "Until you add news, the website shows sample items.",
            sw: "Mpaka uongeze taarifa, tovuti inaonyesha mifano.",
          })}
          action={addButton}
        />
      ) : (
        <>
          <div className="mb-3">
            <SearchInput
              value={query}
              onChange={setQuery}
              placeholder={tr({ en: "Search news", sw: "Tafuta taarifa" })}
            />
          </div>
          <div className="overflow-x-auto rounded-xl border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{tr({ en: "Heading", sw: "Kichwa" })}</TableHead>
                  <TableHead className="w-36">{tr({ en: "Date", sw: "Tarehe" })}</TableHead>
                  <TableHead className="w-44">{tr({ en: "Status", sw: "Hali" })}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => {
                  const { item: n, draft, live } = row;
                  return (
                    <TableRow key={n.id} className="cursor-pointer" onClick={() => open(row)}>
                      <TableCell>
                        <button
                          type="button"
                          className="text-left font-semibold hover:underline"
                          onClick={() => open(row)}
                        >
                          {tr({ en: n.title_en || n.title_sw, sw: n.title_sw || n.title_en }) ||
                            tr({ en: "Untitled", sw: "Bila jina" })}
                        </button>
                        <span className="line-clamp-1 text-xs text-muted-foreground">
                          {tr({ en: n.body_en, sw: n.body_sw })}
                        </span>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm">
                        {n.published_on ? formatDate(n.published_on) : null}
                      </TableCell>
                      <TableCell>
                        <span className="flex flex-wrap gap-1">
                          {live ? <StatusBadge published={n.is_published} /> : null}
                          {draft ? <DraftBadge live={live} /> : null}
                        </span>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </>
      )}

      <SidePanel
        open={form !== null}
        onOpenChange={(open) => !open && setForm(null)}
        title={
          form?.id
            ? tr({ en: "Edit news item", sw: "Badili taarifa" })
            : tr({ en: "New news item", sw: "Taarifa mpya" })
        }
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          void save(false);
        }}
        onSaveDraft={() => void save(true)}
        onPreview={() => void previewForm()}
        submitLabel={form ? tr(publishLabel(form.is_published)) : undefined}
        saving={saving}
        extraActions={
          form?.id && form.live ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => remove(form.id!)}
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
            <Field
              id="news-title-en"
              label={tr({ en: "Heading in English", sw: "Kichwa kwa Kiingereza" })}
              value={form.title_en}
              onChange={(title_en) => setForm({ ...form, title_en })}
            />
            <Field
              id="news-title-sw"
              label={tr({ en: "Heading in Swahili", sw: "Kichwa kwa Kiswahili" })}
              value={form.title_sw}
              onChange={(title_sw) => setForm({ ...form, title_sw })}
            />
            <Field
              id="news-body-en"
              label={tr({ en: "News in English", sw: "Taarifa kwa Kiingereza" })}
              value={form.body_en}
              onChange={(body_en) => setForm({ ...form, body_en })}
              multiline
            />
            <Field
              id="news-body-sw"
              label={tr({ en: "News in Swahili", sw: "Taarifa kwa Kiswahili" })}
              value={form.body_sw}
              onChange={(body_sw) => setForm({ ...form, body_sw })}
              multiline
            />
            <Field
              id="news-date"
              label={tr({ en: "News date", sw: "Tarehe ya taarifa" })}
              type="date"
              value={form.published_on}
              onChange={(published_on) => setForm({ ...form, published_on })}
            />
            <PublishedSwitch
              id="news-published"
              checked={form.is_published}
              onChange={(is_published) => setForm({ ...form, is_published })}
            />
          </>
        ) : null}
      </SidePanel>
      <PreviewDialog preview={preview} onClose={closePreview} />
    </div>
  );
}
