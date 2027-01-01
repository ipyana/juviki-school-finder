import { objectSchema, type Field, type JsonValue } from "@juviki/core/site-content/fields";

import { pathLabel } from "@/lib/activity-labels";
import type { Text } from "@/lib/i18n";

type Obj = { [key: string]: JsonValue };

/** A form's content if it is complete and valid; otherwise what to fix first. */
export function checkForm(
  fields: Field[],
  form: Obj,
): { content: Obj; problem: null } | { content: null; problem: Text } {
  const parsed = objectSchema(fields).safeParse(form);
  if (parsed.success) return { content: parsed.data, problem: null };
  const where = pathLabel(fields, parsed.error.issues[0]?.path ?? []);
  return {
    content: null,
    problem: {
      en: `Something is missing or not valid${where.en ? `: ${where.en}` : ""}`,
      sw: `Kuna kinachokosekana au si sahihi${where.sw ? `: ${where.sw}` : ""}`,
    },
  };
}
