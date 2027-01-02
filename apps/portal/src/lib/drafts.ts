import type { DraftKind } from "@juviki/core/activity";
import type { SchoolSlug } from "@juviki/core/schools";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";

import type { Text } from "@/lib/i18n";
import { getDrafts, type DraftInfo } from "@/lib/portal.functions";
import type { SaveProblemCode } from "@/server/items.server";

/** Under the "cms" key, so saving content refreshes the drafts with it. */
export const draftsQuery = (scope: SchoolSlug | "group") =>
  queryOptions({
    queryKey: ["staff", "cms", scope, "drafts"],
    queryFn: () => getDrafts({ data: { scope } }),
  });

/** The unpublished changes on one site, by the key of what they change. */
export function useDrafts(scope: SchoolSlug | "group", kind: DraftKind): Map<string, DraftInfo> {
  const { data } = useSuspenseQuery(draftsQuery(scope));
  return new Map(data.filter((d) => d.kind === kind).map((d) => [d.key, d]));
}

export interface DraftRow<T> {
  /** What to list: the published item, or a new draft's own values. */
  item: T;
  /** What to edit: the item with its draft applied. */
  edit: T;
  draft: DraftInfo | null;
  /** False for an item that has only ever been a draft. */
  live: boolean;
}

/** New drafts first, then the published items, each with its draft if it has one. */
export function withDrafts<T extends { id: string }>(
  items: T[],
  drafts: Map<string, DraftInfo>,
): DraftRow<T>[] {
  const published = new Set(items.map((i) => i.id));
  // A draft holds the editing form's values, which use the item's own field names.
  const apply = (item: object, draft: DraftInfo) => ({ ...item, ...draft.data }) as T;
  const added = [...drafts.values()]
    .filter((d) => !published.has(d.key))
    .map((draft) => {
      const item = apply({ id: draft.key }, draft);
      return { item, edit: item, draft, live: false };
    });
  return [
    ...added,
    ...items.map((item) => {
      const draft = drafts.get(item.id) ?? null;
      return { item, edit: draft ? apply(item, draft) : item, draft, live: true };
    }),
  ];
}

export const DRAFT_SAVED: Text = {
  en: "Draft saved. The website has not changed.",
  sw: "Rasimu imehifadhiwa. Tovuti haijabadilika.",
};

/** What the main button of an editing form says. */
export const publishLabel = (shown: boolean): Text =>
  shown
    ? { en: "Publish", sw: "Chapisha" }
    : { en: "Save as hidden", sw: "Hifadhi ikiwa imefichwa" };

/** Messages for the problems a save can report. */
export const SAVE_PROBLEMS: Record<SaveProblemCode, Text> = {
  "draft-changed": {
    en: "Nothing was saved: someone else changed this draft while you had it open. Copy your text, close this and open it again.",
    sw: "Hakuna kilichohifadhiwa: mtu mwingine amebadilisha rasimu hii ukiwa umeifungua. Nakili maandishi yako, funga kisha ufungue tena.",
  },
  "not-found": {
    en: "Nothing was saved: this item has been deleted.",
    sw: "Hakuna kilichohifadhiwa: kipengele hiki kimefutwa.",
  },
  "address-taken": {
    en: "Nothing was saved: another page already has this address. Change the page address and try again.",
    sw: "Hakuna kilichohifadhiwa: ukurasa mwingine una anwani hii. Badilisha anwani ya ukurasa ujaribu tena.",
  },
  "photo-missing": {
    en: "Nothing was saved: a photo in this form has been removed from the photo library. Choose another photo and try again.",
    sw: "Hakuna kilichohifadhiwa: picha moja kwenye fomu hii imeondolewa kwenye maktaba ya picha. Chagua picha nyingine ujaribu tena.",
  },
  "photo-in-use": {
    en: "The photo was not removed: it is being used. Take it off those places first.",
    sw: "Picha haijaondolewa: inatumika. Iondoe kwanza sehemu hizo.",
  },
  "school-in-use": {
    en: "The school was not deleted: it has content, photos, staff or messages from parents, or it has been on the website. Hide it instead.",
    sw: "Shule haijafutwa: ina maudhui, picha, wafanyakazi au ujumbe wa wazazi, au imewahi kuwa kwenye tovuti. Ifiche badala yake.",
  },
  "address-not-ready": {
    en: "The school's own address doesn't open this website yet. After the steps it can take a few minutes. Nothing was changed.",
    sw: "Anwani ya shule yenyewe bado haifungui tovuti hii. Baada ya hatua hizo inaweza kuchukua dakika chache. Hakuna kilichobadilika.",
  },
};
