/*
 * Choosing a photo, the same way everywhere the portal takes one: from the site's photo library,
 * or a new file, which joins the library.
 */
import { PHOTO_MIME_TYPES } from "@juviki/core/cms-validation";
import type { SchoolSlug } from "@juviki/core/schools";
import { useQuery } from "@tanstack/react-query";
import { ImageIcon, Images, Upload } from "lucide-react";
import { useRef, useState } from "react";

import { matches, SearchInput } from "@/components/data/SearchInput";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useLang } from "@/lib/i18n";
import { photoName, thumbnail, usePhotoUpload } from "@/lib/library";
import { libraryQuery } from "@/lib/queries";
import { useSchoolScope } from "@/lib/school-scope";
import { cn } from "@/lib/utils";

type Scope = SchoolSlug | "group";

/** The button that picks files and uploads them to a library. */
export function UploadButton({
  scope,
  multiple = false,
  onUploaded,
}: {
  scope: Scope;
  multiple?: boolean;
  onUploaded: (urls: string[]) => void;
}) {
  const { tr } = useLang();
  const input = useRef<HTMLInputElement>(null);
  const { upload, uploading } = usePhotoUpload(scope);
  return (
    <>
      <Button type="button" disabled={uploading} onClick={() => input.current?.click()}>
        <Upload aria-hidden="true" />
        {uploading
          ? tr({ en: "Uploading…", sw: "Inapakia…" })
          : multiple
            ? tr({ en: "Upload photos", sw: "Pakia picha" })
            : tr({ en: "Upload a new photo", sw: "Pakia picha mpya" })}
      </Button>
      <input
        ref={input}
        type="file"
        accept={PHOTO_MIME_TYPES.join(",")}
        multiple={multiple}
        className="hidden"
        aria-label={tr({ en: "Photo file", sw: "Faili la picha" })}
        onChange={async (e) => {
          const files = [...(e.currentTarget.files ?? [])];
          e.currentTarget.value = "";
          const urls = await upload(files);
          if (urls.length > 0) onUploaded(urls);
        }}
      />
    </>
  );
}

/** The chosen photo with buttons to choose, change or remove it. */
export function PhotoField({
  scope,
  src,
  onChange,
  onRemove,
  emptyLabel,
  round = false,
}: {
  scope: Scope;
  /** A photo's address, a built-in picture ("builtin:..."), or "" for none. */
  src: string;
  onChange: (url: string) => void;
  onRemove?: (() => void) | undefined;
  emptyLabel?: string;
  round?: boolean;
}) {
  const { tr } = useLang();
  const [choosing, setChoosing] = useState(false);
  return (
    <div className="flex items-center gap-3">
      <div
        className={cn(
          "flex size-20 shrink-0 items-center justify-center overflow-hidden border border-border bg-secondary",
          round ? "rounded-full" : "rounded-lg",
        )}
      >
        {src.startsWith("/media/") ? (
          <img src={thumbnail(src)} alt="" className="size-full object-cover" />
        ) : src.startsWith("builtin:") ? (
          <span className="px-1 text-center text-[10px] leading-tight text-muted-foreground">
            {tr({ en: "Built-in photo", sw: "Picha ya awali" })}
          </span>
        ) : (
          <ImageIcon className="size-6 text-muted-foreground" aria-hidden="true" />
        )}
      </div>
      <div className="space-y-1.5">
        {!src && emptyLabel ? <p className="text-xs text-muted-foreground">{emptyLabel}</p> : null}
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => setChoosing(true)}>
            <Images aria-hidden="true" />
            {src
              ? tr({ en: "Change photo", sw: "Badilisha picha" })
              : tr({ en: "Choose photo", sw: "Chagua picha" })}
          </Button>
          {onRemove && src ? (
            <Button type="button" variant="ghost" size="sm" onClick={onRemove}>
              {tr({ en: "Remove", sw: "Ondoa" })}
            </Button>
          ) : null}
        </div>
      </div>
      <Dialog open={choosing} onOpenChange={setChoosing}>
        <DialogContent className="flex h-[85dvh] w-[95vw] max-w-4xl flex-col gap-0 overflow-hidden p-0">
          <PhotoChooser
            scope={scope}
            current={src}
            onChoose={(url) => {
              onChange(url);
              setChoosing(false);
            }}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}

function PhotoChooser({
  scope,
  current,
  onChoose,
}: {
  scope: Scope;
  current: string;
  onChoose: (url: string) => void;
}) {
  const { tr } = useLang();
  const { schools } = useSchoolScope();
  const [library, setLibrary] = useState<Scope>(scope);
  const [query, setQuery] = useState("");
  const { data, isPending, isError } = useQuery(libraryQuery(library));
  const shown = (data ?? []).filter((p) =>
    matches(query, p.name, ...p.uses.flatMap((u) => [u.label.en, u.label.sw])),
  );
  return (
    <>
      <div className="space-y-3 border-b border-border p-5 pr-12">
        <div>
          <DialogTitle>{tr({ en: "Choose a photo", sw: "Chagua picha" })}</DialogTitle>
          <DialogDescription className="mt-1.5">
            {tr({
              en: "Pick one from the photo library, or upload a new one (JPEG, PNG or WebP, up to 5 MB).",
              sw: "Chagua kwenye maktaba ya picha, au pakia mpya (JPEG, PNG au WebP, hadi MB 5).",
            })}
          </DialogDescription>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SearchInput
            value={query}
            onChange={setQuery}
            placeholder={tr({ en: "Search photos", sw: "Tafuta picha" })}
          />
          {/* The main site's editors are super admins, who may use every school's photos on it. */}
          {scope === "group" ? (
            <select
              className="h-9 rounded-md border border-input bg-background px-3 text-sm"
              aria-label={tr({ en: "Photo library", sw: "Maktaba ya picha" })}
              value={library}
              onChange={(e) => setLibrary(e.currentTarget.value as Scope)}
            >
              <option value="group">{tr({ en: "Main site", sw: "Tovuti kuu" })}</option>
              {schools.map(({ slug, name }) => (
                <option key={slug} value={slug}>
                  {name}
                </option>
              ))}
            </select>
          ) : null}
          <div className="ml-auto">
            <UploadButton scope={library} onUploaded={([url]) => url && onChoose(url)} />
          </div>
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-5">
        {isError ? (
          <p role="alert" className="text-sm">
            {tr({
              en: "The photo library could not be loaded. Close this and try again.",
              sw: "Maktaba ya picha imeshindikana kupakiwa. Funga hapa ujaribu tena.",
            })}
          </p>
        ) : isPending ? (
          <p className="text-sm text-muted-foreground">{tr({ en: "Loading…", sw: "Inapakia…" })}</p>
        ) : shown.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {data.length === 0
              ? tr({
                  en: "No photos here yet. Upload the first one.",
                  sw: "Hakuna picha hapa bado. Pakia ya kwanza.",
                })
              : tr({ en: "No photo matches your search.", sw: "Hakuna picha inayolingana." })}
          </p>
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {shown.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => onChoose(p.url)}
                  aria-current={p.url === current}
                  className={cn(
                    "block w-full overflow-hidden rounded-lg border bg-card text-left hover:border-primary",
                    p.url === current ? "border-primary ring-2 ring-primary" : "border-border",
                  )}
                >
                  <img
                    src={thumbnail(p.url)}
                    alt=""
                    loading="lazy"
                    className="aspect-[4/3] w-full bg-secondary object-cover"
                  />
                  <span className="block truncate px-2 py-1.5 text-xs">{photoName(p, tr)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
