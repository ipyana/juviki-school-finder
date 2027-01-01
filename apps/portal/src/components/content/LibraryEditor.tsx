import { useQuery } from "@tanstack/react-query";
import { Images, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";

import { EmptyState } from "@/components/data/EmptyState";
import { Detail, Field } from "@/components/data/fields";
import { PageHeader } from "@/components/data/PageHeader";
import { matches, SearchInput } from "@/components/data/SearchInput";
import { SidePanel } from "@/components/data/SidePanel";
import { Button } from "@/components/ui/button";
import { KIND_NAMES } from "@/lib/activity-labels";
import { formatDateTime } from "@/lib/format";
import { useLang, type Text } from "@/lib/i18n";
import { photoName, thumbnail } from "@/lib/library";
import { removeLibraryPhoto, renameLibraryPhoto, type LibraryPhoto } from "@/lib/portal.functions";
import { libraryQuery } from "@/lib/queries";
import { useCmsAction } from "@/lib/use-cms";

import type { SiteScopeValue } from "./FieldEditor";
import { UploadButton } from "./PhotoPicker";

/** Where a photo stands: on the website, used but not visible, or free to remove. */
function status(photo: LibraryPhoto): Text {
  if (photo.uses.some((u) => u.isPublic)) return { en: "On the website", sw: "Ipo kwenye tovuti" };
  if (photo.uses.length > 0) return { en: "Used, not public", sw: "Inatumika, haionekani" };
  return { en: "Not used", sw: "Haitumiki" };
}

/** Every photo of one site: upload, name, see where each is used, and remove unused ones. */
export function LibraryEditor({
  scope,
  description,
}: {
  scope: SiteScopeValue;
  description: Text;
}) {
  const { tr } = useLang();
  const run = useCmsAction(scope);
  const { data: photos, isPending, isError } = useQuery(libraryQuery(scope));
  const [query, setQuery] = useState("");
  const [unusedOnly, setUnusedOnly] = useState(false);
  const [open, setOpen] = useState<{ photo: LibraryPhoto; name: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const shown = (photos ?? []).filter(
    (p) =>
      (!unusedOnly || p.uses.length === 0) &&
      matches(query, p.name, ...p.uses.flatMap((u) => [u.label.en, u.label.sw])),
  );

  async function rename(e: FormEvent) {
    e.preventDefault();
    if (!open) return;
    const { photo, name } = open;
    setSaving(true);
    const ok = await run(
      () => renameLibraryPhoto({ data: { scope, id: photo.id, name: name.trim() } }),
      { en: "Photo name saved.", sw: "Jina la picha limehifadhiwa." },
      { en: "The name could not be saved.", sw: "Jina limeshindikana kuhifadhiwa." },
    );
    setSaving(false);
    if (ok) setOpen(null);
  }

  async function remove(id: string) {
    const question = {
      en: "Remove this photo from the library for good?",
      sw: "Uondoe picha hii kwenye maktaba kabisa?",
    };
    if (!window.confirm(tr(question))) return;
    setSaving(true);
    const ok = await run(
      () => removeLibraryPhoto({ data: { scope, id } }),
      { en: "Photo removed.", sw: "Picha imeondolewa." },
      { en: "The photo could not be removed.", sw: "Picha imeshindikana kuondolewa." },
    );
    setSaving(false);
    if (ok) setOpen(null);
  }

  const uploadButton = <UploadButton scope={scope} multiple onUploaded={() => setQuery("")} />;

  return (
    <div>
      <PageHeader
        title={tr({ en: "Photo library", sw: "Maktaba ya picha" })}
        description={tr(description)}
        actions={uploadButton}
      />
      {isError ? (
        <p role="alert" className="rounded-xl border border-destructive/40 bg-card p-5">
          {tr({
            en: "The photo library could not be loaded. Try again shortly.",
            sw: "Maktaba ya picha imeshindikana kupakiwa. Jaribu tena baadaye.",
          })}
        </p>
      ) : isPending ? (
        <p className="p-5 text-sm text-muted-foreground">
          {tr({ en: "Loading…", sw: "Inapakia…" })}
        </p>
      ) : photos.length === 0 ? (
        <EmptyState
          icon={Images}
          title={tr({ en: "No photos yet", sw: "Hakuna picha bado" })}
          body={tr({
            en: "Upload photos here once, then choose them for any page, the gallery or a staff profile.",
            sw: "Pakia picha hapa mara moja, kisha uzichague kwa ukurasa wowote, matunzio au wasifu wa mfanyakazi.",
          })}
          action={uploadButton}
        />
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2">
            <SearchInput
              value={query}
              onChange={setQuery}
              placeholder={tr({ en: "Search photos", sw: "Tafuta picha" })}
            />
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={unusedOnly}
                onChange={(e) => setUnusedOnly(e.currentTarget.checked)}
              />
              {tr({ en: "Only photos not used", sw: "Zisizotumika tu" })}
            </label>
            <p className="ml-auto text-sm text-muted-foreground">
              {tr({ en: "Photos", sw: "Picha" })}: {shown.length}
            </p>
          </div>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {shown.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => setOpen({ photo: p, name: p.name })}
                  className="block w-full overflow-hidden rounded-xl border border-border bg-card text-left hover:border-primary/50"
                >
                  <img
                    src={thumbnail(p.url)}
                    alt=""
                    loading="lazy"
                    className="aspect-[4/3] w-full bg-secondary object-cover"
                  />
                  <span className="block p-2.5">
                    <span className="block truncate text-sm font-semibold">{photoName(p, tr)}</span>
                    <span className="block text-xs text-muted-foreground">{tr(status(p))}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      <SidePanel
        open={open !== null}
        onOpenChange={(o) => !o && setOpen(null)}
        title={tr({ en: "Photo", sw: "Picha" })}
        onSubmit={rename}
        submitLabel={tr({ en: "Save name", sw: "Hifadhi jina" })}
        saving={saving}
        extraActions={
          open && open.photo.uses.length === 0 ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => void remove(open.photo.id)}
              disabled={saving}
            >
              <Trash2 aria-hidden="true" />{" "}
              {tr({ en: "Remove from library", sw: "Ondoa kwenye maktaba" })}
            </Button>
          ) : null
        }
      >
        {open ? (
          <>
            <img src={open.photo.url} alt="" className="w-full rounded-lg border border-border" />
            <Field
              id="library-name"
              label={tr({
                en: "Name (only staff see it)",
                sw: "Jina (wafanyakazi pekee wanaliona)",
              })}
              value={open.name}
              onChange={(name) => setOpen({ ...open, name })}
              required={false}
            />
            <Detail label={tr({ en: "Uploaded", sw: "Imepakiwa" })}>
              {formatDateTime(open.photo.created_at)}
              {open.photo.uploaded_by ? ` · ${open.photo.uploaded_by}` : ""}
            </Detail>
            <Detail label={tr({ en: "Where it is used", sw: "Inapotumika" })}>
              <PhotoUses photo={open.photo} scope={scope} />
            </Detail>
          </>
        ) : null}
      </SidePanel>
    </div>
  );
}

function PhotoUses({ photo, scope }: { photo: LibraryPhoto; scope: SiteScopeValue }) {
  const { tr } = useLang();
  if (photo.uses.length === 0) {
    return (
      <p>
        {tr({
          en: "Nowhere. Visitors can't see it, and you can remove it.",
          sw: "Hakuna. Wageni hawaioni, na unaweza kuiondoa.",
        })}
      </p>
    );
  }
  return (
    <>
      <ul className="mt-1 space-y-2">
        {photo.uses.map((u, i) => (
          <li key={i} className="rounded-lg border border-border p-3">
            <p className="font-semibold">{tr(u.label)}</p>
            <p className="text-xs text-muted-foreground">
              {[
                ...(u.school === "group" && scope !== "group"
                  ? [{ en: "Main JUVIKI site", sw: "Tovuti kuu ya JUVIKI" }]
                  : []),
                KIND_NAMES[u.kind],
                u.isDraft
                  ? { en: "Draft", sw: "Rasimu" }
                  : u.isPublic
                    ? { en: "Published", sw: "Imechapishwa" }
                    : { en: "Hidden", sw: "Imefichwa" },
              ]
                .map(tr)
                .join(" · ")}
            </p>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-muted-foreground">
        {tr({
          en: "To remove this photo from the library, take it off these places first.",
          sw: "Kuondoa picha hii kwenye maktaba, iondoe kwanza sehemu hizi.",
        })}
      </p>
    </>
  );
}
