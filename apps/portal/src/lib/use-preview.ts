import type { SchoolContent } from "@juviki/core/cms-types";
import { useState } from "react";
import { toast } from "sonner";

import { useLang, type Text } from "@/lib/i18n";
import { useSchoolScope } from "@/lib/school-scope";
import { itemPreview, type ItemEdit, type Preview } from "@/lib/preview";

/** Stands in for the id of an item that hasn't been saved yet. */
export const NEW_ITEM_ID = "preview-new";

export const PREVIEW_FAILED: Text = {
  en: "The preview could not be opened.",
  sw: "Hakiki imeshindikana kufunguliwa.",
};

/** Opens and closes the preview of the item in an editing form of the school being worked on. */
export function useItemPreview(all: SchoolContent) {
  const { details } = useSchoolScope();
  const { tr } = useLang();
  const [preview, setPreview] = useState<Preview | null>(null);
  async function showPreview(edit: ItemEdit) {
    try {
      setPreview(await itemPreview(details, all, edit));
    } catch (error) {
      console.error(error);
      toast.error(tr(PREVIEW_FAILED));
    }
  }
  return { preview, showPreview, closePreview: () => setPreview(null) };
}
