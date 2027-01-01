import type { SchoolContent } from "@juviki/core/cms-types";
import type { PreviewEdit } from "@juviki/core/preview";
import type { SchoolSlug } from "@juviki/core/schools";
import { useState } from "react";
import { toast } from "sonner";

import { useLang, type Text } from "@/lib/i18n";
import { itemPreview, type Preview } from "@/lib/preview";

/** Stands in for the id of an item that hasn't been saved yet. */
export const NEW_ITEM_ID = "preview-new";

export const PREVIEW_FAILED: Text = {
  en: "The preview could not be opened.",
  sw: "Hakiki imeshindikana kufunguliwa.",
};

/** Opens and closes the preview of the item in a page's editing form. */
export function useItemPreview(school: SchoolSlug, all: SchoolContent) {
  const { tr } = useLang();
  const [preview, setPreview] = useState<Preview | null>(null);
  async function showPreview(
    edit: Exclude<PreviewEdit, { kind: "section" }>,
    file: File | null = null,
  ) {
    try {
      setPreview(await itemPreview(school, all, edit, file));
    } catch (error) {
      console.error(error);
      toast.error(tr(PREVIEW_FAILED));
    }
  }
  return { preview, showPreview, closePreview: () => setPreview(null) };
}
