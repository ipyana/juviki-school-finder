import { PHOTO_MIME_TYPES, photoValidationError } from "@juviki/core/cms-validation";
import type { StaffItem } from "@juviki/core/cms-types";
import { createFileRoute } from "@tanstack/react-router";
import { Plus, Trash2, UserRound, Users } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { publishLabel, useDrafts, withDrafts, type DraftRow } from "@/lib/drafts";
import { useLang } from "@/lib/i18n";
import { deleteStaff, saveStaff, type DraftInfo } from "@/lib/portal.functions";
import { discard, savedMessage, useCms, useCmsAction } from "@/lib/use-cms";
import { NEW_ITEM_ID, useItemPreview } from "@/lib/use-preview";

export const Route = createFileRoute("/_app/website/staff")({
  head: () => ({ meta: [{ title: "Staff profiles | JUVIKI Portal" }] }),
  component: StaffPage,
});

type StaffForm = {
  id: string | null;
  name: string;
  role_en: string;
  role_sw: string;
  bio_en: string;
  bio_sw: string;
  sort_order: string;
  is_published: boolean;
  draft: DraftInfo | null;
  /** On the website (or hidden) already, not just a draft. */
  live: boolean;
  photo_url: string | null;
  file: File | null;
  remove_photo: boolean;
};

function Avatar({
  url,
  name,
  size = "size-9",
}: {
  url: string | null;
  name: string;
  size?: string;
}) {
  return url ? (
    <img
      src={url}
      alt=""
      className={`${size} shrink-0 rounded-full border border-border object-cover`}
    />
  ) : (
    <span
      className={`${size} flex shrink-0 items-center justify-center rounded-full bg-secondary text-muted-foreground`}
      aria-hidden="true"
      title={name}
    >
      <UserRound className="size-1/2" />
    </span>
  );
}

function StaffPage() {
  const { tr } = useLang();
  const { school, data } = useCms();
  const run = useCmsAction(school);
  const items = withDrafts(data.staff, useDrafts(school, "staff"));
  const [form, setForm] = useState<StaffForm | null>(null);
  const { preview, showPreview, closePreview } = useItemPreview(school, data);
  const [saving, setSaving] = useState(false);

  const blank = (): StaffForm => ({
    id: null,
    name: "",
    role_en: "",
    role_sw: "",
    bio_en: "",
    bio_sw: "",
    sort_order: String((data.staff.at(-1)?.sort_order ?? 0) + 10),
    is_published: true,
    draft: null,
    live: false,
    photo_url: null,
    file: null,
    remove_photo: false,
  });

  const open = ({ edit: p, draft, live }: DraftRow<StaffItem>) =>
    setForm({
      ...p,
      photo_url: draft?.photo_url ?? p.photo_url ?? null,
      sort_order: String(p.sort_order),
      file: null,
      remove_photo: draft?.data["remove_photo"] === true,
      draft,
      live,
    });

  async function previewForm() {
    if (!form) return;
    const { draft: _draft, live: _live, file, remove_photo, ...values } = form;
    await showPreview(
      {
        kind: "staff",
        item: {
          ...values,
          id: form.id ?? NEW_ITEM_ID,
          photo_url: remove_photo ? null : form.photo_url,
          sort_order: Number(form.sort_order) || 0,
        },
      },
      file,
    );
  }

  async function save(asDraft: boolean) {
    if (!form) return;
    if (form.file) {
      const invalid = photoValidationError(form.file);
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
    }
    const body = new FormData();
    body.set("school", school);
    body.set("id", form.id ?? "");
    for (const k of ["name", "role_en", "role_sw", "bio_en", "bio_sw", "sort_order"] as const) {
      body.set(k, form[k]);
    }
    body.set("is_published", String(form.is_published));
    body.set("as_draft", String(asDraft));
    body.set("draft_revision", form.draft?.revision ?? "");
    body.set("remove_photo", String(form.remove_photo));
    if (form.file) body.set("file", form.file);
    setSaving(true);
    const ok = await run(
      () => saveStaff({ data: body }),
      savedMessage(asDraft, { en: "Staff profile saved.", sw: "Wasifu umehifadhiwa." }),
      { en: "The profile could not be saved.", sw: "Wasifu umeshindikana kuhifadhiwa." },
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
    if (!window.confirm(tr({ en: "Delete this staff profile?", sw: "Ufute wasifu huu?" }))) return;
    setSaving(true);
    const ok = await run(
      () => deleteStaff({ data: { id, school } }),
      { en: "Staff profile deleted.", sw: "Wasifu umefutwa." },
      { en: "The profile could not be deleted.", sw: "Wasifu umeshindikana kufutwa." },
    );
    setSaving(false);
    if (ok) setForm(null);
  }

  const addButton = (
    <Button onClick={() => setForm(blank())}>
      <Plus aria-hidden="true" /> {tr({ en: "Add staff member", sw: "Ongeza mfanyakazi" })}
    </Button>
  );
  const filePreview = useFilePreview(form?.file ?? null);
  const shownPhoto = form && !form.remove_photo ? (filePreview ?? form.photo_url) : null;

  return (
    <div>
      <PageHeader
        title={tr({ en: "Staff profiles", sw: "Wasifu wa wafanyakazi" })}
        description={tr({
          en: "Teachers and staff shown in the Our team section of the About us page.",
          sw: "Walimu na wafanyakazi wanaoonekana kwenye sehemu ya Timu yetu, ukurasa wa Kuhusu sisi.",
        })}
        actions={addButton}
      />
      {items.length === 0 ? (
        <EmptyState
          icon={Users}
          title={tr({ en: "No staff profiles yet", sw: "Hakuna wasifu bado" })}
          body={tr({
            en: "The Our team section appears on the website once at least one profile is published.",
            sw: "Sehemu ya Timu yetu huonekana mara wasifu mmoja unapochapishwa.",
          })}
          action={addButton}
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-16">{tr({ en: "Order", sw: "Mpangilio" })}</TableHead>
                <TableHead>{tr({ en: "Name", sw: "Jina" })}</TableHead>
                <TableHead>{tr({ en: "Role", sw: "Cheo" })}</TableHead>
                <TableHead className="w-44">{tr({ en: "Status", sw: "Hali" })}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((row) => {
                const { item: p, draft, live } = row;
                return (
                  <TableRow key={p.id} className="cursor-pointer" onClick={() => open(row)}>
                    <TableCell className="text-muted-foreground">{p.sort_order}</TableCell>
                    <TableCell>
                      <span className="flex items-center gap-3">
                        <Avatar
                          url={live ? p.photo_url : (draft?.photo_url ?? null)}
                          name={p.name}
                        />
                        <button
                          type="button"
                          className="text-left font-semibold hover:underline"
                          onClick={() => open(row)}
                        >
                          {p.name || tr({ en: "Untitled", sw: "Bila jina" })}
                        </button>
                      </span>
                    </TableCell>
                    <TableCell>{tr({ en: p.role_en, sw: p.role_sw })}</TableCell>
                    <TableCell>
                      <span className="flex flex-wrap gap-1">
                        {live ? <StatusBadge published={p.is_published} /> : null}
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
        open={form !== null}
        onOpenChange={(o) => !o && setForm(null)}
        title={
          form?.id
            ? tr({ en: "Edit staff profile", sw: "Badili wasifu" })
            : tr({ en: "Add staff member", sw: "Ongeza mfanyakazi" })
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
            <div className="flex items-center gap-4">
              <Avatar url={shownPhoto} name={form.name} size="size-20" />
              <div className="min-w-0 flex-1 space-y-1.5">
                <Label htmlFor="staff-photo">
                  {tr({ en: "Photo (optional)", sw: "Picha (si lazima)" })}
                </Label>
                <Input
                  id="staff-photo"
                  type="file"
                  accept={PHOTO_MIME_TYPES.join(",")}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      file: e.currentTarget.files?.[0] ?? null,
                      remove_photo: false,
                    })
                  }
                />
                {form.photo_url && !form.file ? (
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={form.remove_photo}
                      onChange={(e) => setForm({ ...form, remove_photo: e.currentTarget.checked })}
                    />
                    {tr({ en: "Remove photo", sw: "Ondoa picha" })}
                  </label>
                ) : null}
              </div>
            </div>
            <Field
              id="staff-name"
              label={tr({ en: "Full name", sw: "Jina kamili" })}
              value={form.name}
              onChange={(name) => setForm({ ...form, name })}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                id="staff-role-en"
                label={tr({ en: "Role in English", sw: "Cheo kwa Kiingereza" })}
                value={form.role_en}
                onChange={(role_en) => setForm({ ...form, role_en })}
              />
              <Field
                id="staff-role-sw"
                label={tr({ en: "Role in Swahili", sw: "Cheo kwa Kiswahili" })}
                value={form.role_sw}
                onChange={(role_sw) => setForm({ ...form, role_sw })}
              />
            </div>
            <Field
              id="staff-bio-en"
              label={tr({
                en: "Short bio in English (optional)",
                sw: "Maelezo mafupi kwa Kiingereza (si lazima)",
              })}
              value={form.bio_en}
              onChange={(bio_en) => setForm({ ...form, bio_en })}
              multiline
              rows={3}
              required={false}
            />
            <Field
              id="staff-bio-sw"
              label={tr({
                en: "Short bio in Swahili (optional)",
                sw: "Maelezo mafupi kwa Kiswahili (si lazima)",
              })}
              value={form.bio_sw}
              onChange={(bio_sw) => setForm({ ...form, bio_sw })}
              multiline
              rows={3}
              required={false}
            />
            <Field
              id="staff-order"
              type="number"
              label={tr({ en: "Order (smaller shows first)", sw: "Mpangilio (ndogo huanza)" })}
              value={form.sort_order}
              onChange={(sort_order) => setForm({ ...form, sort_order })}
            />
            <PublishedSwitch
              id="staff-published"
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

/** A temporary address for showing a chosen file before it is uploaded. */
function useFilePreview(file: File | null) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!file) {
      setUrl(null);
      return;
    }
    const next = URL.createObjectURL(file);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [file]);
  return url;
}
