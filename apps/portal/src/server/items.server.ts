/* What the portal's saves share: the problems they report and the names of things. */
import type { DraftKind } from "@juviki/core/activity";
import type { JsonValue, Text } from "@juviki/core/site-content/fields";
import { sectionDef } from "@juviki/core/site-sections";

export type SaveProblemCode =
  | "draft-changed"
  | "not-found"
  | "address-taken"
  /** The form shows a photo that is no longer in the library. */
  | "photo-missing"
  /** The photo can't leave the library while something shows it. */
  | "photo-in-use"
  /** The school has content, staff or forms, or has been public. */
  | "school-in-use"
  /** The school's own web address doesn't open the website yet. */
  | "address-not-ready";

/** A problem the page can explain: someone else got there first, or the item is gone, say. */
export class SaveProblem extends Error {
  constructor(public code: SaveProblemCode) {
    super(code);
    this.name = "SaveProblem";
  }
}

export const ADMISSIONS_LABEL: Text = { en: "Admissions text", sw: "Maandishi ya udahili" };

/** What the log and the photo library call an item, from its form values or its live row. */
export function itemLabel(
  kind: DraftKind,
  key: string,
  values: { [key: string]: JsonValue },
): Text {
  if (kind === "section") return sectionDef(key)?.name ?? { en: key, sw: key };
  if (kind === "admissions") return ADMISSIONS_LABEL;
  if (kind === "page") {
    // The title is a pair, in the form's values or inside the live row's content.
    const content = (values["content"] ?? values) as { title?: Partial<Text> };
    const en = content.title?.en?.trim();
    const sw = content.title?.sw?.trim();
    return { en: en || sw || "Untitled", sw: sw || en || "Bila jina" };
  }
  const text = (...names: string[]) => {
    const found = names.map((n) => values[n]).find((v) => typeof v === "string" && v.trim());
    return typeof found === "string" ? found.trim() : "";
  };
  const base = { news: "title", fee: "label", photo: "caption", staff: "name" }[kind];
  const en = text(`${base}_en`, `${base}En`, base);
  const sw = text(`${base}_sw`, `${base}Sw`, base);
  return { en: en || sw || "Untitled", sw: sw || en || "Bila jina" };
}
