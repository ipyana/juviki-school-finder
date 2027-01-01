import { photoValidationError } from "@juviki/core/cms-validation";
import type { SchoolSlug } from "@juviki/core/schools";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { useLang, type Text } from "@/lib/i18n";
import { uploadLibraryPhoto, type LibraryPhoto } from "@/lib/portal.functions";

/** A small copy of an uploaded photo, for lists and forms. */
export const thumbnail = (url: string) => (url.startsWith("/media/") ? `${url}?thumb` : url);

/** A photo's name; without one, where it is used says what it shows. */
export const photoName = (photo: LibraryPhoto, tr: (text: Text) => string) =>
  photo.name || tr(photo.uses[0]?.label ?? { en: "No name", sw: "Bila jina" });

/** Uploads files to a site's photo library one by one, and says what went wrong with any. */
export function usePhotoUpload(scope: SchoolSlug | "group") {
  const { tr } = useLang();
  const queryClient = useQueryClient();
  const [uploading, setUploading] = useState(false);

  /** The addresses of the files that were uploaded. */
  async function upload(files: File[]): Promise<string[]> {
    const urls: string[] = [];
    setUploading(true);
    for (const file of files) {
      const invalid = photoValidationError(file);
      if (invalid) {
        toast.error(
          `${file.name}: ${
            invalid === "type"
              ? tr({
                  en: "choose a JPEG, PNG or WebP photo.",
                  sw: "chagua picha ya JPEG, PNG au WebP.",
                })
              : tr({
                  en: "the photo must be 5 MB or smaller.",
                  sw: "picha lazima iwe MB 5 au chini.",
                })
          }`,
        );
        continue;
      }
      const body = new FormData();
      body.set("scope", scope);
      body.set("file", file);
      try {
        urls.push((await uploadLibraryPhoto({ data: body })).url);
      } catch (error) {
        console.error(error);
        toast.error(
          `${file.name}: ${tr({
            en: "the photo could not be uploaded.",
            sw: "picha imeshindikana kupakiwa.",
          })}`,
        );
      }
    }
    await queryClient.invalidateQueries({ queryKey: ["staff", "library", scope] });
    setUploading(false);
    return urls;
  }

  return { upload, uploading };
}
