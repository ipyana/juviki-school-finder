import { PHOTO_MIME_TYPES, photoValidationError } from "@juviki/core/cms-validation";
import { createFileRoute } from "@tanstack/react-router";
import { ImageIcon, Trash2, Upload } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { PreviewDialog } from "@/components/content/PreviewDialog";
import { EmptyState } from "@/components/data/EmptyState";
import { DraftBadge, DraftNotice } from "@/components/data/drafts";
import { Field, PublishedSwitch } from "@/components/data/fields";
import { PageHeader } from "@/components/data/PageHeader";
import { SidePanel } from "@/components/data/SidePanel";
import { StatusBadge } from "@/components/data/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { publishLabel, useDrafts, withDrafts } from "@/lib/drafts";
import { useLang } from "@/lib/i18n";
import { deletePhoto, savePhotoDetails, uploadPhoto, type DraftInfo } from "@/lib/portal.functions";
import { discard, savedMessage, useCms, useCmsAction } from "@/lib/use-cms";
import { NEW_ITEM_ID, useItemPreview } from "@/lib/use-preview";

export const Route = createFileRoute("/_app/website/photos")({
  head: () => ({ meta: [{ title: "Photos | JUVIKI Portal" }] }),
  component: PhotosPage,
});

type PhotoForm = {
  id: string | null;
  url: string | null;
  file: File | null;
  caption_en: string;
  caption_sw: string;
  sort_order: string;
  is_published: boolean;
  draft: DraftInfo | null;
  /** On the website (or hidden) already, not just a draft. */
  live: boolean;
};

function PhotosPage() {
  const { tr } = useLang();
  const { school, data } = useCms();
  const run = useCmsAction(school);
  const items = withDrafts(data.photos, useDrafts(school, "photo"));
  const [form, setForm] = useState<PhotoForm | null>(null);
  const { preview, showPreview, closePreview } = useItemPreview(school, data);
  const [saving, setSaving] = useState(false);

  const blank = (): PhotoForm => ({
    id: null,
    url: null,
    file: null,
    caption_en: "",
    caption_sw: "",
    sort_order: String((data.photos.at(-1)?.sort_order ?? 0) + 10),
    is_published: true,
    draft: null,
    live: false,
  });

  async function previewForm() {
    if (!form) return;
    if (!form.file && !form.url) {
      toast.error(tr({ en: "Choose a photo first.", sw: "Chagua picha kwanza." }));
      return;
    }
    await showPreview(
      {
        kind: "photo",
        item: {
          id: form.id ?? NEW_ITEM_ID,
          storage_path: "",
          url: form.url ?? "",
          caption_en: form.caption_en,
          caption_sw: form.caption_sw,
          sort_order: Number(form.sort_order) || 0,
          is_published: form.is_published,
        },
      },
      form.file,
    );
  }

  async function save(asDraft: boolean) {
    if (!form) return;
    const details = {
      caption_en: form.caption_en.trim(),
      caption_sw: form.caption_sw.trim(),
      sort_order: Number(form.sort_order) || 0,
      is_published: form.is_published,
    };
    let action: Parameters<typeof run>[0];
    if (form.id) {
      const id = form.id;
      action = () =>
        savePhotoDetails({
          data: {
            ...details,
            id,
            school,
            as_draft: asDraft,
            draft_revision: form.draft?.revision ?? null,
          },
        });
    } else {
      const file = form.file;
      if (!file) {
        toast.error(tr({ en: "Choose a photo to upload.", sw: "Chagua picha ya kupakia." }));
        return;
      }
      const invalid = photoValidationError(file);
      if (invalid) {
        toast.error(
          invalid === "type"
            ? tr({
                en: "Choose a JPEG, PNG or WebP image.",
                sw: "Chagua picha ya JPEG, PNG au WebP.",
              })
            : tr({
                en: "The photo must be 5 MB or smaller.",
                sw: "Picha lazima iwe MB 5 au chini.",
              }),
        );
        return;
      }
      const body = new FormData();
      body.set("school", school);
      body.set("file", file);
      body.set("caption_en", details.caption_en);
      body.set("caption_sw", details.caption_sw);
      body.set("sort_order", String(details.sort_order));
      body.set("is_published", String(details.is_published));
      body.set("as_draft", String(asDraft));
      action = () => uploadPhoto({ data: body });
    }
    setSaving(true);
    const ok = await run(
      action,
      savedMessage(
        asDraft,
        form.live
          ? { en: "Photo details saved.", sw: "Maelezo ya picha yamehifadhiwa." }
          : { en: "Photo saved.", sw: "Picha imehifadhiwa." },
      ),
      { en: "The photo could not be saved.", sw: "Picha imeshindikana kuhifadhiwa." },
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
    if (!window.confirm(tr({ en: "Delete this photo?", sw: "Ufute picha hii?" }))) return;
    setSaving(true);
    const ok = await run(
      () => deletePhoto({ data: { id, school } }),
      { en: "Photo deleted.", sw: "Picha imefutwa." },
      { en: "The photo could not be deleted.", sw: "Picha imeshindikana kufutwa." },
    );
    setSaving(false);
    if (ok) setForm(null);
  }

  const addButton = (
    <Button onClick={() => setForm(blank())}>
      <Upload aria-hidden="true" /> {tr({ en: "Upload photo", sw: "Pakia picha" })}
    </Button>
  );

  return (
    <div>
      <PageHeader
        title={tr({ en: "Photos", sw: "Picha" })}
        description={tr({
          en: "The gallery on the school's website. JPEG, PNG or WebP, up to 5 MB each.",
          sw: "Picha kwenye tovuti ya shule. JPEG, PNG au WebP, hadi MB 5 kila moja.",
        })}
        actions={addButton}
      />
      {items.length === 0 ? (
        <EmptyState
          icon={ImageIcon}
          title={tr({ en: "No photos yet", sw: "Hakuna picha bado" })}
          body={tr({
            en: "Until you upload photos, the website shows its built-in pictures.",
            sw: "Mpaka upakie picha, tovuti inaonyesha picha za awali.",
          })}
          action={addButton}
        />
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {items.map(({ item: p, edit, draft, live }) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() =>
                  setForm({
                    ...edit,
                    url: draft?.photo_url ?? edit.url,
                    file: null,
                    sort_order: String(edit.sort_order),
                    draft,
                    live,
                  })
                }
                className="group block w-full overflow-hidden rounded-xl border border-border bg-card text-left hover:border-primary/50"
              >
                <img
                  src={live ? p.url : (draft?.photo_url ?? "")}
                  alt={p.caption_en}
                  loading="lazy"
                  className="aspect-[4/3] w-full object-cover"
                />
                <div className="space-y-1.5 p-2.5">
                  <p className="line-clamp-1 text-sm font-semibold">
                    {tr({ en: p.caption_en, sw: p.caption_sw }) ||
                      tr({ en: "No caption", sw: "Bila maelezo" })}
                  </p>
                  <span className="flex flex-wrap gap-1">
                    {live ? <StatusBadge published={p.is_published} /> : null}
                    {draft ? <DraftBadge live={live} /> : null}
                  </span>
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}

      <SidePanel
        open={form !== null}
        onOpenChange={(o) => !o && setForm(null)}
        title={
          form?.id
            ? tr({ en: "Photo details", sw: "Maelezo ya picha" })
            : tr({ en: "Upload photo", sw: "Pakia picha" })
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
            {form.url ? (
              <img src={form.url} alt="" className="w-full rounded-lg border border-border" />
            ) : (
              <div className="space-y-1.5">
                <Label htmlFor="photo-file">{tr({ en: "Photo", sw: "Picha" })}</Label>
                <Input
                  id="photo-file"
                  type="file"
                  accept={PHOTO_MIME_TYPES.join(",")}
                  required
                  onChange={(e) => setForm({ ...form, file: e.currentTarget.files?.[0] ?? null })}
                />
              </div>
            )}
            <Field
              id="photo-caption-en"
              label={tr({
                en: "Caption in English (optional)",
                sw: "Maelezo kwa Kiingereza (si lazima)",
              })}
              value={form.caption_en}
              onChange={(caption_en) => setForm({ ...form, caption_en })}
              required={false}
            />
            <Field
              id="photo-caption-sw"
              label={tr({
                en: "Caption in Swahili (optional)",
                sw: "Maelezo kwa Kiswahili (si lazima)",
              })}
              value={form.caption_sw}
              onChange={(caption_sw) => setForm({ ...form, caption_sw })}
              required={false}
            />
            <Field
              id="photo-order"
              type="number"
              label={tr({ en: "Order (smaller shows first)", sw: "Mpangilio (ndogo huanza)" })}
              value={form.sort_order}
              onChange={(sort_order) => setForm({ ...form, sort_order })}
            />
            <PublishedSwitch
              id="photo-published"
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
